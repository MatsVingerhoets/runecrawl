import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const lab = board.labyrinths[0]!;
const chests = Object.values(board.rooms).filter((r) => r.labyrinth === lab.id && r.kind === 'chest').map((r) => r.id).sort();

/** item-11 target-less items through the pipeline: Tracking Rune snapshot, Treasure Map pick + chest_openings. */
describe.skipIf(!handle)('tracking items', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-11 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    green = { event, board, team: await team('Green'), rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (teamId: string, extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoomDone: true, inventory: { 'tracking-rune': 2, 'treasure-map': 2 }, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async (teamId: string) => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, teamId) }))!.state as TeamState;
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await handle!.db.delete(schema.chestOpenings).where(eq(schema.chestOpenings.eventId, event.id));
    await put(red.team.id, {});
    await put(green.team.id, { currentRoom: chests[0]!, visited: [lab.entry, chests[0]!] });
  });

  it('tracking rune snapshots every other team (room + time) and does not follow them; a later rune replaces it', async () => {
    const r = await useItem(handle!.db, red, { userId: null, item: 'tracking-rune' });
    expect(r).toMatchObject({ ok: true, outcome: 'applied', detail: { teams: 1 } });
    const s = await state(red.team.id);
    expect(s.sightings).toEqual([{ teamId: green.team.id, room: chests[0], at: expect.any(String) }]);
    expect(JSON.stringify(s)).not.toContain('"inventory":{"tracking-rune":2'.slice(0, 0) + 'Green'); // nothing but id/room/time of the rival
    await put(green.team.id, { currentRoom: lab.entry });
    expect((await state(red.team.id)).sightings[0]!.room).toBe(chests[0]);
    await put(red.team.id, { ...(await state(red.team.id)), inventory: { 'tracking-rune': 1 } });
    await useItem(handle!.db, red, { userId: null, item: 'tracking-rune' });
    expect((await state(red.team.id)).sightings).toEqual([{ teamId: green.team.id, room: lab.entry, at: expect.any(String) }]);
    // Green learned nothing
    expect((await state(green.team.id)).sightings).toEqual([]);
  });

  it('treasure map marks an unopened chest (kind only), prefers unknown ones, skips chests anyone opened, none left → kept', async () => {
    expect(chests.length).toBeGreaterThanOrEqual(2);
    const first = await useItem(handle!.db, red, { userId: null, item: 'treasure-map' });
    expect(first.ok).toBe(true);
    const picked = first.ok ? (first.detail!.room as string) : '';
    expect(chests).toContain(picked);
    const s1 = await state(red.team.id);
    expect(s1.intel).toEqual({ [picked]: { kind: true } });
    if (first.ok) {
      const room = first.view.rooms.find((x) => x.id === picked)!;
      expect(room).toMatchObject({ kind: 'chest', visited: false, intel: { kind: true } });
      expect(room.chest).toBeUndefined(); // the emptied flag needs content intel or a visit
      expect(JSON.stringify(first.view)).not.toContain('contents');
    }
    // the second map prefers a chest Red does not know yet
    const second = await useItem(handle!.db, red, { userId: null, item: 'treasure-map' });
    expect(second.ok && second.detail!.room).not.toBe(picked);
    // every chest opened by someone → refused, kept
    await handle!.db.insert(schema.chestOpenings).values(chests.map((roomId) => ({ eventId: event.id, roomId, teamId: green.team.id })));
    await put(red.team.id, { ...(await state(red.team.id)), inventory: { 'treasure-map': 1 } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'treasure-map' })).toEqual({ ok: false, reason: 'no unopened chest left in this labyrinth' });
    expect((await state(red.team.id)).inventory['treasure-map']).toBe(1);
  });
});
