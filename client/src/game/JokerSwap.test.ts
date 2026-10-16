import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { forgeableItems } from './AnvilForge';
import { jokerAsk, swappableItems } from './JokerSwap';
import { jokerSwapAction } from './specialRoom';
import { offerAsk } from './rewardText';

const view = (inventory: Record<string, number>, pouched: Record<string, number> = {}) => ({ state: { inventory, pouched } }) as unknown as TeamView;

describe("Joker's Room picker (room-types-09)", () => {
  it('lists swappable items (legendaries too), never runes, bone items or sealed units', () => {
    const v = view({ shield: 2, 'swap-stone': 1, 'rune:vault': 2, 'bone-fragment': 3, cloak: 1 }, { shield: 1, cloak: 1 });
    expect(swappableItems(v, [])).toEqual([{ id: 'shield', left: 1 }, { id: 'swap-stone', left: 1 }]);
    expect(forgeableItems(v, [])).toEqual([{ id: 'shield', left: 1 }]); // the anvil skips sealed units too (owner)
  });
  it('asks for one item, names the swap, or says there is nothing to hand over', () => {
    expect(jokerAsk(view({ shield: 1 }), [])).toBe('Pick one item to hand the joker.');
    expect(jokerAsk(view({ shield: 1 }), ['shield'])).toBe('Swap it for a random other common item?');
    expect(jokerAsk(view({ shield: 1 }, { shield: 1 }), [])).toBe('You have no item the joker takes.');
  });
  it('sends the item with the plain confirm; the new item pops up as a reward from the joker', () => {
    expect(jokerSwapAction('shield')).toMatchObject({ id: 'swap', args: { item: 'shield' }, sure: 'Are you sure? There is no going back.' });
    expect(offerAsk({ source: 'vault', items: [{ item: 'cloak', rarity: 'rare' }, { item: 'shield', rarity: 'common' }], mode: 'all' } as never)).toBe("The vault's treasure. Take them?"); // room-types-11
    expect(offerAsk({ source: 'joker', items: [{ item: 'cloak', rarity: 'rare' }], mode: 'all' } as never)).toBe('The joker swapped this for you. Take it?');
  });
});
