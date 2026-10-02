import { recallTo } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** Recall Stone (item-04): back to the entrance of the current labyrinth; a self-move, no Portal Anchor involved. */
export const recallStoneHandler: ItemHandler = {
  validate({ ctx }, { get }) {
    const r = recallTo(ctx.board, get(ctx.team.id));
    return r.ok ? null : r.reason;
  },
  apply({ ctx }, { get, set }) {
    const state = get(ctx.team.id);
    const r = recallTo(ctx.board, state);
    if (!r.ok) throw new Error(r.reason);
    set(ctx.team.id, r.state);
    return { outcome: 'applied', detail: { from: state.currentRoom, to: r.state.currentRoom } };
  },
};
