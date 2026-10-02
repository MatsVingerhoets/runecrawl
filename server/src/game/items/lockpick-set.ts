import { lockedDoorTo, openDoor } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Lockpick Set (item-01): tries an adjacent locked door — any metal. The seeded server RNG rolls
 * `rules.lockpick.successChance`; the set is spent either way (`applied` opened it, `no-effect` it snapped).
 */
export const lockpickSetHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const door = lockedDoorTo(ctx.board, get(ctx.team.id), target.to!);
    return door.ok ? null : door.reason;
  },
  apply({ ctx, target, rng }, { get, set }) {
    const state = get(ctx.team.id);
    const door = lockedDoorTo(ctx.board, state, target.to!);
    if (!door.ok) throw new Error(door.reason); // validated in the same transaction
    const picked = rng() < ctx.rules.lockpick.successChance;
    if (picked) set(ctx.team.id, openDoor(state, door.edge));
    return { outcome: picked ? 'applied' : 'no-effect', detail: { to: target.to, picked } };
  },
};
