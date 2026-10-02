import { swapReason, swapTeams } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Swap Stone (item-05): the user's team and the chosen rival trade rooms. Eligibility (`swapReason`) is checked under
 * both row locks, so a team that moved since the picker opened gets a fresh check; a refusal keeps the stone. The
 * pipeline ran the hostile chain first (`relocation`: Portal Anchor, then Shield; the Mirror never reflects a swap), so
 * `hostile.victim` is always the target here.
 */
export const swapStoneHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    return swapReason(ctx.board, get(ctx.team.id), get(target.team!));
  },
  apply({ ctx, hostile }, { get, set }) {
    const me = ctx.team.id;
    const other = hostile!.victim;
    const user = get(me);
    const r = swapTeams(ctx.board, user, get(other));
    if (!r.ok) throw new Error(r.reason); // validated under the same locks
    set(me, r.user);
    set(other, r.other);
    return { outcome: 'applied', detail: { swapped: true, from: user.currentRoom, to: r.user.currentRoom } };
  },
};
