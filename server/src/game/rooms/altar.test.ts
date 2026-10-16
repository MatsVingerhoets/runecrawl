import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const altar = Object.values(board.rooms).find((r) => r.kind === 'altar')!;

/** room-types-14 end to end: an offering through the room action destroys the item and applies its blessing; one of two presses at once wins. */
describe.skipIf(!handle)('the Blood Altar (room-types-14)', () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'altar test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `altar-${Date.now()}`, username: `altar-${Date.now()}`, displayName: 'Altar tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  /** The team stands at the altar with these items. */
  const stand = async (inventory: Record<string, number>) => {
    const state: TeamState = { ...initialState(board), currentRoom: altar.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, altar.id], inventory };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const offer = (item: unknown) => roomAction(handle!.db, red, { userId, room: altar.id, action: 'offer', args: { item } });

  it('a rare offering: the item is gone and the next boss asks one less; a second press at once is refused', async () => {
    await stand({ cloak: 1, 'lucky-coin': 1 });
    const [a, b] = await Promise.all([offer('cloak'), offer('lucky-coin')]);
    const won = [a!, b!].flatMap((r) => (r.ok ? [r] : []));
    expect(won).toHaveLength(1);
    expect([a, b].find((r) => !r!.ok)).toEqual({ ok: false, reason: 'your team has used this altar already' });
    const s = await state();
    const gave = (won[0]!.detail as { gave: string }).gave;
    expect(s.inventory[gave]).toBe(0);
    expect(s.pendingRewards).toEqual([]);
    if (gave === 'cloak') expect(s.taskModifiers).toEqual([expect.objectContaining({ target: 'next-boss', delta: -1, source: 'blood-altar' })]);
    else expect(s.rewardModifiers).toEqual([expect.objectContaining({ target: 'next-monster', extraRolls: 1, minRarity: 'rare', source: 'blood-altar' })]);
  });

  it('a legendary is refused and stays (owner: not offerable)', async () => {
    await stand({ 'swap-stone': 1 });
    expect(await offer('swap-stone')).toEqual({ ok: false, reason: 'the altar takes no legendary items' });
    expect((await state()).inventory).toEqual({ 'swap-stone': 1 });
  });
});
