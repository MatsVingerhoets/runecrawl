/**
 * The seeded reward generator (reward-01, `docs/DUNGEON-SYSTEMS.md` §6): one pure function rolls every item reward —
 * Monster pools, chests, boss places, vault, CA, anvil, joker. Rarity first (`rewards.pools[pool].rarityWeights`),
 * then an item of that rarity from the pool (`itemWeights`, unlisted = 1); no item at the rolled rarity → walk
 * `rewards.rarityFallback`. Membership comes from the item registry (`ItemDef.pools`), never from here; no number in
 * this file is a balancing value. `rng` is injected (seeded per action on the server, §9).
 */
import { isGateRune, itemDef, itemsInPool, RETIRED_ITEMS, type ItemDef } from './items.js';
import { RARITIES, resolveRules, REWARD_POOLS, RulesError, type EventRules, type Rarity, type RewardPool } from './rules.js';
import type { ItemType } from './types.js';

type Rules = Pick<EventRules, 'rewards'>;

export interface RollOptions {
  /** Forces the rarity (boss placement, Scavenger Bag); the fallback still applies when it has no item. */
  rarity?: Rarity;
  minRarity?: Rarity;
  maxRarity?: Rarity;
  excludeIds?: readonly ItemType[];
  /** The weight of each of these items is multiplied by `factor` (room-types-08: the anvil prefers items the team lacks). */
  owned?: { ids: readonly ItemType[]; factor: number };
}

export type RollResult = { ok: true; item: ItemType; rarity: Rarity } | { ok: false; reason: string };
export type DistinctResult = { ok: true; items: ItemType[]; rarity: Rarity } | { ok: false; reason: string };

const rank = (r: Rarity) => RARITIES.indexOf(r);

/** The registry items a pool may roll (runes never: they are drops and chest contents only). */
export const poolItems = (pool: RewardPool): ItemDef[] => itemsInPool(pool);

/** The weight of one item inside its rarity (unlisted = 1). */
const itemWeight = (pool: RewardPool, rules: Rules, id: ItemType): number => rules.rewards.pools[pool].itemWeights[id] ?? 1;

function weightedPick<T>(items: readonly T[], weight: (t: T) => number, rng: () => number): T | null {
  const total = items.reduce((n, t) => n + weight(t), 0);
  if (total <= 0) return null;
  let roll = rng() * total;
  for (const t of items) {
    roll -= weight(t);
    if (roll < 0) return t;
  }
  return items[items.length - 1] ?? null;
}

/** The rarity roll, clipped to [min, max]; null when every weight in range is 0. */
export function rollRarity(pool: RewardPool, rules: Rules, rng: () => number, min: Rarity = 'common', max: Rarity = 'legendary'): Rarity | null {
  const inRange = RARITIES.filter((r) => rank(r) >= rank(min) && rank(r) <= rank(max));
  return weightedPick(inRange, (r) => rules.rewards.pools[pool].rarityWeights[r], rng);
}

/** The pool's rollable items of one rarity (weight > 0, not excluded). */
function candidates(pool: RewardPool, rules: Rules, rarity: Rarity, exclude: readonly ItemType[]): ItemDef[] {
  return poolItems(pool).filter((d) => d.rarity === rarity && !exclude.includes(d.id) && itemWeight(pool, rules, d.id) > 0);
}

/** The rarities to try, in order: the rolled one, then the fallback walk inside [min, max]. */
export function fallbackOrder(start: Rarity, rules: Rules, min: Rarity, max: Rarity): Rarity[] {
  const lower = RARITIES.filter((r) => rank(r) < rank(start) && rank(r) >= rank(min)).reverse(); // nearest first
  const higher = RARITIES.filter((r) => rank(r) > rank(start) && rank(r) <= rank(max));
  return [start, ...(rules.rewards.rarityFallback === 'lower-then-higher' ? [...lower, ...higher] : [...higher, ...lower])];
}

/** One reward from `pool`: rarity roll (or the forced one), item roll, fallback when the rarity is empty. Never throws. */
export function roll(pool: RewardPool, rules: Rules, rng: () => number, opts: RollOptions = {}): RollResult {
  const min = opts.minRarity ?? 'common';
  const max = opts.maxRarity ?? 'legendary';
  if (rank(min) > rank(max)) return { ok: false, reason: 'minRarity is above maxRarity' };
  const start = opts.rarity ?? rollRarity(pool, rules, rng, min, max);
  if (!start) return { ok: false, reason: `the ${pool} pool has no rarity weight in range` };
  const exclude = opts.excludeIds ?? [];
  for (const rarity of fallbackOrder(start, rules, min, max)) {
    const items = candidates(pool, rules, rarity, exclude);
    const owned = opts.owned;
    const pick = weightedPick(items, (d) => itemWeight(pool, rules, d.id) * (owned?.ids.includes(d.id) ? owned.factor : 1), rng);
    if (pick) return { ok: true, item: pick.id, rarity };
  }
  return { ok: false, reason: `nothing left to roll in the ${pool} pool` };
}

/**
 * `n` distinct items of ONE rarity (Greedy Hands): the rarity is rolled like `roll` (with the same fallback), then the
 * items are drawn without replacement. Fewer candidates than `n` → every candidate that exists.
 */
export function rollDistinct(n: number, pool: RewardPool, rules: Rules, rng: () => number, opts: RollOptions = {}): DistinctResult {
  const first = roll(pool, rules, rng, opts);
  if (!first.ok) return first;
  const items = [first.item];
  let left = candidates(pool, rules, first.rarity, [...(opts.excludeIds ?? []), first.item]);
  while (items.length < n && left.length) {
    const pick = weightedPick(left, (d) => itemWeight(pool, rules, d.id), rng)!;
    items.push(pick.id);
    left = left.filter((d) => d.id !== pick.id);
  }
  return { ok: true, items, rarity: first.rarity };
}

/**
 * Pool configuration against the registry (reward-01; runs next to `validateRules`, which cannot see the registry):
 * every weighted id is an item and not a rune; every pool can roll something at a rarity it gives weight to.
 */
export function validatePools(rules: Rules): string[] {
  const errors: string[] = [];
  for (const pool of REWARD_POOLS) {
    const cfg = rules.rewards.pools[pool];
    for (const id of Object.keys(cfg.itemWeights)) {
      const def = itemDef(id);
      if (!def) errors.push(`rewards.pools.${pool}.itemWeights.${id} is not an item`);
      else if (isGateRune(id)) errors.push(`rewards.pools.${pool}.itemWeights.${id}: runes are never in a pool`);
      else if (!def.pools.includes(pool)) errors.push(`rewards.pools.${pool}.itemWeights.${id} is not in that pool`);
    }
    const rollable = RARITIES.some((r) => cfg.rarityWeights[r] > 0 && candidates(pool, rules, r, []).length > 0);
    if (!rollable) errors.push(`rewards.pools.${pool} has no item it can roll`);
  }
  return errors;
}

/** Pool weights naming a retired item id (`RETIRED_ITEMS`, e.g. `lockpick-set` → `null-shard`) move to its new id; removed ones drop. */
export function renameRetiredWeights(override: unknown): unknown {
  const pools = (override as { rewards?: { pools?: Record<string, { itemWeights?: Record<string, number> }> } } | null)?.rewards?.pools;
  if (!pools || typeof pools !== 'object') return override;
  let changed = false;
  const next: Record<string, unknown> = {};
  for (const [pool, cfg] of Object.entries(pools)) {
    const weights = cfg?.itemWeights;
    if (!weights || typeof weights !== 'object' || !Object.keys(weights).some((id) => id in RETIRED_ITEMS)) { next[pool] = cfg; continue; }
    changed = true;
    const w: Record<string, number> = {};
    for (const [id, n] of Object.entries(weights)) { const to = id in RETIRED_ITEMS ? RETIRED_ITEMS[id] : id; if (to && !(to in w)) w[to] = n; }
    next[pool] = { ...cfg, itemWeights: w };
  }
  if (!changed) return override;
  const o = override as { rewards: Record<string, unknown> };
  return { ...o, rewards: { ...o.rewards, pools: next } };
}

/**
 * The effective rules of an event with the registry-aware pool check on top of `resolveRules` (which cannot import the
 * registry). Throws `RulesError` like `resolveRules`; use this wherever rules are resolved for play or saved.
 */
export function resolveEventRules(override: unknown): EventRules {
  const rules = resolveRules(renameRetiredWeights(override));
  const errors = validatePools(rules);
  if (errors.length) throw new RulesError(errors);
  return rules;
}
