import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, edgeKey, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { lockedDoor } from '../boards/probe.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const door = lockedDoor(board);
const wrongKey = door.key === 'key:bronze' ? 'key:iron' : 'key:bronze';
// a passage from the door's room that is not the door
const passage = board.edges.find((e) => (e.from === door.from || e.to === door.from) && !e.door && !e.teleport)!;
const plainTo = passage.from === door.from ? passage.to : passage.from;

/** item-01: the three gate openers through the pipeline; the roll is the seeded rng against rules.lockpick. */
describe.skipIf(!handle)('gate openers', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  const withChance = (successChance: number): GameContext => ({ ...red, rules: { ...DEFAULT_RULES, lockpick: { successChance } } });

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-01 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: door.from, currentRoomDone: true, visited: [door.from], ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const logged = async () => handle!.db.select().from(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
  const use = (ctx: GameContext, item: string, to = door.to) => useItem(handle!.db, ctx, { userId: null, item, target: { to } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put({ inventory: { 'lockpick-set': 2, 'skeleton-key': 1, [door.key]: 1, [wrongKey]: 1 } });
  });

  it('a key opens only its own metal; a skeleton key opens any door; both are spent and the door stays open for this team', async () => {
    expect(await use(red, wrongKey)).toEqual({ ok: false, reason: `that door takes ${door.key}` });
    expect(await use(red, 'skeleton-key')).toMatchObject({ ok: true, outcome: 'applied', detail: { to: door.to, opened: true } });
    const s = await state();
    expect(s.openedDoors).toEqual([edgeKey(door.from, door.to)]);
    expect(s.inventory).toMatchObject({ 'skeleton-key': 0, [wrongKey]: 1, [door.key]: 1 });
    expect(await use(red, door.key)).toEqual({ ok: false, reason: 'door already open' });
    expect(await use(red, 'lockpick-set')).toEqual({ ok: false, reason: 'door already open' });
    expect((await state()).inventory).toMatchObject({ [door.key]: 1, 'lockpick-set': 2 });
  });

  it('a lockpick rolls rules.lockpick.successChance: 0 never opens (set spent, no-effect), 1 always opens (applied)', async () => {
    expect(await use(withChance(0), 'lockpick-set')).toMatchObject({ ok: true, outcome: 'no-effect', detail: { to: door.to, picked: false } });
    expect(await state()).toMatchObject({ openedDoors: [], inventory: { 'lockpick-set': 1 } });
    expect(await use(withChance(1), 'lockpick-set')).toMatchObject({ ok: true, outcome: 'applied', detail: { picked: true } });
    expect(await state()).toMatchObject({ openedDoors: [edgeKey(door.from, door.to)], inventory: { 'lockpick-set': 0 } });
    expect((await logged()).map((e) => e.outcome).sort()).toEqual(['applied', 'no-effect']);
  });

  it('refuses before consuming: no door that way, a room not next door, a missing target', async () => {
    expect(await use(red, 'lockpick-set', plainTo)).toEqual({ ok: false, reason: 'no door there' });
    expect(await use(red, 'skeleton-key', 'nowhere')).toEqual({ ok: false, reason: 'no door there' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'skeleton-key' })).toEqual({ ok: false, reason: 'pick a door' });
    expect((await state()).inventory).toMatchObject({ 'lockpick-set': 2, 'skeleton-key': 1 });
    expect(await logged()).toEqual([]);
  });
});
