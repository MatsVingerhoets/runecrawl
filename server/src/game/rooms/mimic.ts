import { fightMimic } from '@runecrawl/shared';
import type { RoomActionHandler } from './types.js';

/** Fight (room-types-04): the team takes on the mimic it found; its task goes on the task card, a win pops up the items. */
export const mimicFight: RoomActionHandler = {
  validate: ({ ctx }, { get }) => {
    const r = fightMimic(ctx.board, get(ctx.team.id), ctx.rules);
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx }, { get, set }) => {
    const r = fightMimic(ctx.board, get(ctx.team.id), ctx.rules);
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return {};
  },
};
