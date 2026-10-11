import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import { STALE, type GameContext } from '../service.js';
import { roomAction, ROOM_ACTIONS } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const anvil = Object.values(board.rooms).find((r) => r.kind === 'anvil')!;
const task = Object.values(board.rooms).find((r) => r.kind === 'task')!;

/** room-types-03: the room-action router — the lock, the "still in that room" check, refusals that write nothing. */
describe.skipIf(!handle)('room actions (room-types-03)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'room-types-03 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    red = { event, board, team, rules: DEFAULT_RULES };
    // a stand-in action until the anvil ticket adds the real one
    ROOM_ACTIONS.anvil = {
      test: {
        validate: (a) => (a.args.refuse ? 'the anvil is cold' : null),
        apply: (a, s) => {
          const st = s.get(a.ctx.team.id);
          s.set(a.ctx.team.id, { ...st, inventory: { ...st.inventory, shield: (st.inventory.shield ?? 0) + 1 } });
          return { detail: { forged: 'shield' } };
        },
      },
    };
  });
  afterAll(async () => {
    delete ROOM_ACTIONS.anvil;
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    await handle!.close();
  });

  const put = async (extra: Partial<TeamState>) => {
    const state = { ...initialState(board), currentRoom: anvil.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, anvil.id], ...extra };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;

  it('runs the kind\'s handler in the team\'s own room and returns the fresh view', async () => {
    await put({});
    const r = await roomAction(handle!.db, red, { userId: null, room: anvil.id, action: 'test' });
    expect(r).toMatchObject({ ok: true, detail: { forged: 'shield' } });
    if (r.ok) expect(r.view.state.inventory.shield).toBe(1);
    expect((await state()).inventory.shield).toBe(1);
  });

  it('refuses — and writes nothing — for another room, a refused press, an unknown action or a stale view', async () => {
    await put({ currentRoom: task.id });
    expect(await roomAction(handle!.db, red, { userId: null, room: anvil.id, action: 'test' })).toEqual({ ok: false, reason: 'you are not in that room any more' });
    await put({});
    expect(await roomAction(handle!.db, red, { userId: null, room: anvil.id, action: 'test', args: { refuse: true } })).toEqual({ ok: false, reason: 'the anvil is cold' });
    expect(await roomAction(handle!.db, red, { userId: null, room: anvil.id, action: 'melt' })).toEqual({ ok: false, reason: 'nothing to do with that here' });
    expect(await roomAction(handle!.db, red, { userId: null, room: task.id, action: 'test' })).toEqual({ ok: false, reason: 'nothing to do there' });
    expect(await roomAction(handle!.db, red, { userId: null, room: anvil.id, action: 'test', rev: 99 })).toEqual({ ok: false, reason: STALE });
    expect((await state()).inventory.shield ?? 0).toBe(0);
  });
});
