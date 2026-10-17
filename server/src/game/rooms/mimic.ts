import { randomUUID } from 'node:crypto';
import { fightMimic, stealFromMimic } from '@runecrawl/shared';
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

/** Steal (room-types-05): at a mimic the team's Mimic Detector found, take its item(s) without the fight; they pop up. */
export const mimicSteal: RoomActionHandler = {
  validate: ({ ctx, rng, now }, { get }) => {
    const r = stealFromMimic(ctx.board, get(ctx.team.id), ctx.rules, rng, { id: 'check', now });
    return r.ok ? null : r.reason;
  },
  apply: ({ ctx, rng, now }, { get, set }) => {
    const r = stealFromMimic(ctx.board, get(ctx.team.id), ctx.rules, rng, { id: randomUUID(), now });
    if (!r.ok) throw new Error(r.reason); // validated in the same transaction
    set(ctx.team.id, r.state);
    return {};
  },
};
