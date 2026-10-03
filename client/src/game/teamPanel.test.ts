import { describe, expect, it } from 'vitest';
import type { TeamDrop } from '@runecrawl/shared';
import { dropLines, visibleDrops } from './teamPanel';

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
