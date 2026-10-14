import { lockedDoorTo, openDoor } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/** A gate rune (`rune:shortcut`, `rune:vault`; barrier-03): opens the adjacent barrier of its kind, for this team only. */
export const runeHandler: ItemHandler = {
  validateFirst: true, // reads only the team's own doors
  missing: (item) => `needs ${item}`,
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
    set(ctx.team.id, openDoor(state, door.edge));
    return { outcome: 'applied', detail: { to: target.to, opened: true } };
  },
};
