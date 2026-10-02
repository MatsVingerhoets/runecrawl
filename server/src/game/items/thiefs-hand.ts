import { addUnit, consumeUnit, stealableUnits } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Thief's Hand (item-07, spec §3 row 8): one unit, picked uniformly over the victim's stealable units (so an item they
 * hold three of is three times as likely), moves to the beneficiary. The pipeline resolved the protection chain first:
 * `victim` is the chosen team, or the user after a Mirror Charm (then the target steals from the user). No `validate`
 * on purpose — a team with nothing to steal must not be told apart from one that has, so the hand is spent either way
 * and the outcome is `no-effect`. The user learns only the stolen item (`detail.stole`); the view never carries the
 * other inventory.
 */
export const thiefsHandHandler: ItemHandler = {
  apply({ hostile, rng }, { get, set }) {
    const { victim, beneficiary } = hostile!;
    const units = stealableUnits(get(victim));
    if (units.length === 0) return { outcome: 'no-effect', detail: { nothingToSteal: true } };
    const stole = units[Math.floor(rng() * units.length)]!;
    set(victim, consumeUnit(get(victim), stole));
    set(beneficiary, addUnit(get(beneficiary), stole));
    return { outcome: 'applied', detail: { stole } };
  },
};
