import { describe, expect, it } from 'vitest';
import type { TeamDrop } from '@runecrawl/shared';
import { chipCapacity, dropLines, effectsShown, visibleDrops } from './teamPanel';

const drop = (n: number): TeamDrop => ({ id: `d${n}`, playerId: 'u', playerName: 'Mats', itemId: 'magic_fang', itemName: 'Magic fang', quantity: 1, sourceId: 'zulrah', sourceName: 'Zulrah', at: '2026-10-03T10:00:00.000Z', rarity: 'unique' });

describe('team panel drops (team-panel-01)', () => {
  it('writes the item and the source · time lines, with a count only above one', () => {
    expect(dropLines(drop(1), '2m ago')).toEqual({ item: 'Magic fang', meta: 'Zulrah · 2m ago' });
    expect(dropLines({ ...drop(1), quantity: 3, itemName: 'Fishing bait' }, 'just now').item).toBe('3 × Fishing bait');
  });
  it('shows `visible` entries and counts the older ones until expanded', () => {
    const list = { visible: 2, drops: [drop(1), drop(2), drop(3), drop(4)] };
    expect(visibleDrops(list, false)).toMatchObject({ hidden: 2 });
    expect(visibleDrops(list, false).shown.map((d) => d.id)).toEqual(['d1', 'd2']);
    expect(visibleDrops(list, true)).toMatchObject({ hidden: 0 });
  });
});

describe('effect chips (team-panel-03)', () => {
  it('fits as many 60-px chips as the row holds', () => {
    expect(chipCapacity(316)).toBe(4); // 1280-px window
    expect(chipCapacity(528)).toBe(8); // 1920-px window
    expect(chipCapacity(10)).toBe(1);
  });
  it('shows all effects that fit, else fills all but one place and counts the rest', () => {
    expect(effectsShown(['a', 'b'], 4)).toEqual({ shown: ['a', 'b'], more: 0 });
    expect(effectsShown(['a', 'b', 'c', 'd'], 4)).toEqual({ shown: ['a', 'b', 'c', 'd'], more: 0 });
    expect(effectsShown(['a', 'b', 'c', 'd', 'e', 'f'], 4)).toEqual({ shown: ['a', 'b', 'c'], more: 3 });
  });
});
