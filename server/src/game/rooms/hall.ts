import { chooseHallTrial } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Choose (ca-06): the team picks a difficulty `{ slot }`; a CA of that tier is drawn, the others close and the hour starts. */
export const hallChoose: RoomActionHandler = {
  validate: ({ ctx, args, now }, { get }) => {
    const r = chooseHallTrial(ctx.board, get(ctx.team.id), args.slot, ctx.rules, now, () => 0);
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, args, now, rng }, { get, set }) => {
    const r = chooseHallTrial(ctx.board, get(ctx.team.id), args.slot, ctx.rules, now, rng);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    const run = r.state.ca.halls[r.state.currentRoom]!;
    return { detail: { ca: run.caId, until: run.until } };
  },
};
