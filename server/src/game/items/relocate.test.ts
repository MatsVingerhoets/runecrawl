import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, randomTeleportCandidates, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { firstTaskNeighbour } from '../boards/probe.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const entry = board.labyrinths[0]!.entry;
const den = firstTaskNeighbour(board);

/** item-03 / item-04 through the real pipeline: moved + persisted + logged, refusals keep the item, no Anchor spent. */
describe.skipIf(!handle)('smoke bomb, recall stone, random teleport', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-03/04 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: den, previousRoom: entry, currentRoomDone: false, visited: [entry, den], inventory: { 'smoke-bomb': 1, 'recall-stone': 1, 'random-teleport': 1, 'portal-anchor': 1 }, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put({});
  });

  it('smoke bomb: back to the entrance, bomb spent, anchor untouched, logged, nudged', async () => {
    const r = await useItem(handle!.db, red, { userId: null, item: 'smoke-bomb' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { from: den, to: entry }, teams: [red.team.id] });
    const s = await state();
    expect(s).toMatchObject({ currentRoom: entry, previousRoom: den, currentRoomDone: true, progress: {} });
    expect(s.inventory).toMatchObject({ 'smoke-bomb': 0, 'portal-anchor': 1 });
    expect((await logged()).map((e) => [e.item, e.outcome])).toEqual([['smoke-bomb', 'applied']]);
  });

  it('smoke bomb is refused, kept and unlogged with nothing to escape from', async () => {
    await put({ currentRoomDone: true, completed: [den] });
    expect(await useItem(handle!.db, red, { userId: null, item: 'smoke-bomb' })).toEqual({ ok: false, reason: 'nothing to escape from' });
    expect((await state()).inventory['smoke-bomb']).toBe(1);
    expect(await logged()).toEqual([]);
  });

  it('recall stone: to the entrance from anywhere in the labyrinth, refused at the entrance', async () => {
    const r = await useItem(handle!.db, red, { userId: null, item: 'recall-stone' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { from: den, to: entry } });
    expect((await state()).currentRoom).toBe(entry);
    await put({ currentRoom: entry, previousRoom: den, currentRoomDone: true });
    expect(await useItem(handle!.db, red, { userId: null, item: 'recall-stone' })).toEqual({ ok: false, reason: 'you are at the entrance already' });
    expect((await state()).inventory['recall-stone']).toBe(1);
  });

  it('random teleport: lands on a candidate, deterministic for the same seed + use id is not repeatable here, but always valid', async () => {
    const candidates = randomTeleportCandidates(board, await state(), DEFAULT_RULES);
    expect(candidates.length).toBeGreaterThan(0);
    const r = await useItem(handle!.db, red, { userId: null, item: 'random-teleport' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied' });
    const s = await state();
    expect(candidates).toContain(s.currentRoom);
    expect(s).toMatchObject({ previousRoom: den, progress: {} });
    expect(s.inventory).toMatchObject({ 'random-teleport': 0, 'portal-anchor': 1 });
  });
});
