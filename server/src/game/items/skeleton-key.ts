import { lockedDoorTo, openDoor } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** Skeleton Key (item-01): opens any adjacent locked door, whatever its metal (vault doors too, once they exist). Spent. */
export const skeletonKeyHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const door = lockedDoorTo(ctx.board, get(ctx.team.id), target.to!);
    return door.ok ? null : door.reason;
  },
  apply({ ctx, target }, { get, set }) {
    const state = get(ctx.team.id);
    const door = lockedDoorTo(ctx.board, state, target.to!);
    if (!door.ok) throw new Error(door.reason);
    set(ctx.team.id, openDoor(state, door.edge));
    return { outcome: 'applied', detail: { to: target.to, opened: true } };
  },
};
