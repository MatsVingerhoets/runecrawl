import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { firstTaskNeighbour } from '../boards/probe.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const den = firstTaskNeighbour(board);

/** item-02: the Cloak through the real pipeline — consumed, bypassed persisted, logged, nudged; refusals keep it. */
describe.skipIf(!handle)('cloak (item-02)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-02 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: den, currentRoomDone: false, visited: [board.labyrinths[0]!.entry, den], inventory: { cloak: 1 }, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put({});
  });

  it('sneaks past the den: cloak gone, room bypassed (persisted), moves open, event logged, team nudged', async () => {
    const r = await useItem(handle!.db, red, { userId: null, item: 'cloak' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { room: den }, teams: [red.team.id] });
    const s = await state();
    expect(s.inventory.cloak).toBe(0);
    expect(s.bypassed).toEqual([den]);
    expect(s.completed).toEqual([]);
    expect(s.currentRoomDone).toBe(true);
    if (r.ok) {
      expect(r.view.rooms.find((x) => x.id === den)?.bypassed).toBe(true);
      expect(r.view.state.moves.every((m) => !m.blocked)).toBe(true);
    }
    expect((await logged()).map((e) => [e.item, e.outcome])).toEqual([['cloak', 'applied']]);
  });

  it('keeps the cloak and writes nothing when the room is already done', async () => {
    await put({ currentRoomDone: true, completed: [den] });
    expect(await useItem(handle!.db, red, { userId: null, item: 'cloak' })).toEqual({ ok: false, reason: 'this room is already done' });
    expect((await state()).inventory.cloak).toBe(1);
    expect(await logged()).toEqual([]);
  });
});
