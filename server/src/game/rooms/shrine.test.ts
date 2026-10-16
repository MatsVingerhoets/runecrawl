import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const shrine = Object.values(board.rooms).find((r) => r.kind === 'shrine')!;

/** room-types-10 end to end: waking through the room action sets this team's curse; one of two presses at once wins. */
describe.skipIf(!handle)('the Cursed Shrine (room-types-10)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'shrine test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `shrine-${Date.now()}`, username: `shrine-${Date.now()}`, displayName: 'Shrine tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  /** The team stands at the shrine. */
  const stand = async (inventory: Record<string, number>) => {
    const state: TeamState = { ...initialState(board), currentRoom: shrine.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, shrine.id], inventory };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const wake = () => roomAction(handle!.db, red, { userId, room: shrine.id, action: 'wake' });

  it('wakes once: the curse, both next-boss modifiers and the use are saved; a second press at once is refused', async () => {
    await stand({});
    const [a, b] = await Promise.all([wake(), wake()]);
    expect([a, b].filter((r) => r!.ok)).toHaveLength(1);
    expect([a, b].find((r) => !r!.ok)).toEqual({ ok: false, reason: 'your team has woken this shrine already' });
    const s = await state();
    expect(s.shrine).toEqual({ room: shrine.id });
    expect(s.taskModifiers).toEqual([expect.objectContaining({ target: 'next-boss', delta: 1, source: 'cursed-shrine' })]);
    expect(s.rewardModifiers).toEqual([expect.objectContaining({ target: 'next-boss', extraRolls: 1, minRarity: 'rare', source: 'cursed-shrine' })]);
  });
});
