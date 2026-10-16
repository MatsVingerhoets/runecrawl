import { chooseHallTrial } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Choose (ca-06): the team picks one of the Hall's three trials `{ slot }`; the other two close and the hour starts. */
export const hallChoose: RoomActionHandler = {
  validate: ({ ctx, args, now }, { get }) => {
    const r = chooseHallTrial(ctx.board, get(ctx.team.id), args.slot, ctx.rules, now);
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, args, now }, { get, set }) => {
    const r = chooseHallTrial(ctx.board, get(ctx.team.id), args.slot, ctx.rules, now);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    const run = r.state.ca.halls[r.state.currentRoom]!;
    return { detail: { ca: ctx.board.rooms[r.state.currentRoom]!.hall!.challenges[run.choice], until: run.until } };
  },
};
