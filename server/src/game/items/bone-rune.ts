import { lockedDoorTo, openDoor } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * The Bone Rune (crypt-04, §7a; the Bone Key until barrier-03): opens the adjacent crypt barrier of this labyrinth, for this
 * team only, and is spent.
 * Opening marks the crypt as opened (`crypts`): no more Bone Rune Shards drop for the team in that labyrinth.
 */
export const boneRuneHandler: ItemHandler = {
  validateFirst: true, // reads only the team's own doors
  missing: () => 'needs the Bone Rune',
  validate({ ctx, item, target }, { get }) {
    const door = lockedDoorTo(ctx.board, get(ctx.team.id), target.to!);
    if (!door.ok) return door.reason;
    if (door.key !== item) return `that barrier takes ${door.key}`;
    return null;
  },
  apply({ ctx, target }, { get, set }) {
    const state = get(ctx.team.id);
    const door = lockedDoorTo(ctx.board, state, target.to!);
    if (!door.ok) throw new Error(door.reason); // validated in the same transaction
    const labyrinth = ctx.board.rooms[target.to!]!.labyrinth;
    const opened = openDoor(state, door.edge);
    set(ctx.team.id, opened.crypts.includes(labyrinth) ? opened : { ...opened, crypts: [...opened.crypts, labyrinth] });
    return { outcome: 'applied', detail: { to: target.to, opened: true } };
  },
};
