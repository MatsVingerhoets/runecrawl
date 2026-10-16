import { randomUUID } from 'node:crypto';
import { offerAtAltar } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Offer (room-types-14): one item destroyed, its rarity's blessing applied to this team. */
export const altarOffer: RoomActionHandler = {
  validate: ({ ctx, args }, { get }) => {
    const r = offerAtAltar(ctx.board, get(ctx.team.id), args.item, ctx.rules, 'check');
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, args }, { get, set }) => {
    const r = offerAtAltar(ctx.board, get(ctx.team.id), args.item, ctx.rules, randomUUID());
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { detail: { gave: r.gave, effect: r.effect } };
  },
};
