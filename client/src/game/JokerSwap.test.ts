import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { forgeableItems } from './AnvilForge';
import { jokerAsk, swappableItems } from './JokerSwap';
import { jokerSwapAction, ROOM_CONTENT } from './specialRoom';
import { offerAsk, shrineWokenLine } from './rewardText';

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

describe('Cursed Shrine modal (room-types-10)', () => {
  const room = (shrine: object) => ({ id: 's', kind: 'shrine', shrine: { used: false, cursed: false, active: false, bossDelta: 1, reward: { extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1 }, ...shrine } }) as never;
  const c = ROOM_CONTENT.shrine;
  it('names the trade from the rules, offers one wake with the plain confirm, and says why not once woken or cursed', () => {
    expect(c.text(room({}), {} as never)).toBe('Wake the shrine and your next boss asks for 1 more. In return it pays one extra item, at least rare, with a 10% better chance of a legendary. Only your team is touched by it.');
    expect(c.actions({} as never, room({}))).toEqual([expect.objectContaining({ id: 'wake', label: 'Wake the shrine', sure: 'Are you sure? There is no going back.' })]);
    expect(c.actions({} as never, room({ used: true, cursed: true, active: true }))).toEqual([]);
    expect(c.ask!({} as never, room({ used: true, cursed: true, active: true }))).toBe('Your team has woken this shrine.');
    expect(c.text(room({ used: true, cursed: true, active: true }), {} as never)).toMatch(/^Your team woke this shrine. Your next boss asks for 1 more/);
    expect(c.text(room({ used: true }), {} as never)).toBe('Your team woke this shrine and its boss has fallen. The curse is spent.');
    expect(c.actions({} as never, room({ cursed: true }))).toEqual([]);
    expect(c.ask!({} as never, room({ cursed: true }))).toBe("Your team already carries a shrine's curse.");
    expect(shrineWokenLine(1)).toBe("The shrine's curse is on us. The next boss wants one more, but pays better!");
  });
});
