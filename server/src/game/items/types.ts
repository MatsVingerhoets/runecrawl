import type { ItemDef, ItemType } from '@runecrawl/shared';
import type { GameContext, TeamStatesTx } from '../service.js';

/** The target of a use, as sent by the client; which field is required follows `ItemDef.target` (checked by the pipeline). */
export interface ItemTargetInput {
  /** `room`, `known-chest`: a room id. */
  room?: string;
  /** `room` items that may aim into the mist (Clairvoyance, Ink): a grid position instead of an id; the handler resolves it. */
  cell?: { labyrinth: string; x: number; y: number };
  /** `adjacent-gate`: the room behind the gate. */
  to?: string;
  /** `team`, `team+task`: another team of the event. */
  team?: string;
  /** `direction`. */
  direction?: 'N' | 'E' | 'S' | 'W';
  /** `own-item`: an item id in the team's inventory. */
  item?: string;
  /** `pending-reward`: a `pendingRewards` id. */
  reward?: string;
  /** `team+task`: one of the offered contract tasks. */
  task?: string;
}

/** Outcome of an applied use (spec §4); written to `item_events`. */
export type ItemOutcome = 'applied' | 'armed' | 'blocked:shield' | 'blocked:portal-anchor' | 'reflected' | 'no-effect';

export interface ItemUse {
  ctx: GameContext;
  userId: string | null;
  item: ItemType;
  def: ItemDef;
  target: ItemTargetInput;
  /**
   * Hostile items only (sys-05): where the effect lands after the protection chain — `victim` is the target, or the
   * user after a Mirror Charm reflected it; `beneficiary` is the other team (who gets a stolen item). `apply` is not
   * called when a protection blocked the effect.
   */
  hostile?: { victim: string; beneficiary: string };
  /** Seeded from the event seed + this use's id (spec §9): the only randomness a handler may use. */
  rng: () => number;
  now: Date;
}

export interface ItemResult {
  outcome: ItemOutcome;
  /** What happened, for the log and the feed (e.g. the stolen item). */
  detail?: Record<string, unknown>;
}

/**
 * One item's rules (`server/src/game/items/<id>.ts`). The pipeline does everything common: ownership, target shape,
 * locking, consuming, arming, logging, nudging. `states` holds the user's team and the target team, both locked.
 */
export interface ItemHandler {
  /** Precondition after the item is known to be owned; a reason rejects the use and keeps the item. */
  validate?(use: ItemUse, states: TeamStatesTx): string | null | Promise<string | null>;
  /**
   * Run `validate` BEFORE the ownership check. Only for handlers whose checks read nothing but the user's own team
   * (a gate's state), so the reason can say more than "you don't have it" without leaking anything.
   */
  validateFirst?: boolean;
  /** The reason when the team holds none (default "you do not have this item"). */
  missing?(item: ItemType): string;
  /** The effect, after one unit was consumed. Not used for `arm` items: the pipeline arms them. Hostile handlers act on `use.hostile.victim`, never on `target.team` directly. */
  apply?(use: ItemUse, states: TeamStatesTx): ItemResult | Promise<ItemResult>;
}
