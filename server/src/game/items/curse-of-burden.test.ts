import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { moveTeam, viewForTeam, type GameContext } from '../service.js';
import { useItem } from '../useItem.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const lab = board.labyrinths[0]!;
// a task room next to the entry, and a task room next to that one
const next = (room: string) => board.edges.filter((e) => e.from === room || e.to === room).map((e) => (e.from === room ? e.to : e.from)).find((id) => board.rooms[id]!.kind === 'task' && !board.edges.find((e) => (e.from === room && e.to === id) || (e.to === room && e.from === id))?.door)!;
const t1 = next(lab.entry);
const t2 = next(t1);
const count = (task: { options: { count: number }[][] }) => task.options[0]![0]!.count;

/** item-06: Curse of Burden through the pipeline, on top of sys-08 task modifiers. */
describe.skipIf(!handle)('curse of burden', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let green: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'item-06 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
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
  const curse = () => useItem(handle!.db, red, { userId: null, item: 'curse-of-burden', target: { team: green.team.id } });
  beforeEach(async () => {
    await handle!.db.delete(schema.itemEvents).where(eq(schema.itemEvents.eventId, event.id));
    await put(red.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], inventory: { 'curse-of-burden': 2 } });
    await put(green.team.id, { currentRoom: t1, currentRoomDone: false, visited: [lab.entry, t1], progress: {} });
  });

  it("raises the target's current incomplete task by rules.curse.delta; their view shows the new count with the base and source", async () => {
    const base = count(board.rooms[t1]!.task!);
    expect(await curse()).toMatchObject({ ok: true, outcome: 'applied', detail: { cursed: 'room', delta: 1 }, teams: [red.team.id, green.team.id].sort() });
    const g = await state(green.team.id);
    expect(g.taskModifiers).toEqual([{ id: expect.any(String), target: { room: t1 }, delta: 1, source: 'curse-of-burden' }]);
    expect(g.currentRoomDone).toBe(false);
    const room = (await viewForTeam(handle!.db, green)).rooms.find((r) => r.id === t1)!;
    expect(count(room.task!)).toBe(base + 1);
    expect(count(room.taskBase!)).toBe(base);
    expect(room.taskModifiers).toEqual([{ source: 'curse-of-burden', delta: 1 }]);
    // the user's own view is untouched
    expect((await viewForTeam(handle!.db, red)).rooms.find((r) => r.id === t1)!.taskBase).toBeUndefined();
  });

  it('a target in a completed room gets a floating curse that binds to the next incomplete task room they enter', async () => {
    await put(green.team.id, { currentRoom: t1, visited: [lab.entry, t1], completed: [t1], currentRoomDone: true });
    expect(await curse()).toMatchObject({ ok: true, outcome: 'applied', detail: { cursed: 'next-monster' } });
    expect((await state(green.team.id)).taskModifiers[0]!.target).toBe('next-monster');
    expect((await moveTeam(handle!.db, green, t2)).ok).toBe(true);
    const g = await state(green.team.id);
    expect(g.taskModifiers[0]!.target).toEqual({ room: t2 });
    expect(g.completed).toEqual([t1]); // never completes or un-completes anything
  });

  it('refuses a second curse while one is active (maxActive 1) and keeps the item', async () => {
    expect((await curse()).ok).toBe(true);
    expect(await curse()).toEqual({ ok: false, reason: 'already cursed' });
    expect((await state(red.team.id)).inventory['curse-of-burden']).toBe(1);
    expect((await state(green.team.id)).taskModifiers).toHaveLength(1);
  });

  it('a Shield blocks it; a Mirror Charm sends it onto the user, whose own current task gets heavier', async () => {
    await put(green.team.id, { ...(await state(green.team.id)), inventory: { shield: 1 } });
    expect(await curse()).toMatchObject({ ok: true, outcome: 'blocked:shield' });
    expect((await state(green.team.id)).taskModifiers).toEqual([]);

    await put(green.team.id, { ...(await state(green.team.id)), inventory: { 'mirror-charm': 1 } });
    expect(await curse()).toMatchObject({ ok: true, outcome: 'reflected', detail: { reflected: 'applied', effect: 'applied', cursed: 'room' } });
    expect((await state(green.team.id)).taskModifiers).toEqual([]);
    expect((await state(red.team.id)).taskModifiers).toEqual([{ id: expect.any(String), target: { room: t1 }, delta: 1, source: 'curse-of-burden' }]);
    expect((await state(red.team.id)).inventory['curse-of-burden']).toBe(0);
  });
});
