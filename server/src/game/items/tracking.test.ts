import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, knownRooms, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const lab = board.labyrinths[0]!;
const chests = Object.values(board.rooms).filter((r) => r.labyrinth === lab.id && r.kind === 'chest').map((r) => r.id).sort();

/** item-11 target-less items through the pipeline: Tracking Rune snapshot, Treasure Map pick (per-team chests). */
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
    const state = { ...initialState(board), currentRoomDone: true, inventory: { 'tracking-rune': 2, 'treasure-map': 2, footprints: 3 }, ...extra };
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

  it('treasure map marks an unopened chest (kind only), prefers unknown ones, skips chests this team emptied (owner 2026-10-17: every team its own chests), none left → kept', async () => {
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
    // a rival emptying every chest changes nothing for Red; Red emptying them all → refused, kept
    await put(green.team.id, { ...(await state(green.team.id)), specialUses: Object.fromEntries(chests.map((c) => [c, 1])) });
    await put(red.team.id, { ...(await state(red.team.id)), inventory: { 'treasure-map': 1 } });
    expect((await useItem(handle!.db, red, { userId: null, item: 'treasure-map' })).ok).toBe(true);
    await put(red.team.id, { ...(await state(red.team.id)), inventory: { 'treasure-map': 1 }, specialUses: Object.fromEntries(chests.map((c) => [c, 1])) });
    expect(await useItem(handle!.db, red, { userId: null, item: 'treasure-map' })).toEqual({ ok: false, reason: 'no unopened chest left in this labyrinth' });
    expect((await state(red.team.id)).inventory['treasure-map']).toBe(1);
  });

  it('footprints: passed/completed from rival states, names only with nameTeams, one answer per room, only rooms you know', async () => {
    const [c0, c1] = chests as [string, string];
    await put(red.team.id, { intel: { [c0]: { kind: true }, [c1]: { kind: true } } }); // Red knows both chests from a map
    const r0 = await useItem(handle!.db, red, { userId: null, item: 'footprints', target: { room: c0 } });
    expect(r0).toMatchObject({ ok: true, detail: { room: c0, passed: true, completed: false } });
    const s = await state(red.team.id);
    expect(s.footprints[c0]).toEqual({ passed: true, completed: false, at: expect.any(String) }); // no team names by default
    expect(s.hints.at(-1)?.text).toMatch(/^Footprints \(.+\): rivals passed through, none completed it\.$/);
    if (r0.ok) expect(r0.view.rooms.find((x) => x.id === c0)?.footprints).toEqual(s.footprints[c0]);
    expect(await useItem(handle!.db, red, { userId: null, item: 'footprints', target: { room: c1 } })).toMatchObject({ ok: true, detail: { passed: false, completed: false } });
    expect(await useItem(handle!.db, red, { userId: null, item: 'footprints', target: { room: c0 } })).toEqual({ ok: false, reason: 'you already checked that room' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'footprints', target: {} })).toEqual({ ok: false, reason: 'pick a room' });
    const known = knownRooms(board, await state(red.team.id));
    const far = Object.values(board.rooms).find((r) => r.labyrinth === lab.id && r.kind === 'task' && !known.has(r.id))!.id;
    expect(await useItem(handle!.db, red, { userId: null, item: 'footprints', target: { room: far } })).toEqual({ ok: false, reason: 'you do not know that room' });
    expect((await state(red.team.id)).inventory.footprints).toBe(1);
    // names when the event allows it; a completed room reads as completed
    await put(red.team.id, { intel: { [c0]: { kind: true } } });
    await put(green.team.id, { currentRoom: c0, visited: [lab.entry, c0], completed: [c0] });
    const named = await useItem(handle!.db, { ...red, rules: { ...DEFAULT_RULES, footprints: { nameTeams: true } } }, { userId: null, item: 'footprints', target: { room: c0 } });
    expect(named).toMatchObject({ ok: true, detail: { passed: true, completed: true } });
    expect((await state(red.team.id)).footprints[c0]).toMatchObject({ passed: true, completed: true, teams: ['Green'] });
  });
});
