import type { ItemHandler } from './types.js';

/**
 * Greedy Hands (reward-05): arming is the use; the trigger is the next offer (`buildOffer`, shared) — three items of one
 * rarity, pick one. A second pair may not be armed while one waits unless `rules.greedyHands.stack`.
 */
export const greedyHandsHandler: ItemHandler = {
  validate({ ctx }, { get }) {
    if (!ctx.rules.greedyHands.stack && get(ctx.team.id).armed.some((a) => a.item === 'greedy-hands')) return 'Greedy Hands are already armed';
    return null;
  },
};
