import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, isSpecialKind, teleportRoomOf, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const entry = board.labyrinths[0]!.entry;
const portal = teleportRoomOf(board, board.labyrinths[0]!.id)!;

/** item-09 through the pipeline: intel + hint persisted and in the view, nothing in another team's view, refusals keep the item. */
describe.skipIf(!handle)('locators', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-09 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: entry, currentRoomDone: true, inventory: { 'boss-locator': 1, 'dungeon-compass': 1, 'ancient-compass': 1 }, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, {});
    await put(green.team.id, {});
  });

  it('boss locator marks the portal room for this team only; a second one is refused and kept', async () => {
    const r = await useItem(handle!.db, red, { userId: null, item: 'boss-locator' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { room: portal.id } });
    const s = await state(red.team.id);
    expect(s.intel).toEqual({ [portal.id]: { kind: true } });
    expect(s.hints.map((h) => h.item)).toEqual(['boss-locator']);
    if (r.ok) {
      expect(r.view.rooms.find((x) => x.id === portal.id)).toMatchObject({ kind: 'teleport', portal: true, visited: false, intel: { kind: true } });
      expect(r.view.hints).toHaveLength(1);
    }
    await put(red.team.id, { ...s, inventory: { 'boss-locator': 1 } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'boss-locator' })).toEqual({ ok: false, reason: 'you already know the way' });
    expect((await state(red.team.id)).inventory['boss-locator']).toBe(1);
    // nothing leaked to Green
    const g = await state(green.team.id);
    expect(g.intel).toEqual({});
    expect(g.hints).toEqual([]);
  });

  it('dungeon compass leaves one hint and reveals no room; ancient compass reveals the generated special rooms (room-types-02)', async () => {
    const c = await useItem(handle!.db, red, { userId: null, item: 'dungeon-compass' });
    expect(c.ok).toBe(true);
    if (c.ok) expect(['N', 'E', 'S', 'W']).toContain(c.detail.direction);
    const s = await state(red.team.id);
    expect(s.intel).toEqual({});
    expect(s.hints[0]?.text).toMatch(/^Compass \(from /);
    expect(await useItem(handle!.db, red, { userId: null, item: 'ancient-compass' })).toMatchObject({ ok: true });
    const after = await state(red.team.id);
    expect(after.inventory['ancient-compass']).toBe(0);
    expect(Object.keys(after.intel).some((id) => isSpecialKind(red.board.rooms[id]!.kind))).toBe(true);
  });
});
