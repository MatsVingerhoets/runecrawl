import { baitPlaceReason, placeBait } from '@runecrawl/shared';
import { allTeamStates } from '../service.js';
import type { ItemHandler } from './types.js';

/**
 * Bait Chest (room-types-07): leave a fake mimic in a Monster Room your team completed; it catches every rival team
 * that walks in (`springBait`, on arrival). One trap per room, across all teams.
 */
export const baitChestHandler: ItemHandler = {
  async validate({ ctx, target }, { get, tx }) {
    const trapped = new Set((await allTeamStates(tx, ctx.event.id, ctx.board)).flatMap(({ state }) => state.traps));
    return baitPlaceReason(ctx.board, get(ctx.team.id), target.room ?? '', trapped);
  },
  apply({ ctx, target }, { get, set }) {
    set(ctx.team.id, placeBait(get(ctx.team.id), target.room!));
    return { outcome: 'applied', detail: { room: target.room, bait: true } };
  },
};
