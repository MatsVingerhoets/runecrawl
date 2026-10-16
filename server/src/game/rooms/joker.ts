import { randomUUID } from 'node:crypto';
import { swapAtJoker } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/**
 * Swap (room-types-09): one item in, one different random item of the same rarity offered like a reward (owner
 * 2026-10-16); taking it writes the `reward_log` row (source `joker`), like every other offer.
 */
export const jokerSwap: RoomActionHandler = {
  validate: ({ ctx, args, now }, { get }) => {
    const r = swapAtJoker(ctx.board, get(ctx.team.id), args.item, ctx.rules, () => 0, { id: 'check', now });
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, args, rng, now }, { get, set }) => {
    const r = swapAtJoker(ctx.board, get(ctx.team.id), args.item, ctx.rules, rng, { id: randomUUID(), now });
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { detail: { gave: r.gave, item: r.item, rarity: r.rarity, pending: r.pending.id } };
  },
};
