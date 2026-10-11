import { startCrypt } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Start (crypt-04, §7a): the team commits to the crypt's task; no way out until it is done. */
export const cryptStart: RoomActionHandler = {
  validate: ({ ctx }, { get }) => {
    const r = startCrypt(ctx.board, get(ctx.team.id), ctx.rules);
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx }, { get, set }) => {
    const r = startCrypt(ctx.board, get(ctx.team.id), ctx.rules);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return { detail: { started: ctx.board.rooms[r.state.currentRoom]!.labyrinth } };
  },
};
