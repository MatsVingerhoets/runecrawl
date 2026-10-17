import type { ItemHandler } from './types.js';

/**
 * Mimic Lure (room-types-06): arming is the use; the trigger is the team's next normal chest (`openChestFor`, shared),
 * which becomes this team's own mimic — other teams still see a normal chest. One lure armed at a time.
 */
export const mimicLureHandler: ItemHandler = {
  validate({ ctx }, { get }) {
    if (get(ctx.team.id).armed.some((a) => a.item === 'mimic-lure')) return 'A Mimic Lure is already armed';
    return null;
  },
};
