import { lockedDoorTo, openDoor } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** `key:<metal>` (item-01): opens the adjacent locked gate that takes this metal, for this team only. */
export const keyHandler: ItemHandler = {
  validateFirst: true, // reads only the team's own doors
  missing: (item) => `needs ${item}`,
  validate({ ctx, item, target }, { get }) {
    const door = lockedDoorTo(ctx.board, get(ctx.team.id), target.to!);
    if (!door.ok) return door.reason;
    if (door.key !== item) return `that door takes ${door.key}`;
    return null;
  },
  apply({ ctx, target }, { get, set }) {
    const state = get(ctx.team.id);
    const door = lockedDoorTo(ctx.board, state, target.to!);
    if (!door.ok) throw new Error(door.reason); // validated in the same transaction
    set(ctx.team.id, openDoor(state, door.edge));
    return { outcome: 'applied', detail: { to: target.to, opened: true } };
  },
};

