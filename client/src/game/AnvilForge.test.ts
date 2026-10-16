import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { anvilAsk, forgeableItems } from './AnvilForge';
import { anvilForgeAction } from './specialRoom';
import { offerAsk } from './rewardText';

const view = (inventory: Record<string, number>) => ({ state: { inventory } }) as unknown as TeamView;

describe("Smith's Anvil picker (room-types-08)", () => {
  it('lists only forgeable items, commons first, with the units still free', () => {
    const v = view({ cloak: 1, shield: 2, 'swap-stone': 1, 'rune:vault': 2, 'bone-fragment': 3, 'lucky-coin': 1, 'smoke-bomb': 0 });
    expect(forgeableItems(v, [])).toEqual([{ id: 'shield', left: 2 }, { id: 'lucky-coin', left: 1 }, { id: 'cloak', left: 1 }]);
    expect(forgeableItems(v, ['shield'])[0]).toEqual({ id: 'shield', left: 1 });
  });
  it('asks for a pair, names the result, or says there is no pair', () => {
    expect(anvilAsk(view({ shield: 1, 'smoke-bomb': 1 }), [])).toBe('Pick two items of the same rarity.');
    expect(anvilAsk(view({ shield: 2 }), [])).toBe('Pick two items of the same rarity.');
    expect(anvilAsk(view({ shield: 1, 'lucky-coin': 1, 'swap-stone': 2 }), [])).toBe('You have no two items of the same rarity to forge.');
    expect(anvilAsk(view({ 'lucky-coin': 2 }), ['lucky-coin', 'lucky-coin'])).toBe('Forge them into a random rare item?');
  });
  it('sends the two items with the plain confirm; the forged item pops up as a reward from the smith', () => {
    expect(anvilForgeAction(['shield', 'smoke-bomb'])).toMatchObject({ id: 'forge', args: { items: ['shield', 'smoke-bomb'] }, sure: 'Are you sure? There is no going back.' });
    expect(offerAsk({ source: 'anvil', items: [{ item: 'lucky-coin', rarity: 'uncommon' }], mode: 'all' } as never)).toBe('The smith forged this for you. Take it?');
  });
});
