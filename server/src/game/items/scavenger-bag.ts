import type { ItemHandler } from './types.js';

/**
 * Scavenger Bag (reward-06): arming is all the use does — the pipeline moves it to `TeamState.armed`; the trigger lives
 * in the reward hook (`scavengerOn`, shared) when the next Monster Room completes. Several bags may be armed; one fires
 * per completion.
 */
export const scavengerBagHandler: ItemHandler = {};
