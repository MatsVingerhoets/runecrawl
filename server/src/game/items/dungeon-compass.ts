import { useDungeonCompass } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** dungeon-compass (item-09): see `useDungeonCompass` in shared/src/game/locate.ts — refused (item kept) when there is nothing to reveal. */
export const handler: ItemHandler = {
  validate({ ctx, now }, { get }) {
    const state = get(ctx.team.id);
    const r = useDungeonCompass(ctx.board, state, ctx.rules, now.toISOString());
    return r.ok ? null : r.reason;
  },
  apply({ ctx, now }, { get, set }) {
    const state = get(ctx.team.id);
    const r = useDungeonCompass(ctx.board, state, ctx.rules, now.toISOString());
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    const detail: Record<string, unknown> = { ...r };
    delete detail.ok;
    delete detail.state;
    return { outcome: 'applied', detail };
  },
};
