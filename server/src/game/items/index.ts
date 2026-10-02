import { isKey, type ItemType } from '@runecrawl/shared';
import { cloakHandler } from './cloak.js';
import { keyHandler } from './key.js';
import type { ItemHandler } from './types.js';

export type { ItemHandler, ItemOutcome, ItemResult, ItemTargetInput, ItemUse } from './types.js';

/** Handlers by registry id (`key:<metal>` share one under 'key'). An item without a handler is "not usable yet". */
export type ItemHandlers = Readonly<Record<string, ItemHandler>>;

export const ITEM_HANDLERS: ItemHandlers = {
  key: keyHandler,
  cloak: cloakHandler,
};

export const handlerFor = (handlers: ItemHandlers, item: ItemType): ItemHandler | undefined => handlers[isKey(item) ? 'key' : item];
