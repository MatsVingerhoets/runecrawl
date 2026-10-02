import { randomUUID } from 'node:crypto';
import { autoResolve, monsterRewardOn, seededRng, type Board, type EventRules, type PendingReward, type TeamState } from '@runecrawl/shared';
import { schema } from '../db/index.js';

/** What the reward hooks need of the event: its id (rows), seed (rolls) and rules. */
export interface RewardContext {
  event: { id: string; seed: number };
  rules: EventRules;
}

/** The transaction handle the hooks write rows through (the `tx` of `withTeamStates`). */
type Tx = { insert(table: typeof schema.rewardLog): { values(rows: (typeof schema.rewardLog.$inferInsert)[]): Promise<unknown> } };

export async function insertRewardRows(tx: Tx, rows: (typeof schema.rewardLog.$inferInsert)[]): Promise<void> {
  if (rows.length) await tx.insert(schema.rewardLog).values(rows);
}

const rarityOf = (items: PendingReward['items']): string => items.map((i) => i.rarity).sort((a, b) => ['common', 'uncommon', 'rare', 'legendary'].indexOf(b) - ['common', 'uncommon', 'rare', 'legendary'].indexOf(a))[0] ?? 'common';

/** One log row for a granted offer; `granted` (the picked alternative + the rest) when the team chose, else every item. */
export const rewardRow = (ctx: RewardContext, teamId: string, userId: string | null, pending: PendingReward, auto: boolean, now: Date, granted?: readonly string[]): typeof schema.rewardLog.$inferInsert => ({
  eventId: ctx.event.id,
  teamId,
  userId,
  source: pending.source,
  pool: pending.pool ?? null,
  rarity: rarityOf(pending.items),
  items: granted ? granted.map((item) => ({ item, rarity: pending.items.find((i) => i.item === item)?.rarity ?? 'common' })) : pending.items,
  offered: pending.mode === 'pick-one' ? pending.items : null,
  modifiers: pending.modifiers,
  auto,
  pendingId: pending.id,
  room: pending.room,
  createdAt: now,
});

/**
 * The reward side of a room completion (`before` → `after`, one tracker step): creates the Monster offer and rolls the
 * key drop, logging the key as its own row. Called by the Dink path and the admin "room done" fix alike.
 */
export async function grantRoomRewards(tx: Tx, ctx: RewardContext, board: Board, teamId: string, before: TeamState, after: TeamState, now = new Date()): Promise<{ state: TeamState; pending: PendingReward | null; key: string | null }> {
  const id = randomUUID();
  const r = monsterRewardOn(board, before, after, ctx.rules, seededRng(ctx.event.seed, 'key', teamId, after.currentRoom, after.completed.length), id, now);
  if (r.key) {
    await insertRewardRows(tx, [{ eventId: ctx.event.id, teamId, userId: null, source: 'key', pool: null, rarity: 'common', items: [{ item: r.key, rarity: 'common' }], modifiers: [], auto: false, pendingId: null, room: after.currentRoom, createdAt: now }]);
  }
  return r;
}

/**
 * A team left its room with offers open: every entry resolves itself (`rewards.autoPool`, first option) and is logged
 * with `auto: true`. Runs inside the same transaction as the move / teleport / relocation (`withTeamStates`).
 */
export async function settleOnLeave(tx: Tx, ctx: RewardContext, teamId: string, before: TeamState, after: TeamState, now = new Date()): Promise<TeamState> {
  if (after.currentRoom === before.currentRoom || after.pendingRewards.length === 0) return after;
  const r = autoResolve(after, ctx.rules, (p) => seededRng(ctx.event.seed, 'reward', p.id, 'auto'));
  await insertRewardRows(
    tx,
    r.resolved.map((x) => rewardRow(ctx, teamId, null, x.pending, true, now, x.granted)),
  );
  return r.state;
}
