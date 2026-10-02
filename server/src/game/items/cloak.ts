import { cloakRoom } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** Cloak of Invisibility (item-02): the current room's task is sneaked past — bypassed, not completed, no reward. */
export const cloakHandler: ItemHandler = {
  validate({ ctx }, { get }) {
    const r = cloakRoom(ctx.board, get(ctx.team.id), ctx.rules);
    return r.ok ? null : r.reason;
  },
  apply({ ctx }, { get, set }) {
    const state = get(ctx.team.id);
    const r = cloakRoom(ctx.board, state, ctx.rules);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { outcome: 'applied', detail: { room: state.currentRoom } };
  },
};
