import { sealReason, sealUnit } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Sealed Pouch (item-08, spec §3 row 26, §5 `pouched`): seals one loose unit of one of the team's own items against
 * theft. The unit stays in the inventory (`pouched[item] ≤ inventory[item]`); it still protects, triggers and can be
 * used — using it un-seals it last (`consumeUnit` spends loose units first). Taking it out is `takeOut()` in
 * `useItem.ts`: the unit is loose again and the pouch is gone.
 */
export const sealedPouchHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    return sealReason(get(ctx.team.id), target.item!);
  },
  apply({ ctx, target }, { get, set }) {
    set(ctx.team.id, sealUnit(get(ctx.team.id), target.item!));
    return { outcome: 'applied', detail: { sealed: target.item } };
  },
};
