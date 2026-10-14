import { describe, expect, it } from 'vitest';
import { itemsInPool } from './items.js';
import { fallbackOrder, resolveEventRules, roll, rollDistinct, validatePools } from './rewards.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES, mergeRules, RARITIES, type EventRules, type Rarity } from './rules.js';

const rules = DEFAULT_RULES;
const over = (o: unknown): EventRules => mergeRules(DEFAULT_RULES, o);
const many = (n: number, f: (rng: () => number) => string) => {
  const counts: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const k = f(seededRng('reward-01', i));
    counts[k] = (counts[k] ?? 0) + 1;
  }
  return counts;
};

describe('reward generator (reward-01)', () => {
  it('is deterministic for one seed and lands within ±1.5 pp of the configured rarity weights over 20 000 rolls', () => {
    const a = roll('buff', rules, seededRng('x', 1));
    expect(roll('buff', rules, seededRng('x', 1))).toEqual(a);
    const n = 20_000;
    const counts = many(n, (rng) => (roll('buff', rules, rng) as { rarity: Rarity }).rarity);
    for (const r of RARITIES) expect(Math.abs((counts[r] ?? 0) / n - rules.rewards.pools.buff.rarityWeights[r] / 100)).toBeLessThan(0.015);
  });

  it('respects itemWeights: with 0.5 on the Swap Stone it comes up about half as often as another legendary of the pool', () => {
    // the sabotage pool's only legendary is the Swap Stone, so its dev-default 0.5 has nothing to weigh against there (noted for the owner);
    // the general pool has several legendaries
    const legendaries = itemsInPool('general').filter((d) => d.rarity === 'legendary').map((d) => d.id);
    expect(legendaries).toContain('swap-stone');
    expect(legendaries.length).toBeGreaterThan(1);
    const halved = over({ rewards: { pools: { general: { itemWeights: { 'swap-stone': 0.5 } } } } });
    const counts = many(20_000, (rng) => (roll('general', halved, rng, { rarity: 'legendary' }) as { item: string }).item);
    const other = legendaries.find((id) => id !== 'swap-stone')!;
    const ratio = counts['swap-stone']! / counts[other]!;
    expect(ratio).toBeGreaterThan(0.4);
    expect(ratio).toBeLessThan(0.62);
  });

  it('honours min / max / forced rarity and excludeIds, and reports the actual rarity after a fallback', () => {
    const r = roll('sabotage', rules, seededRng('s', 1), { minRarity: 'legendary' });
    expect(r.ok && r.rarity).toBe('legendary');
    expect(r.ok && itemsInPool('sabotage').find((d) => d.id === r.item)!.rarity).toBe('legendary');
    for (let i = 0; i < 200; i++) expect((roll('buff', rules, seededRng('m', i), { maxRarity: 'uncommon' }) as { rarity: Rarity }).rarity).not.toMatch(/rare|legendary/);
    // every buff rare excluded → a rolled rare falls back to uncommon (next lower) and says so
    const rares = itemsInPool('buff').filter((d) => d.rarity === 'rare').map((d) => d.id);
    const fell = roll('buff', rules, seededRng('f', 1), { rarity: 'rare', excludeIds: rares });
    expect(fell).toMatchObject({ ok: true, rarity: 'uncommon' });
    // higher-then-lower walks up first
    const up = roll('buff', over({ rewards: { rarityFallback: 'higher-then-lower' } }), seededRng('f', 1), { rarity: 'rare', excludeIds: rares });
    expect(up).toMatchObject({ ok: true, rarity: 'legendary' });
    expect(fallbackOrder('rare', rules, 'common', 'legendary')).toEqual(['rare', 'uncommon', 'common', 'legendary']);
    expect(fallbackOrder('rare', rules, 'rare', 'legendary')).toEqual(['rare', 'legendary']);
    // everything excluded → a reason, never a throw
    const all = itemsInPool('buff').map((d) => d.id);
    expect(roll('buff', rules, seededRng('e', 1), { excludeIds: all })).toEqual({ ok: false, reason: 'nothing left to roll in the buff pool' });
    expect(roll('buff', rules, seededRng('e', 1), { minRarity: 'rare', maxRarity: 'common' })).toEqual({ ok: false, reason: 'minRarity is above maxRarity' });
  });

  it('a weight of 0 for every buff legendary means 20 000 rolls never give one', () => {
    const legendaries = Object.fromEntries(itemsInPool('buff').filter((d) => d.rarity === 'legendary').map((d) => [d.id, 0]));
    const zeroed = over({ rewards: { pools: { buff: { itemWeights: legendaries } } } });
    const counts = many(20_000, (rng) => (roll('buff', zeroed, rng) as { rarity: Rarity }).rarity);
    expect(counts.legendary).toBeUndefined();
  });

  it('rollDistinct gives n distinct ids of one rarity, or every candidate when fewer exist', () => {
    const three = rollDistinct(3, 'buff', rules, seededRng('d', 1), { rarity: 'common' });
    expect(three.ok).toBe(true);
    if (!three.ok) return;
    expect(new Set(three.items).size).toBe(3);
    expect(three.items.every((id) => itemsInPool('buff').find((d) => d.id === id)!.rarity === three.rarity)).toBe(true);
    const legendaries = itemsInPool('sabotage').filter((d) => d.rarity === 'legendary').length;
    const few = rollDistinct(5, 'sabotage', rules, seededRng('d', 2), { rarity: 'legendary' });
    expect(few.ok && few.items.length).toBe(legendaries);
  });

  it('validatePools rejects unknown items, runes, items outside the pool and pools that cannot roll', () => {
    expect(validatePools(rules)).toEqual([]);
    expect(validatePools(over({ rewards: { pools: { buff: { itemWeights: { banana: 1, 'rune:shortcut': 1, 'swap-stone': 2 } } } } }))).toEqual([
      'rewards.pools.buff.itemWeights.banana is not an item',
      'rewards.pools.buff.itemWeights.rune:shortcut: runes are never in a pool',
      'rewards.pools.buff.itemWeights.swap-stone is not in that pool',
    ]);
    const dead = over({ rewards: { pools: { sabotage: { rarityWeights: { common: 1, uncommon: 0, rare: 0, legendary: 0 } } } } });
    expect(validatePools(dead)).toEqual(['rewards.pools.sabotage has no item it can roll']); // sabotage has no commons
    expect(() => resolveEventRules({ rewards: { pools: { buff: { itemWeights: { banana: 1 } } } } })).toThrow(/banana is not an item/);
    expect(resolveEventRules({})).toEqual(DEFAULT_RULES);
    // barrier-03: a stored weight for the Lockpick Set moves to the Null Shard
    expect(resolveEventRules({ rewards: { pools: { buff: { itemWeights: { 'lockpick-set': 3 } } } } }).rewards.pools.buff.itemWeights).toEqual({ 'null-shard': 3 });
  });
});
