import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../db/index.js';
import { placeholderBoard } from './boards/placeholder.js';
import { teamTokens, type GameContext } from './service.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;

/** layout-03: the legend's public facts on every token — members, rooms completed, the end-boss finish place. */
describe.skipIf(!handle)('legend facts on team tokens', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let blue: GameContext;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'layout-03 test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = async (name: string) => (await db.insert(schema.teams).values({ eventId: event.id, name, color: '#123456' }).returning())[0]!;
    red = { event, board, team: await team('Red'), rules: DEFAULT_RULES };
    blue = { event, board, team: await team('Blue'), rules: DEFAULT_RULES };
    const rooms = Object.keys(board.rooms).slice(0, 3);
    await db.insert(schema.teamState).values({ teamId: red.team.id, state: { ...initialState(board), completed: rooms } });
    await db.insert(schema.teamState).values({ teamId: blue.team.id, state: initialState(board) });
    const user = async (username: string, rsn: string | null, displayName: string | null) => (await db.insert(schema.users).values({ keycloakSub: `l03-${event.id}-${username}`, username, rsn, displayName }).returning())[0]!;
    const [ann, ben, cas] = [await user('ann', 'Zezima', 'Ann'), await user('ben', null, 'Ben'), await user('cas', null, null)];
    await db.insert(schema.teamMembers).values([{ teamId: red.team.id, userId: ann.id }, { teamId: red.team.id, userId: ben.id }, { teamId: blue.team.id, userId: cas.id }]);
    const first = board.labyrinths[0]!.boss, last = board.labyrinths[board.labyrinths.length - 1]!.boss;
    await db.insert(schema.bossClears).values([
      { eventId: event.id, bossRoom: last, teamId: blue.team.id, place: 1, clearedAt: new Date('2026-10-20T10:00:00Z') },
      { eventId: event.id, bossRoom: last, teamId: red.team.id, place: 2, clearedAt: new Date('2026-10-20T10:05:00Z'), voided: true },
      ...(first !== last ? [{ eventId: event.id, bossRoom: first, teamId: red.team.id, place: 1, clearedAt: new Date('2026-10-20T09:00:00Z') }] : []),
    ]);
  });
  afterAll(async () => {
    if (event) {
      await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
      for (const u of ['ann', 'ben', 'cas']) await handle!.db.delete(schema.users).where(eq(schema.users.keycloakSub, `l03-${event.id}-${u}`));
    }
    await handle!.close();
  });

  it('members by RSN, else display name, else username; rooms completed across the board', async () => {
    const tokens = await teamTokens(handle!.db, blue);
    const r = tokens.find((t) => t.teamId === red.team.id)!;
    expect(r.members).toEqual(['Zezima', 'Ben']);
    expect(r.roomsCompleted).toBe(3);
    expect(tokens.find((t) => t.teamId === blue.team.id)!.members).toEqual(['cas']);
  });

  it('finish place comes from the end boss only; a voided clear and an earlier boss do not count', async () => {
    const tokens = await teamTokens(handle!.db, red);
    expect(tokens.find((t) => t.teamId === blue.team.id)!.finishPlace).toBe(1);
    expect(tokens.find((t) => t.teamId === red.team.id)!.finishPlace).toBeUndefined();
  });
});
