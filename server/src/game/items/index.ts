import { isGateRune, type ItemType } from '@runecrawl/shared';
import { handler as ancientCompassHandler } from './ancient-compass.js';
import { handler as bossLocatorHandler } from './boss-locator.js';
import { handler as cartographersInkHandler } from './cartographers-ink.js';
import { handler as clairvoyanceHandler } from './clairvoyance.js';
import { cloakHandler } from './cloak.js';
import { bloodContractHandler } from './blood-contract.js';
import { curseOfBurdenHandler } from './curse-of-burden.js';
import { handler as dungeonCompassHandler } from './dungeon-compass.js';
import { handler as oracleEyeHandler } from './oracle-eye.js';
import { footprintsHandler } from './footprints.js';
import { greedyHandsHandler } from './greedy-hands.js';
import { mimicDetectorHandler } from './mimic-detector.js';
import { mimicLureHandler } from './mimic-lure.js';
import { baitChestHandler } from './bait-chest.js';
import { trackingRuneHandler } from './tracking-rune.js';
import { treasureMapHandler } from './treasure-map.js';
import { boneRuneHandler } from './bone-rune.js';
import { runeHandler } from './rune.js';
import { nullShardHandler } from './null-shard.js';
import { randomTeleportHandler } from './random-teleport.js';
import { recallStoneHandler } from './recall-stone.js';
import { scavengerBagHandler } from './scavenger-bag.js';
import { sealedPouchHandler } from './sealed-pouch.js';
import { smokeBombHandler } from './smoke-bomb.js';
import { swapStoneHandler } from './swap-stone.js';
import { thiefsHandHandler } from './thiefs-hand.js';
import type { ItemHandler } from './types.js';

export type { ItemHandler, ItemOutcome, ItemResult, ItemTargetInput, ItemUse } from './types.js';

/** Handlers by registry id (the gate runes share one under 'rune'). An item without a handler is "not usable yet". */
export type ItemHandlers = Readonly<Record<string, ItemHandler>>;

export const ITEM_HANDLERS: ItemHandlers = {
  rune: runeHandler,
  'rune:bone': boneRuneHandler,
  cloak: cloakHandler,
  'smoke-bomb': smokeBombHandler,
  'recall-stone': recallStoneHandler,
  'random-teleport': randomTeleportHandler,
  'boss-locator': bossLocatorHandler,
  'mimic-detector': mimicDetectorHandler,
  'mimic-lure': mimicLureHandler,
  'bait-chest': baitChestHandler,
  'dungeon-compass': dungeonCompassHandler,
  'ancient-compass': ancientCompassHandler,
  'tracking-rune': trackingRuneHandler,
  'treasure-map': treasureMapHandler,
  footprints: footprintsHandler,
  clairvoyance: clairvoyanceHandler,
  'cartographers-ink': cartographersInkHandler,
  'oracle-eye': oracleEyeHandler,
  'thiefs-hand': thiefsHandHandler,
  'sealed-pouch': sealedPouchHandler,
  'swap-stone': swapStoneHandler,
  'curse-of-burden': curseOfBurdenHandler,
  'blood-contract': bloodContractHandler,
  'null-shard': nullShardHandler,
  'scavenger-bag': scavengerBagHandler,
  'greedy-hands': greedyHandsHandler,
};

export const handlerFor = (handlers: ItemHandlers, item: ItemType): ItemHandler | undefined => handlers[isGateRune(item) ? 'rune' : item];
