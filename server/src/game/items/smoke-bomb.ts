import { escapeTo } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** Smoke Bomb (item-03): retreat to the previous room, abandoning the task or fight; nothing is granted. */
export const smokeBombHandler: ItemHandler = {
  validate({ ctx }, { get }) {
    const r = escapeTo(ctx.board, get(ctx.team.id));
    return r.ok ? null : r.reason;
  },
  apply({ ctx }, { get, set }) {
    const state = get(ctx.team.id);
    const r = escapeTo(ctx.board, state);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { outcome: 'applied', detail: { from: state.currentRoom, to: r.state.currentRoom } };
  },
};
