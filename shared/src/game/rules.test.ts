import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, mergeRules, type EventRules, publicRules, resolveRules, RulesError, validateRules } from './rules.js';

describe('DEFAULT_RULES', () => {
  it('validate', () => {
    expect(validateRules(DEFAULT_RULES)).toEqual([]);
  });

  it('carry the owner answers of 2026-10-01', () => {
    expect(DEFAULT_RULES.visibility.rivals).toBe('in-sight');
    expect(DEFAULT_RULES.hostile.order.indexOf('mirror-charm')).toBeLessThan(DEFAULT_RULES.hostile.order.indexOf('shield'));
    expect(DEFAULT_RULES.altar.offerings.common.effect).toBe('reveal-neighbour-tasks');
  });
});

describe('mergeRules', () => {
  it('merges objects key by key and keeps every other default', () => {
    const r = mergeRules(DEFAULT_RULES, { nullShard: { successChance: 0.8 } });
    expect(r.nullShard.successChance).toBe(0.8);
    expect(r.oracleEye).toEqual(DEFAULT_RULES.oracleEye);
    expect(r.rewards).toEqual(DEFAULT_RULES.rewards);
  });

  it('replaces arrays instead of concatenating them', () => {
    expect(mergeRules(DEFAULT_RULES, { hostile: { order: ['shield'] } }).hostile.order).toEqual(['shield']);
  });

  it('never mutates the defaults', () => {
    const before = structuredClone(DEFAULT_RULES);
    const r = mergeRules(DEFAULT_RULES, { rewards: { pools: { buff: { itemWeights: { shield: 2 } } } } });
    r.hostile.order.push('shield');
    expect(DEFAULT_RULES).toEqual(before);
  });
});

describe('validateRules', () => {
  const errorsOf = (override: unknown) => validateRules(mergeRules(DEFAULT_RULES, override));

  it('rejects out-of-range values with their path', () => {
    expect(errorsOf({ nullShard: { successChance: 1.5 } })).toEqual(['nullShard.successChance must be a number 0..1']);
    expect(errorsOf({ oracleEye: { rooms: 2.5 } })).toEqual(['oracleEye.rooms must be an integer']);
    expect(errorsOf({ rooms: { chests: [7, 5] } })).toEqual(['rooms.chests must be [min, max] with whole numbers 0 ≤ min ≤ max']);
    expect(errorsOf({ rewards: { pools: { buff: { rarityWeights: { rare: -1 } } } } })).toEqual(['rewards.pools.buff.rarityWeights.rare must be ≥ 0']);
  });

  it('rejects unknown keys, wrong enums and wrong types', () => {
    expect(errorsOf({ nullShard: { odds: 0.5 } })).toEqual(['nullShard.odds is not a known rule']);
    expect(errorsOf({ nope: 1 })).toEqual(['nope is not a known rule']);
    expect(errorsOf({ visibility: { rivals: 'never' } })).toEqual(['visibility.rivals must be one of always, in-sight']);
    expect(errorsOf({ hostile: { order: ['shield', 'shield'] } })).toEqual(['hostile.order must not repeat a value']);
    expect(errorsOf({ cloak: { allowBoss: 'yes' } })).toEqual(['cloak.allowBoss must be true or false']);
  });

  it('accepts any item id in item weights (an open record)', () => {
    expect(errorsOf({ rewards: { pools: { general: { itemWeights: { 'mirror-charm': 0.25 } } } } })).toEqual([]);
  });

  it('checks rules that span several keys', () => {
    expect(errorsOf({ rewards: { pools: { sabotage: { rarityWeights: { rare: 0, legendary: 0 } } } } })).toEqual(['rewards.pools.sabotage.rarityWeights must not all be 0']);
    expect(validateRules({ ca: { tierRewards: { hard: { items: 0, rarity: 'mythic' } } } }, { partial: true })).toEqual(['ca.tierRewards.hard.items must be ≥ 1', 'ca.tierRewards.hard.rarity must be one of common, uncommon, rare, legendary']);
  });

  it('reports missing keys on full rules but not on a partial override', () => {
    const rest: Partial<EventRules> = structuredClone(DEFAULT_RULES);
    delete rest.nullShard;
    expect(validateRules(rest)).toEqual(['nullShard is missing']);
    expect(validateRules({ nullShard: { successChance: 0.6 } }, { partial: true })).toEqual([]);
  });
});

describe('resolveRules', () => {
  it('gives exactly the defaults without an override', () => {
    expect(resolveRules({})).toEqual(DEFAULT_RULES);
    expect(resolveRules(null)).toEqual(DEFAULT_RULES);
  });

  it('reads an override stored before barrier-03: `lockpick` is the Null Shard rule now', () => {
    expect(resolveRules({ lockpick: { successChance: 0.7 } }).nullShard.successChance).toBe(0.7);
    expect(resolveRules({ lockpick: { successChance: 0.7 }, nullShard: { successChance: 0.2 } }).nullShard.successChance).toBe(0.2); // the new name wins
  });

  it('reads an override stored before the Hall count: `ca.hall.chance` is dropped, `ca.hall.perBoard` [2, 3] applies (owner 2026-10-15)', () => {
    expect(resolveRules({ ca: { hall: { chance: 0.5, scope: 'in-room' } } }).ca.hall).toEqual({ perBoard: [2, 3], scope: 'in-room' });
    expect(validateRules({ ca: { hall: { perBoard: [3, 2] } } }, { partial: true })).toEqual(['ca.hall.perBoard must be [min, max] with whole numbers 0 ≤ min ≤ max']);
  });

  it('reads an override stored with the retired challenging tier and the old reward shape (owner 2026-10-15)', () => {
    expect(resolveRules({ ca: { tierRewards: { challenging: { rolls: 3 }, hard: { rolls: 2, badge: true }, extreme: { items: 2 } } } }).ca.tierRewards).toEqual({ ...DEFAULT_RULES.ca.tierRewards, extreme: { items: 2, rarity: 'rare' } });
    expect(Object.keys(DEFAULT_RULES.ca.tierRewards)).toEqual(['hard', 'extreme', 'prestige']);
  });

  it('throws a RulesError listing every problem', () => {
    try {
      resolveRules({ nullShard: { successChance: 2 }, nope: true });
      expect.unreachable();
    } catch (err) {
      expect(err).toBeInstanceOf(RulesError);
      expect((err as RulesError).errors).toEqual(['nullShard.successChance must be a number 0..1', 'nope is not a known rule']);
    }
  });
});

describe('publicRules', () => {
  it('only carries what the client renders', () => {
    const pub = publicRules(DEFAULT_RULES);
    expect(Object.keys(pub).sort()).toEqual(['nullShard', 'oracleEye', 'rewards', 'visibility']);
    expect(pub.rewards.pools.sabotage).toEqual({ rarityWeights: DEFAULT_RULES.rewards.pools.sabotage.rarityWeights });
    expect(JSON.stringify(pub)).not.toContain('itemWeights');
    expect(JSON.stringify(pub)).not.toContain('keyDropChance');
  });
});

describe('dropFeed rules (team-panel-01)', () => {
  it('ships sensible defaults and validates the visible count and flags', () => {
    expect(DEFAULT_RULES.dropFeed).toEqual({ maxVisible: 6, showUniquesOnly: false, showTaskRelevant: true, showCommonDrops: false });
    expect(validateRules({ dropFeed: { maxVisible: 0 } }, { partial: true })).toEqual(['dropFeed.maxVisible must be ≥ 1']);
    expect(validateRules({ dropFeed: { showCommonDrops: 'yes' } }, { partial: true })).toEqual(['dropFeed.showCommonDrops must be true or false']);
    expect(validateRules({ dropFeed: { maxVisible: 8, showUniquesOnly: true } }, { partial: true })).toEqual([]);
  });
});
