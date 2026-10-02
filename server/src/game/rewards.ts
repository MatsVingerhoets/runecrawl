import { acceptReward, choosePool, PENDING_REASONS, seededRng, type ItemType, type PendingReward, type TeamView } from '@runecrawl/shared';
import type { Db } from '../db/index.js';
import { insertRewardRows, rewardRow } from './rewardLog.js';
import { seenRev, viewForTeam, withTeamStates, type GameContext } from './service.js';

export type RewardOutcome<T> = ({ ok: true; view: TeamView } & T) | { ok: false; reason: string };

/** Refusals that mean "a teammate answered first" (HTTP 409 rather than 400). */
export const ANSWERED: readonly string[] = [PENDING_REASONS.answered, PENDING_REASONS.taken];

const isPool = (p: unknown): p is 'buff' | 'sabotage' => p === 'buff' || p === 'sabotage';

/** `POST /api/game/rewards/:id/choose-pool`: rolls the offer under the team lock; the first answer wins (sys-16). */
export async function choosePoolForTeam(db: Db, ctx: GameContext, id: string, pool: unknown, rev?: number): Promise<RewardOutcome<{ pending: PendingReward }>> {
  if (!isPool(pool)) return { ok: false, reason: 'pick the Buff or the Sabotage pool' };
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], ({ get, set }) => {
    const res = choosePool(get(ctx.team.id), id, pool, ctx.rules, seededRng(ctx.event.seed, 'reward', id, 'roll'));
    if (!res.ok) return res;
    set(ctx.team.id, res.state);
    return { ok: true, value: res.pending };
  }, seenRev(ctx, rev));
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), pending: r.value };
}

/** `POST /api/game/rewards/:id/accept`: the items go into the inventory and one `reward_log` row is written, atomically. */
export async function acceptRewardForTeam(db: Db, ctx: GameContext, userId: string | null, id: string, pick: unknown, rev?: number): Promise<RewardOutcome<{ granted: ItemType[] }>> {
  const index = typeof pick === 'number' && Number.isInteger(pick) && pick >= 0 ? pick : undefined;
  const now = new Date();
  const r = await withTeamStates(db, ctx.board, [ctx.team.id], async ({ tx, get, set }) => {
    const res = acceptReward(get(ctx.team.id), id, index);
    if (!res.ok) return res;
    set(ctx.team.id, res.state);
    const taken = res.pending.mode === 'pick-one' ? { ...res.pending, items: res.pending.items.filter((i) => res.granted.includes(i.item)) } : res.pending;
    await insertRewardRows(tx, [rewardRow(ctx, ctx.team.id, userId, taken, false, now)]);
    return { ok: true, value: res.granted };
  }, seenRev(ctx, rev));
  if (!r.ok) return r;
  return { ok: true, view: await viewForTeam(db, ctx), granted: r.value };
}
