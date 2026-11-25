import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, oracleRooms, visibleRooms, type Direction, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const entry = board.labyrinths[0]!.entry;

/** item-10 through the pipeline: intel persisted and projected, invalid targets refused before consume. */
describe.skipIf(!handle)('scouting items', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-10 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const [team] = await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning();
    red = { event, board, team: team!, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoomDone: true, inventory: { clairvoyance: 2, 'cartographers-ink': 2, 'oracle-eye': 2 }, ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put({});
  });

  it('clairvoyance and ink reveal a fog-adjacent room (content / exits) in the view; unknown rooms and repeats are refused and kept', async () => {
    // a: a neighbour with a task or a chest (the other one may be a special room)
    const seen = [...visibleRooms(board, await state())].filter((id) => id !== entry).sort((x, y) => Number(!!(board.rooms[y]!.task ?? board.rooms[y]!.chest)) - Number(!!(board.rooms[x]!.task ?? board.rooms[x]!.chest)));
    const [a, b] = seen as [string, string];
    const c = await useItem(handle!.db, red, { userId: null, item: 'clairvoyance', target: { room: a } });
    expect(c).toMatchObject({ ok: true, detail: { room: a } });
    if (c.ok) {
      const room = c.view.rooms.find((x) => x.id === a)!;
      expect(room.intel).toEqual({ kind: true, content: true, exits: true });
      expect(room.visited).toBe(false);
      expect(room.task ?? room.chest).toBeTruthy();
      expect(JSON.stringify(c.view)).not.toMatch(/contents|mimic/);
    }
    expect(await useItem(handle!.db, red, { userId: null, item: 'clairvoyance', target: { room: a } })).toEqual({ ok: false, reason: 'you already know what is there' });
    const far = Object.values(board.rooms).find((r) => r.labyrinth === board.rooms[entry]!.labyrinth && r.kind === 'task' && !seen.includes(r.id) && r.id !== entry)!.id;
    const farRoom = board.rooms[far]!;
    expect(await useItem(handle!.db, red, { userId: null, item: 'clairvoyance', target: { cell: { labyrinth: farRoom.labyrinth, x: 99, y: 99 } } })).toEqual({ ok: false, reason: 'there is no room there' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'clairvoyance', target: { cell: { labyrinth: farRoom.labyrinth, x: 'a', y: 0 } } })).toEqual({ ok: false, reason: 'pick a room' });
    const mist = await useItem(handle!.db, red, { userId: null, item: 'clairvoyance', target: { cell: { labyrinth: farRoom.labyrinth, x: farRoom.x, y: farRoom.y } } }); // a position under the mist resolves to its room (the last clairvoyance)
    expect(mist).toMatchObject({ ok: true, detail: { room: far } });
    const ink = await useItem(handle!.db, red, { userId: null, item: 'cartographers-ink', target: { room: b } });
    expect(ink).toMatchObject({ ok: true, detail: { room: b } });
    if (ink.ok) expect(ink.view.edges.some((e) => (e.from === b || e.to === b) && e.from !== entry && e.to !== entry)).toBe(true);
    const s = await state();
    expect(s.inventory).toEqual({ clairvoyance: 0, 'cartographers-ink': 1, 'oracle-eye': 2 });
    expect(s.hints.map((h) => h.item)).toEqual(['clairvoyance', 'clairvoyance', 'cartographers-ink']);
  });

  it('oracle eye reveals up to the rule count in a direction with rooms, is refused where there is nothing, and needs a direction', async () => {
    const s0 = await state();
    const dirs: Direction[] = ['N', 'E', 'S', 'W'];
    const full = dirs.find((d) => oracleRooms(board, s0, d, DEFAULT_RULES).length > 0)!;
    const empty = dirs.find((d) => oracleRooms(board, s0, d, DEFAULT_RULES).length === 0)!;
    expect(full && empty).toBeTruthy();
    expect(await useItem(handle!.db, red, { userId: null, item: 'oracle-eye', target: { direction: empty } })).toEqual({ ok: false, reason: 'nothing to see that way' });
    expect(await useItem(handle!.db, red, { userId: null, item: 'oracle-eye', target: {} })).toEqual({ ok: false, reason: 'pick a direction' });
    const r = await useItem(handle!.db, red, { userId: null, item: 'oracle-eye', target: { direction: full } });
    expect(r.ok).toBe(true);
    const rooms = r.ok ? (r.detail!.rooms as string[]) : [];
    expect(rooms.length).toBeGreaterThanOrEqual(1);
    expect(rooms.length).toBeLessThanOrEqual(DEFAULT_RULES.oracleEye.rooms);
    const s = await state();
    for (const id of rooms) expect(s.intel[id]).toEqual({ kind: true, content: true });
    expect(s.inventory['oracle-eye']).toBe(1);
  });
});
