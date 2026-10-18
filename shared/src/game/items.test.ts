import { describe, expect, it } from 'vitest';
import { addUnit, BONE_FRAGMENT, BONE_RUNE, compareItems, dropLabyrinthItems, consumeUnit, sealReason, sealUnit, stealableUnits, unsealUnit, isItem, ITEM_DEFS, ITEMS, itemDef, itemName, itemsByRarity, itemsInPool, GATE_RUNES, nextRarity, rarityRank } from './items.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES, RARITIES } from './rules.js';

const FINAL_IDS = [
  'cloak', 'boss-locator', 'shield', 'mimic-detector', 'clairvoyance', 'random-teleport', 'curse-of-burden', 'thiefs-hand',
  'smoke-bomb', 'lucky-coin', 'recall-stone', 'tracking-rune', 'ancient-compass', 'bait-chest', 'footprints', 'null-shard',
  'swap-stone', 'greedy-hands', 'scavenger-bag', 'mirror-charm', 'dungeon-compass', 'mimic-lure', 'cartographers-ink',
  'sealed-pouch', 'portal-anchor', 'treasure-map', 'oracle-eye', 'blood-contract',
];

describe('item registry (sys-02)', () => {
  it('has the final items: the 28 named ids of the spec + the gate runes (barrier-03: they replaced the key family), plus the crypt progression items', () => {
    expect(Object.keys(ITEMS).sort()).toEqual([...FINAL_IDS, ...GATE_RUNES, BONE_FRAGMENT, BONE_RUNE].sort());
    expect(ITEM_DEFS.filter((d) => d.activation !== 'carried' && !(GATE_RUNES as readonly string[]).includes(d.id)).length).toBe(28);
    expect(new Set(ITEM_DEFS.map((d) => d.id)).size).toBe(ITEM_DEFS.length);
    for (const d of ITEM_DEFS) expect(d.name && d.description, d.id).toBeTruthy();
  });

  it('keeps legendaries and progression items out of a thief\'s reach and everything else stealable', () => {
    for (const d of ITEM_DEFS) expect(d.stealable, d.id).toBe(d.rarity !== 'legendary' && d.activation !== 'carried');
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
    expect(by('carried')).toEqual([BONE_FRAGMENT, BONE_RUNE]);
  });

  it('crypt-01: Bone Rune Shard and Bone Rune are progression items — no pool, no theft, no seal, a Use reason, after the keys in the hotbar', () => {
    for (const id of [BONE_FRAGMENT, BONE_RUNE]) {
      expect(itemDef(id)).toMatchObject({ pools: [], stealable: false, hostile: 'none', target: id === BONE_RUNE ? 'adjacent-gate' : 'none' }); // crypt-04: the key opens its bone door
      expect(itemDef(id)!.usage, id).toBeTruthy();
      for (const pool of ['buff', 'sabotage', 'general'] as const) expect(itemsInPool(pool).map((d) => d.id)).not.toContain(id);
      expect(itemsByRarity('common').map((d) => d.id)).not.toContain(id); // anvil / joker read this list
      expect(sealReason({ inventory: { [id]: 1 }, pouched: {} }, id)).toBe('nothing to protect');
    }
    expect(stealableUnits({ inventory: { [BONE_FRAGMENT]: 2, [BONE_RUNE]: 1, shield: 1 }, pouched: {} })).toEqual(['shield']);
    expect([BONE_RUNE, 'shield', BONE_FRAGMENT, 'rune:vault'].sort(compareItems)).toEqual(['rune:vault', BONE_FRAGMENT, BONE_RUNE, 'shield']);
    expect(dropLabyrinthItems({ inventory: { [BONE_FRAGMENT]: 2, shield: 1 }, pouched: { shield: 1 } })).toEqual({ inventory: { shield: 1 }, pouched: { shield: 1 } });
  });

  it('resolves the gate runes as one family; the metal keys and the Shortcut Rune are gone', () => {
    for (const id of GATE_RUNES) expect(itemDef(id)).toMatchObject({ rarity: 'common', target: 'adjacent-gate', pools: [] });
    expect(isItem('rune:shortcut')).toBe(false); // gone with the shortcut barriers (2026-10-15)
    expect(itemName('rune:vault')).toBe('Vault Rune');
    expect(itemName('rune:bone')).toBe('Bone Rune');
    expect(isItem('key:bronze')).toBe(false);
    expect(isItem('foo')).toBe(false);
    expect(itemName('foo')).toBe('foo');
  });

  it('fills the pools as in spec §6: buff without runes or hostile items, sabotage = the six sabotage items, general = all but runes', () => {
    const buff = itemsInPool('buff');
    expect(buff.some((d) => d.id.startsWith('rune:') || d.hostile !== 'none')).toBe(false);
    expect(buff.map((d) => d.id)).toEqual(expect.arrayContaining(['null-shard']));
    expect(itemsInPool('sabotage').map((d) => d.id).sort()).toEqual(['bait-chest', 'blood-contract', 'curse-of-burden', 'swap-stone', 'thiefs-hand', 'tracking-rune']);
    expect(itemsInPool('general')).toHaveLength(28);
    // every item weight in the dev rules points at a registry item of that pool
    for (const [pool, rules] of Object.entries(DEFAULT_RULES.rewards.pools))
      for (const id of Object.keys(rules.itemWeights)) expect(itemsInPool(pool as 'buff').map((d) => d.id), id).toContain(id);
  });

  it('every pool can roll every rarity it gives weight to', () => {
    for (const [pool, rules] of Object.entries(DEFAULT_RULES.rewards.pools))
      for (const r of RARITIES) if (rules.rarityWeights[r] > 0) expect(itemsByRarity(r, pool as 'buff').length, `${pool} ${r}`).toBeGreaterThan(0);
  });

  it('item-modal-04: every text is 1–3 short sentences; only the one-way items carry a warning (owner: no hostile text)', () => {
    const sentences = (t: string) => t.split(/[.!?](?:\s+|$)/).filter((x) => x.trim().length > 0);
    for (const d of ITEM_DEFS) {
      const n = sentences(d.description).length;
      expect(n, `${d.id}: ${d.description}`).toBeGreaterThanOrEqual(1);
      expect(n, `${d.id}: ${d.description}`).toBeLessThanOrEqual(3);
      expect(d.description.length, d.id).toBeLessThanOrEqual(170);
      expect(d.description.trim().endsWith('.'), d.id).toBe(true);
      if (d.hostile !== 'none') expect(d.warning, d.id).toBeUndefined();
      if (d.warning) expect(sentences(d.warning).length, d.id).toBeLessThanOrEqual(3);
    }
    expect(ITEM_DEFS.filter((d) => d.warning).map((d) => d.id).sort()).toEqual(['random-teleport', 'recall-stone', 'smoke-bomb']);
  });

  it('steps rarities up for the Anvil, never past legendary', () => {
    expect(RARITIES.map(rarityRank)).toEqual([0, 1, 2, 3]);
    expect(nextRarity('common')).toBe('uncommon');
    expect(nextRarity('rare')).toBe('legendary');
    expect(nextRarity('legendary')).toBeNull();
  });

  it('orders items keys first by metal, then by rarity and name, unknown ids last', () => {
    const ids = ['zebra', 'swap-stone', 'cloak', 'rune:vault', 'shield', 'blood-contract', 'rune:bone', 'apple', 'footprints'];
    expect([...ids].sort(compareItems)).toEqual(['rune:vault', 'rune:bone', 'footprints', 'shield', 'blood-contract', 'cloak', 'swap-stone', 'apple', 'zebra']);
  });

});

describe("stealable units (item-07) and the one-unit helpers", () => {
  const base = { inventory: {}, pouched: {} };
  it('lists one entry per loose unit, sorted by id; sealed units, legendaries, armed and unknown ids are left out', () => {
    const state = { inventory: { shield: 3, 'swap-stone': 1, 'rune:vault': 2, cloak: 1, banana: 4, footprints: 0 }, pouched: { shield: 1, cloak: 1 } };
    expect(stealableUnits(state)).toEqual(['rune:vault', 'rune:vault', 'shield', 'shield']);
    expect(stealableUnits(base)).toEqual([]);
  });
  it('consumeUnit spends loose units before sealed ones and never leaves pouched above inventory', () => {
    const one = consumeUnit({ ...base, inventory: { shield: 2 }, pouched: { shield: 1 } }, 'shield');
    expect(one).toEqual({ inventory: { shield: 1 }, pouched: { shield: 1 } });
    expect(consumeUnit(one, 'shield')).toEqual({ inventory: { shield: 0 }, pouched: { shield: 0 } });
    expect(addUnit(one, 'cloak')).toEqual({ inventory: { shield: 1, cloak: 1 }, pouched: { shield: 1 } });
  });
});

describe('sealed pouch rules (item-08)', () => {
  const state = { inventory: { shield: 2, 'swap-stone': 1, 'sealed-pouch': 2, cloak: 1 }, pouched: { shield: 1, cloak: 1 } };
  it('seals a loose stealable unit only: not a pouch, not a legendary, not an all-sealed or missing item', () => {
    expect(sealReason(state, 'shield')).toBeNull();
    expect(sealReason(state, 'cloak')).toBe('nothing to protect');
    expect(sealReason(state, 'swap-stone')).toBe('nothing to protect');
    expect(sealReason(state, 'sealed-pouch')).toBe('nothing to protect');
    expect(sealReason(state, 'footprints')).toBe('nothing to protect');
    expect(sealReason(state, 'banana')).toBe('nothing to protect');
  });
  it('sealUnit / unsealUnit move one unit in and out of the pouch; unseal with nothing sealed is null', () => {
    const sealed = sealUnit(state, 'shield');
    expect(sealed.pouched).toEqual({ shield: 2, cloak: 1 });
    expect(unsealUnit(sealed, 'shield')!.pouched).toEqual({ shield: 1, cloak: 1 });
    expect(unsealUnit(state, 'footprints')).toBeNull();
  });
  it('keeps pouched ≤ inventory over any sequence of seal / consume / add / unseal (property)', () => {
    const rng = seededRng('item-08', 'invariant');
    const ids = ['shield', 'cloak', 'smoke-bomb'];
    for (let run = 0; run < 50; run++) {
      let s: { inventory: Record<string, number>; pouched: Record<string, number> } = { inventory: {}, pouched: {} };
      for (let step = 0; step < 40; step++) {
        const id = ids[Math.floor(rng() * ids.length)]!;
        const op = Math.floor(rng() * 4);
        if (op === 0) s = addUnit(s, id);
        else if (op === 1 && (s.inventory[id] ?? 0) > 0) s = consumeUnit(s, id);
        else if (op === 2 && sealReason(s, id) === null) s = sealUnit(s, id);
        else if (op === 3) s = unsealUnit(s, id) ?? s;
        for (const k of ids) {
          expect(s.pouched[k] ?? 0).toBeGreaterThanOrEqual(0);
          expect(s.pouched[k] ?? 0).toBeLessThanOrEqual(s.inventory[k] ?? 0);
        }
      }
    }
  });
});
