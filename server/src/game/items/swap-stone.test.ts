import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { moveTeam, type GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const lab = board.labyrinths[0]!;
const lab2 = board.labyrinths[1]!;
const rooms = Object.values(board.rooms).filter((r) => r.labyrinth === lab.id && r.kind === 'task').map((r) => r.id).sort();
const [r1, r2] = [rooms[0]!, rooms[1]!];

/** item-05: Swap Stone through the pipeline — both teams move, protections, refusals that keep the stone, a race. */
describe.skipIf(!handle)('swap stone', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-05 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
  const swap = () => useItem(handle!.db, red, { userId: null, item: 'swap-stone', target: { team: green.team.id } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, { currentRoom: r1, visited: [lab.entry, r1], progress: { Bones: 1 }, currentRoomDone: false, inventory: { 'swap-stone': 1 } });
    await put(green.team.id, { currentRoom: r2, visited: [lab.entry, r2], completed: [r2], currentRoomDone: true });
  });

  it('swaps both teams: each arrives by relocation rules, progress reset, previousRoom set, both nudged', async () => {
    expect(await swap()).toMatchObject({ ok: true, outcome: 'applied', detail: { swapped: true, from: r1, to: r2 }, teams: [red.team.id, green.team.id].sort() });
    expect(await state(red.team.id)).toMatchObject({ currentRoom: r2, previousRoom: r1, progress: {}, currentRoomDone: false, inventory: { 'swap-stone': 0 } });
    expect(await state(green.team.id)).toMatchObject({ currentRoom: r1, previousRoom: r2, progress: {}, currentRoomDone: false });
    expect(await logged()).toMatchObject([{ item: 'swap-stone', targetTeamId: green.team.id, outcome: 'applied' }]);
  });

  it('a Portal Anchor blocks before a Shield, only the Anchor is spent, nobody moves; a Mirror Charm alone does not stop it', async () => {
    await put(green.team.id, { ...(await state(green.team.id)), inventory: { 'portal-anchor': 1, shield: 1, 'mirror-charm': 1 } });
    expect(await swap()).toMatchObject({ ok: true, outcome: 'blocked:portal-anchor', detail: { spent: [{ team: green.team.id, item: 'portal-anchor' }] } });
    expect(await state(green.team.id)).toMatchObject({ currentRoom: r2, inventory: { 'portal-anchor': 0, shield: 1, 'mirror-charm': 1 } });
    expect(await state(red.team.id)).toMatchObject({ currentRoom: r1, inventory: { 'swap-stone': 0 } });

    await put(red.team.id, { ...(await state(red.team.id)), inventory: { 'swap-stone': 1 } });
    await put(green.team.id, { ...(await state(green.team.id)), inventory: { 'mirror-charm': 1 } });
    expect(await swap()).toMatchObject({ ok: true, outcome: 'applied' });
    expect(await state(green.team.id)).toMatchObject({ currentRoom: r1, inventory: { 'mirror-charm': 1 } });
  });

  it('refuses and keeps the stone: own team, another labyrinth, a boss room on either side, a finished team', async () => {
    expect(await useItem(handle!.db, red, { userId: null, item: 'swap-stone', target: { team: red.team.id } })).toEqual({ ok: false, reason: 'pick another team' });
    await put(green.team.id, { ...(await state(green.team.id)), currentRoom: lab2.entry });
    expect(await swap()).toEqual({ ok: false, reason: 'that team is in another labyrinth' });
    await put(green.team.id, { ...(await state(green.team.id)), currentRoom: lab.boss });
    expect(await swap()).toEqual({ ok: false, reason: 'not into a boss room' });
    await put(green.team.id, { ...(await state(green.team.id)), currentRoom: r2, finished: true });
    expect(await swap()).toEqual({ ok: false, reason: 'that team has finished' });
    await put(green.team.id, { ...(await state(green.team.id)), finished: false });
    await put(red.team.id, { ...(await state(red.team.id)), currentRoom: lab.boss });
    expect(await swap()).toEqual({ ok: false, reason: 'not out of a boss room' });
    expect((await state(red.team.id)).inventory['swap-stone']).toBe(1);
    expect(await logged()).toEqual([]);
  });

  it('a swap and the target\'s own move at the same instant: the locks serialise them, the result is one consistent pair of rooms', async () => {
    const exit = board.edges.find((e) => (e.from === r2 || e.to === r2) && !e.door && e.from !== r1 && e.to !== r1); // not into the swapper's own room
    const next = exit ? (exit.from === r2 ? exit.to : exit.from) : null;
    const [s, m] = await Promise.all([swap(), next ? moveTeam(handle!.db, green, next) : Promise.resolve({ ok: false as const, reason: 'no exit' })]);
    const [r, g] = [await state(red.team.id), await state(green.team.id)];
    expect(r.currentRoom).not.toBe(g.currentRoom);
    expect((await logged()).length).toBe(s.ok ? 1 : 0);
    expect(r.inventory['swap-stone']).toBe(s.ok ? 0 : 1);
    if (s.ok && m.ok) expect([r.currentRoom, g.currentRoom].sort()).toEqual(exit ? [[r1, next].sort(), [r2, r1].sort()].find((pair) => pair.join() === [r.currentRoom, g.currentRoom].sort().join()) ?? [] : [r1, r2].sort());
  });
});
