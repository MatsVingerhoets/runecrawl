import { randomUUID } from 'node:crypto';
import { forgeAtAnvil } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/**
 * Forge (room-types-08): two items of one rarity in, one random item of the next rarity offered like a reward (owner
 * 2026-10-16); taking it writes the `reward_log` row (source `anvil`), like every other offer.
 */
export const anvilForge: RoomActionHandler = {
  validate: ({ ctx, args, now }, { get }) => {
    const r = forgeAtAnvil(ctx.board, get(ctx.team.id), args.items, ctx.rules, () => 0, { id: 'check', now });
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, args, rng, now }, { get, set }) => {
    const r = forgeAtAnvil(ctx.board, get(ctx.team.id), args.items, ctx.rules, rng, { id: randomUUID(), now });
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { detail: { gave: r.gave, item: r.item, rarity: r.rarity, pending: r.pending.id } };
  },
};
