import { describe, expect, it } from 'vitest';
import { compareItems, isItem, ITEM_DEFS, ITEMS, itemDef, itemName, itemsByRarity, itemsInPool, KEY_METALS, nextRarity, rarityRank } from './items.js';
import { DEFAULT_RULES, RARITIES } from './rules.js';

const FINAL_IDS = [
  'cloak', 'boss-locator', 'shield', 'mimic-detector', 'clairvoyance', 'random-teleport', 'curse-of-burden', 'thiefs-hand',
  'smoke-bomb', 'lucky-coin', 'recall-stone', 'tracking-rune', 'ancient-compass', 'bait-chest', 'footprints', 'lockpick-set',
  'swap-stone', 'greedy-hands', 'scavenger-bag', 'mirror-charm', 'dungeon-compass', 'mimic-lure', 'cartographers-ink',
  'skeleton-key', 'sealed-pouch', 'portal-anchor', 'treasure-map', 'oracle-eye', 'blood-contract',
];

describe('item registry (sys-02)', () => {
  it('has the final 30 items: the 29 named ids of the spec + the key family', () => {
    expect(Object.keys(ITEMS).sort()).toEqual([...FINAL_IDS].sort());
    expect(Object.keys(ITEMS).length + 1).toBe(30);
    expect(new Set(ITEM_DEFS.map((d) => d.id)).size).toBe(ITEM_DEFS.length);
    for (const d of ITEM_DEFS) expect(d.name && d.description, d.id).toBeTruthy();
  });

  it('keeps legendaries out of a thief\'s reach and everything else stealable', () => {
    for (const d of ITEM_DEFS) expect(d.stealable, d.id).toBe(d.rarity !== 'legendary');
    expect(itemsByRarity('legendary').map((d) => d.id).sort()).toEqual(['ancient-compass', 'boss-locator', 'mirror-charm', 'swap-stone']);
  });

  it('marks exactly the four team-targeted items hostile, Bait Chest as a room trap, and only Swap Stone as relocation', () => {
    const by = (h: string) => ITEM_DEFS.filter((d) => d.hostile === h).map((d) => d.id).sort();
    expect(by('team')).toEqual(['blood-contract', 'curse-of-burden', 'swap-stone', 'thiefs-hand']);
    expect(by('trap')).toEqual(['bait-chest']);
    expect(ITEM_DEFS.filter((d) => d.relocates).map((d) => d.id)).toEqual(['swap-stone']);
  });

  it('has the activations of the spec table', () => {
    const by = (a: string) => ITEM_DEFS.filter((d) => d.activation === a).map((d) => d.id).sort();
    expect(by('held')).toEqual(['lucky-coin', 'mirror-charm', 'portal-anchor', 'shield']);
    expect(by('arm')).toEqual(['greedy-hands', 'mimic-lure', 'scavenger-bag']);
  });

  it('resolves keys as one family', () => {
    for (const m of KEY_METALS) expect(itemDef(`key:${m}`)).toMatchObject({ rarity: 'common', target: 'adjacent-gate', pools: [] });
    expect(itemName('key:iron')).toBe('Iron Key');
    expect(isItem('key:mithril')).toBe(false);
    expect(isItem('foo')).toBe(false);
    expect(itemName('foo')).toBe('foo');
  });

  it('fills the pools as in spec §6: buff without keys or hostile items, sabotage = the six sabotage items, general = all but keys', () => {
    const buff = itemsInPool('buff');
    expect(buff.some((d) => d.id.startsWith('key:') || d.hostile !== 'none')).toBe(false);
    expect(buff.map((d) => d.id)).toEqual(expect.arrayContaining(['lockpick-set', 'skeleton-key']));
    expect(itemsInPool('sabotage').map((d) => d.id).sort()).toEqual(['bait-chest', 'blood-contract', 'curse-of-burden', 'swap-stone', 'thiefs-hand', 'tracking-rune']);
    expect(itemsInPool('general')).toHaveLength(29);
    // every item weight in the dev rules points at a registry item of that pool
    for (const [pool, rules] of Object.entries(DEFAULT_RULES.rewards.pools))
      for (const id of Object.keys(rules.itemWeights)) expect(itemsInPool(pool as 'buff').map((d) => d.id), id).toContain(id);
  });

  it('every pool can roll every rarity it gives weight to', () => {
    for (const [pool, rules] of Object.entries(DEFAULT_RULES.rewards.pools))
      for (const r of RARITIES) if (rules.rarityWeights[r] > 0) expect(itemsByRarity(r, pool as 'buff').length, `${pool} ${r}`).toBeGreaterThan(0);
  });

  it('item-modal-04: every text is 1–3 short sentences, every hostile item carries a warning', () => {
    const sentences = (t: string) => t.split(/[.!?](?:\s+|$)/).filter((x) => x.trim().length > 0);
    for (const d of ITEM_DEFS) {
      const n = sentences(d.description).length;
      expect(n, `${d.id}: ${d.description}`).toBeGreaterThanOrEqual(1);
      expect(n, `${d.id}: ${d.description}`).toBeLessThanOrEqual(3);
      expect(d.description.length, d.id).toBeLessThanOrEqual(170);
      expect(d.description.trim().endsWith('.'), d.id).toBe(true);
      if (d.hostile !== 'none') expect(d.warning, d.id).toMatch(/^Hostile\./);
      if (d.warning) expect(sentences(d.warning).length, d.id).toBeLessThanOrEqual(3);
    }
    expect(ITEM_DEFS.filter((d) => d.warning?.startsWith('One way')).map((d) => d.id).sort()).toEqual(['random-teleport', 'recall-stone', 'smoke-bomb']);
  });

  it('steps rarities up for the Anvil, never past legendary', () => {
    expect(RARITIES.map(rarityRank)).toEqual([0, 1, 2, 3]);
    expect(nextRarity('common')).toBe('uncommon');
    expect(nextRarity('rare')).toBe('legendary');
    expect(nextRarity('legendary')).toBeNull();
  });

  it('orders items keys first by metal, then by rarity and name, unknown ids last', () => {
    const ids = ['zebra', 'swap-stone', 'cloak', 'key:steel', 'shield', 'blood-contract', 'key:bronze', 'apple', 'footprints'];
    expect([...ids].sort(compareItems)).toEqual(['key:bronze', 'key:steel', 'footprints', 'shield', 'blood-contract', 'cloak', 'swap-stone', 'apple', 'zebra']);
  });

});
