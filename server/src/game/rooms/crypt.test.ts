import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, edgeKey, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { recordLoot } from '../../dink/service.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { moveTeam, viewForTeam, type GameContext } from '../service.js';
import { useItem, useKeyForTeam } from '../useItem.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const crypt = Object.values(board.rooms).find((r) => r.kind === 'crypt' && r.labyrinth === 'sewers')!;
const gate = board.edges.find((e) => e.door?.key === 'rune:bone' && (e.from === crypt.id || e.to === crypt.id))!;
const outside = gate.from === crypt.id ? gate.to : gate.from;

/** crypt-04 end to end: Bone Rune opens the bone door, Start commits, Dink drops finish it, the relic is granted and logged. */
describe.skipIf(!handle)('the crypt (crypt-04)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'crypt-04 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `crypt-${Date.now()}`, username: `crypt-${Date.now()}`, displayName: 'Crypt tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: outside, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, outside], ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const loot = (name: string, quantity: number) => recordLoot(handle!.db, red, userId, { type: 'LOOT', playerName: 'x', source: 'Crypt', items: [{ name, quantity, id: null, priceEach: null }] }, {});

  it('the crypt barrier takes only the Bone Rune: a Null Shard is refused; the rune is spent and the crypt counts as opened', async () => {
    await put({ inventory: { 'null-shard': 1, 'rune:bone': 1 } });
    expect(await useItem(handle!.db, red, { userId, item: 'null-shard', target: { to: crypt.id } })).toEqual({ ok: false, reason: 'a Null Shard does not work on this barrier' });
    expect(await useKeyForTeam(handle!.db, red, crypt.id, userId)).toMatchObject({ ok: true });
    const s = await state();
    expect(s.inventory['rune:bone']).toBe(0);
    expect(s.inventory['null-shard']).toBe(1);
    expect(s.openedDoors).toContain(edgeKey(gate.from, gate.to));
    expect(s.crypts).toEqual(['sewers']);
  });

  it('Start holds the team until the crypt task is done; finishing it grants the relic once, with a feed line', async () => {
    await put({ openedDoors: [edgeKey(gate.from, gate.to)], crypts: ['sewers'] });
    expect(await moveTeam(handle!.db, red, crypt.id)).toMatchObject({ ok: true });
    const r = await roomAction(handle!.db, red, { userId, room: crypt.id, action: 'start' });
    expect(r).toMatchObject({ ok: true });
    if (r.ok) expect(r.view.state.cryptRun).toEqual({ room: crypt.id, progress: {} });
    expect(await moveTeam(handle!.db, red, outside)).toEqual({ ok: false, reason: 'task-incomplete' });
    expect(await useItem(handle!.db, red, { userId, item: 'smoke-bomb' })).toMatchObject({ ok: false });

    const req = crypt.crypt!.task.options[0]![0]!;
    await loot(req.items[0]!, req.count - 1);
    expect((await state()).relics).toEqual([]);
    await loot(req.items[0]!, 1);
    const s = await state();
    expect(s).toMatchObject({ cryptRun: null, currentRoomDone: true, relics: ['tomb-seers-eye'] });
    const logged = await handle!.db.select().from(schema.rewardLog).where(eq(schema.rewardLog.teamId, red.team.id));
    expect(logged.filter((x) => x.source === 'crypt').map((x) => x.items)).toEqual([[{ item: 'tomb-seers-eye', rarity: 'legendary' }]]);
    const view = await viewForTeam(handle!.db, red);
    expect(view.feed!.some((f) => f.text === "Your team cleared the crypt: the Tomb-Seer's Eye is yours for the rest of the event.")).toBe(true);
    expect(await roomAction(handle!.db, red, { userId, room: crypt.id, action: 'start' })).toEqual({ ok: false, reason: 'you have cleared this crypt already' });
    expect(await moveTeam(handle!.db, red, outside)).toMatchObject({ ok: true });
  });
});
