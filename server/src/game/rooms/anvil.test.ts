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
const anvil = Object.values(board.rooms).find((r) => r.kind === 'anvil')!;

/** room-types-08 end to end: forge through the room action, logged; one forge per team per anvil, even when two press at once. */
describe.skipIf(!handle)("the Smith's Anvil (room-types-08)", () => {
  let event: typeof schema.events.$inferSelect;
  let red: GameContext;
  let userId: string;

  beforeAll(async () => {
    const db = handle!.db;
    [event] = (await db.insert(schema.events).values({ name: 'anvil test', boardId: board.id, status: 'finished' }).returning()) as [typeof event];
    const team = (await db.insert(schema.teams).values({ eventId: event.id, name: 'Red', color: '#123456' }).returning())[0]!;
    const user = (await db.insert(schema.users).values({ keycloakSub: `anvil-${Date.now()}`, username: `anvil-${Date.now()}`, displayName: 'Anvil tester' }).returning())[0]!;
    userId = user.id;
    await db.insert(schema.teamMembers).values({ teamId: team.id, userId });
    red = { event, board, team, rules: DEFAULT_RULES };
  });
  afterAll(async () => {
    if (event) await handle!.db.delete(schema.events).where(eq(schema.events.id, event.id));
    if (userId) await handle!.db.delete(schema.users).where(eq(schema.users.id, userId));
    await handle!.close();
  });

  /** The team stands at the anvil with these items. */
  const stand = async (inventory: Record<string, number>) => {
    const state: TeamState = { ...initialState(board), currentRoom: anvil.id, currentRoomDone: true, visited: [board.labyrinths[0]!.entry, anvil.id], inventory };
    await handle!.db.insert(schema.teamState).values({ teamId: red.team.id, state }).onConflictDoUpdate({ target: schema.teamState.teamId, set: { state } });
  };
  const state = async () => (await handle!.db.query.teamState.findFirst({ where: eq(schema.teamState.teamId, red.team.id) }))!.state as TeamState;
  const forge = (items: unknown) => roomAction(handle!.db, red, { userId, room: anvil.id, action: 'forge', args: { items } });

  it('a refused forge spends nothing and writes nothing', async () => {
    await stand({ shield: 1, 'lucky-coin': 1 });
    expect(await forge(['shield', 'lucky-coin'])).toEqual({ ok: false, reason: 'both items must be of the same rarity' });
    expect((await state()).inventory).toEqual({ shield: 1, 'lucky-coin': 1 });
  });

  it('forges two commons into one uncommon offered like a reward, logged once taken; only one of two presses at once wins', async () => {
    await stand({ shield: 2, 'smoke-bomb': 2 });
    const [a, b] = await Promise.all([forge(['shield', 'shield']), forge(['smoke-bomb', 'smoke-bomb'])]);
    const won = [a!, b!].flatMap((r) => (r.ok ? [r] : []));
    expect(won).toHaveLength(1);
    expect([a, b].find((r) => !r!.ok)).toEqual({ ok: false, reason: 'your team has used this anvil already' });
    const detail = won[0]!.detail as { item: string; rarity: string; gave: string[] };
    expect(detail.rarity).toBe('uncommon');
    expect(itemDef(detail.item)!.rarity).toBe('uncommon');
    const s = await state();
    expect(s.inventory[detail.gave[0]!]).toBe(0);
    expect(s.pendingRewards).toEqual([expect.objectContaining({ source: 'anvil', room: anvil.id, items: [{ item: detail.item, rarity: 'uncommon' }] })]);
    expect(await acceptRewardForTeam(handle!.db, red, userId, s.pendingRewards[0]!.id, undefined)).toMatchObject({ ok: true });
    expect((await state()).inventory[detail.item]).toBe(1);
    const rows = await handle!.db.select().from(schema.rewardLog).where(and(eq(schema.rewardLog.eventId, event.id), eq(schema.rewardLog.source, 'anvil')));
    expect(rows).toEqual([expect.objectContaining({ room: anvil.id, rarity: 'uncommon', items: [{ item: detail.item, rarity: 'uncommon' }], userId })]);
  });
});
