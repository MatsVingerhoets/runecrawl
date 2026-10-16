import { forgeAtAnvil } from '@runecrawl/shared';
import { insertRewardRows } from '../rewardLog.js';
import type { RoomActionHandler } from './types.js';

/** Forge (room-types-08): two items of one rarity in, one random item of the next rarity out, logged as source `anvil`. */
export const anvilForge: RoomActionHandler = {
  validate: ({ ctx, args }, { get }) => {
    const r = forgeAtAnvil(ctx.board, get(ctx.team.id), args.items, ctx.rules, () => 0);
    return r.ok ? null : r.reason;
  },
  apply: async ({ ctx, args, rng, userId, room, now }, { tx, get, set }) => {
    const r = forgeAtAnvil(ctx.board, get(ctx.team.id), args.items, ctx.rules, rng);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    await insertRewardRows(tx, [{ eventId: ctx.event.id, teamId: ctx.team.id, userId, source: 'anvil', pool: 'general', rarity: r.rarity, items: [{ item: r.item, rarity: r.rarity }], offered: r.gave.map((item) => ({ item, rarity: r.rarity })), modifiers: [], auto: false, pendingId: null, room: room.id, createdAt: now }]);
    return { detail: { gave: r.gave, item: r.item, rarity: r.rarity } };
  },
};
