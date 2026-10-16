import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { caById, DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { recordCaCompletion } from '../ca/service.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { moveTeam, viewForTeam, withTeamStates, type GameContext } from '../service.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const hall = Object.values(board.rooms).find((r) => r.kind === 'hall')!;
const way = board.edges.find((e) => e.from === hall.id || e.to === hall.id)!;
const outside = way.from === hall.id ? way.to : way.from;

/** ca-06 end to end: choose a trial in the Hall, the CA pays it; leaving gives it up; the hour running out puts the team back. */
describe.skipIf(!handle)('the Hall of Champions (ca-06)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'ca-06 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `hall-${Date.now()}`, username: `hall-${Date.now()}`, displayName: 'Hall tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  /** The team stands next to the Hall, then walks in. */
  const enter = async () => {
    const state = { ...initialState(board), currentRoom: outside, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, outside] };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
    expect(await moveTeam(handle!.db, red, hall.id)).toMatchObject({ ok: true });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const choose = (slot: number) => roomAction(handle!.db, red, { userId, room: hall.id, action: 'choose', args: { slot } });
  /** Dink's signal for a CA: its unlock, or a kill under its time for a kill-time CA (the draw may pick either). */
  const unlock = (caId: string) => {
    const d = caById(caId)!.detection;
    return recordCaCompletion(handle!.db, red, userId, d.mode === 'kill-time' ? { kind: 'kill', boss: d.boss, seconds: d.underSeconds - 1 } : { kind: 'ca-unlock', task: d.mode === 'ca-unlock' ? d.taskName : '' }, {});
  };

  it('the dev board has a Hall in a dead end; the view offers three difficulties, never the CA', async () => {
    expect(board.edges.filter((e) => e.from === hall.id || e.to === hall.id)).toHaveLength(1);
    await enter();
    const v = (await viewForTeam(handle!.db, red)).rooms.find((r) => r.id === hall.id)!;
    expect(v.hall).toEqual({ slots: [{ tier: 'hard', reward: DEFAULT_RULES.ca.tierRewards.hard }, { tier: 'extreme', reward: DEFAULT_RULES.ca.tierRewards.extreme }, { tier: 'prestige', reward: DEFAULT_RULES.ca.tierRewards.prestige }], minutes: 60 }); // no CA before the pick
  });

  it('one pick per team; the drawn CA pays its tier item in the Hall, another CA nothing', async () => {
    await enter();
    const r = await choose(2);
    if (!r.ok) throw new Error(r.reason);
    const prestige = (r.detail as { ca: string }).ca;
    expect(caById(prestige)!.dungeonTier).toBe('prestige');
    expect(await choose(0)).toEqual({ ok: false, reason: 'your team has chosen its trial here already' });
    expect((await unlock('doom-racer')).hall).toEqual([]);
    expect((await unlock(prestige)).hall).toEqual([prestige]);
    const s = await state();
    expect(s.ca.halls[hall.id]).toMatchObject({ choice: 2, state: 'done' });
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'ca-hall', ca: prestige, room: hall.id })]);
    expect(s.pendingRewards[0]!.items[0]!.rarity).toBe('legendary');
  });

  it('walking out during the trial gives it up', async () => {
    await enter();
    expect(await choose(0)).toMatchObject({ ok: true });
    expect(await moveTeam(handle!.db, red, outside)).toMatchObject({ ok: true });
    expect((await state()).ca.halls[hall.id]!.state).toBe('abandoned');
  });

  it('when the hour has run out, the next locked load puts the team back where it came from; the CA pays nothing', async () => {
    await enter();
    expect(await choose(1)).toMatchObject({ ok: true });
    const s = await state();
    const run = s.ca.halls[hall.id]!;
    expect(caById(run.caId)!.dungeonTier).toBe('extreme');
    const late = { ...s, ca: { ...s.ca, halls: { [hall.id]: { ...run, until: new Date(Date.now() - 1000).toISOString() } } } };
    await handle!.db.update(schema.teamState).set({ state: late }).where(eq(schema.teamState.teamId, red.team.id));
    expect((await unlock(run.caId)).hall).toEqual([]);
    const after = await state();
    expect(after.currentRoom).toBe(outside);
    expect(after.ca.halls[hall.id]!.state).toBe('expired');
    await withTeamStates(handle!.db, board, [red.team.id], () => ({ ok: true, value: null })); // the sweep's no-op lock changes nothing more
    expect((await state()).currentRoom).toBe(outside);
  });
});
