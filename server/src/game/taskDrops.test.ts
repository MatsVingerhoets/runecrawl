import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { viewForTeam, type GameContext } from './service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const room = Object.values(board.rooms).find((r) => r.kind === 'task' && r.task)!;
const item = room.task!.options[0]![0]!.items[0]!;
const start = initialState(board).currentRoom;

/** task-card-drop-checklist: the view's counted drops of the current attempt — own team, this room, this tracker, live progress. */
describe.skipIf(!handle)('task drops on the view', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let blue: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'task drops test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    blue = { event, board, team: await team('Blue'), rules: DEFAULT_RULES };
    await db.insert(schema.teamState).values({ teamId: red.team.id, state: { ...initialState(board), currentRoom: room.id, visited: [start, room.id], progress: { [item.toLowerCase()]: 2 } } });
    await db.insert(schema.teamState).values({ teamId: blue.team.id, state: { ...initialState(board), currentRoom: room.id, progress: {} } });
    const [ann] = await db.insert(schema.users).values({ keycloakSub: `td-${event.id}`, username: 'ann', rsn: 'Zezima' }).returning();
    const at = (min: number) => new Date(Date.parse('2026-10-21T10:00:00Z') + min * 60_000);
    const drop = (teamId: string, min: number, extra: Partial<typeof schema.drops.$inferInsert> = {}) => ({ eventId: event.id, teamId, userId: ann!.id, tileId: room.id, itemName: item, quantity: 1, source: 'dink' as const, status: 'counted' as const, tracker: 'room' as const, createdAt: at(min), ...extra });
    await db.insert(schema.drops).values([
      drop(red.team.id, 0, { userId: null }), // a previous attempt (before the team left and came back)
      drop(red.team.id, 5),
      drop(red.team.id, 6, { userId: null }),
      drop(red.team.id, 7, { status: 'undone' }),
      drop(red.team.id, 8, { tileId: start }),
      drop(red.team.id, 9, { tracker: 'contract' }),
      drop(blue.team.id, 10),
    ]);
  });
  afterAll(async () => {
    if (event) {
      await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
      await handle!.db.delete(schema.users).where(eq(schema.users.keycloakSub, `td-${event.id}`));
    }
    await handle!.close();
  });

  it('the newest counted room drops that make up the live progress, oldest first, named by RSN', async () => {
    const v = await viewForTeam(handle!.db, red);
    expect(v.taskDrops).toEqual([
      { item, quantity: 1, by: 'Zezima', at: '2026-10-21T10:05:00.000Z' },
      { item, quantity: 1, by: 'a teammate', at: '2026-10-21T10:06:00.000Z' },
    ]);
  });

  it('no progress, no rows — and a rival never sees the drops', async () => {
    expect((await viewForTeam(handle!.db, blue)).taskDrops).toEqual([]);
  });
});
