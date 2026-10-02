import { useCartographersInk } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** cartographers-ink (item-10): see `useCartographersInk` in shared/src/game/scout.ts — refused (item kept) when there is nothing to reveal. */
export const handler: ItemHandler = {
  validate({ ctx, target, now }, { get }) {
    const state = get(ctx.team.id);
    const r = useCartographersInk(ctx.board, state, target.room ?? target.cell!, now.toISOString());
    return r.ok ? null : r.reason;
  },
  apply({ ctx, target, now }, { get, set }) {
    const state = get(ctx.team.id);
    const r = useCartographersInk(ctx.board, state, target.room ?? target.cell!, now.toISOString());
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    const detail: Record<string, unknown> = { ...r };
    delete detail.ok;
    delete detail.state;
    return { outcome: 'applied', detail };
  },
};
