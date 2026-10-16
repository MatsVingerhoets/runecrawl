import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { DEFAULT_RULES, initialState, itemDef, type TeamState } from '@runecrawl/shared';
import { initDb, schema, type DbHandle } from '../../db/index.js';
import { placeholderBoard } from '../boards/placeholder.js';
import type { GameContext } from '../service.js';
import { acceptRewardForTeam } from '../rewards.js';
import { roomAction } from './index.js';

const handle: DbHandle | null = await initDb();
const board = placeholderBoard;
const joker = Object.values(board.rooms).find((r) => r.kind === 'joker')!;

/** room-types-09 end to end: swap through the room action, logged once taken; one swap per team per room, even when two press at once. */
describe.skipIf(!handle)("the Joker's Room (room-types-09)", () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'joker test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `joker-${Date.now()}`, username: `joker-${Date.now()}`, displayName: 'Joker tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  /** The team stands in the Joker's Room with these items. */
  const stand = async (inventory: Record<string, number>) => {
    const state: TeamState = { ...initialState(board), currentRoom: joker.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, joker.id], inventory };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const swap = (item: unknown) => roomAction(handle!.db, red, { userId, room: joker.id, action: 'swap', args: { item } });

  it('a refused swap spends nothing and writes nothing', async () => {
    await stand({ shield: 1 });
    await handle!.db.update(schema.teamState).set({ state: { ...(await state()), pouched: { shield: 1 } } }).where(eq(schema.teamState.teamId, red.team.id));
    expect(await swap('shield')).toEqual({ ok: false, reason: 'items in the Sealed Pouch cannot be swapped' });
    expect((await state()).inventory).toEqual({ shield: 1 });
  });

  it('swaps one item for a different one of the same rarity offered like a reward, logged once taken; only one of two presses at once wins', async () => {
    await stand({ shield: 2, 'smoke-bomb': 1 });
    const [a, b] = await Promise.all([swap('shield'), swap('smoke-bomb')]);
    const won = [a!, b!].flatMap((r) => (r.ok ? [r] : []));
    expect(won).toHaveLength(1);
    expect([a, b].find((r) => !r!.ok)).toEqual({ ok: false, reason: 'your team has used this room already' });
    const detail = won[0]!.detail as { item: string; rarity: string; gave: string };
    expect(detail.rarity).toBe('common');
    expect(detail.item).not.toBe(detail.gave);
    expect(itemDef(detail.item)!.rarity).toBe('common');
    const s = await state();
    expect(s.inventory[detail.gave]).toBe(detail.gave === 'shield' ? 1 : 0);
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'joker', room: joker.id, items: [{ item: detail.item, rarity: 'common' }] })]);
    expect(await acceptRewardForTeam(handle!.db, red, userId, s.pendingRewards[0]!.id, undefined)).toMatchObject({ ok: true });
    expect((await state()).inventory[detail.item]).toBeGreaterThanOrEqual(1);
    const rows = await handle!.db.select().from(schema.rewardLog).where(and(eq(schema.rewardLog.eventId, event.id), eq(schema.rewardLog.source, 'joker')));
    expect(rows).toEqual([expect.objectContaining({ room: joker.id, rarity: 'common', items: [{ item: detail.item, rarity: 'common' }], userId })]);
  });
});
