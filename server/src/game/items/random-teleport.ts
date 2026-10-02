import { randomTeleport } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** Random Teleport (item-04): a seeded pick among the valid rooms of the current labyrinth (`randomTeleportCandidates`). */
export const randomTeleportHandler: ItemHandler = {
  validate({ ctx, rng }, { get }) {
    const r = randomTeleport(ctx.board, get(ctx.team.id), ctx.rules, rng);
    return r.ok ? null : r.reason;
  },
  apply({ ctx, rng }, { get, set }) {
    const state = get(ctx.team.id);
    const r = randomTeleport(ctx.board, state, ctx.rules, rng); // the same seeded rng: validate took no draw that matters, the pick is this one
    if (!r.ok) throw new Error(r.reason);
    set(ctx.team.id, r.state);
    return { outcome: 'applied', detail: { from: state.currentRoom, to: r.state.currentRoom } };
  },
};
