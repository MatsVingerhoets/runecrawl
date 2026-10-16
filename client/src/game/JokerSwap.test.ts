import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { forgeableItems } from './AnvilForge';
import { jokerAsk, swappableItems } from './JokerSwap';
import { altarOfferAction, jokerSwapAction, ROOM_CONTENT } from './specialRoom';
import { altarAsk, altarText, offerableItems } from './AltarOffer';
import { altarLine, offerAsk, shrineWokenLine } from './rewardText';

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
    expect(c.text(room({}), {} as never)).toBe('Wake the shrine and your next boss asks for 1 more. In return it pays one extra item, at least rare, with a 10% better chance of a legendary.');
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

describe('Blood Altar picker (room-types-14)', () => {
  const room = { id: 'a', kind: 'altar', altar: { usesLeft: 1, offerings: { common: { effect: 'reveal-neighbour-tasks', radius: 1 }, uncommon: { effect: 'better-next-monster-reward', extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1 }, rare: { effect: 'next-boss-delta', delta: -1 } } } } as never;
  it('lists the table, leaves out legendaries / runes / sealed units, and names the blessing of the picked item', () => {
    expect(altarText((room as { altar: { offerings: never } }).altar.offerings)).toBe('Destroy one item on the altar. Its rarity decides the blessing. Common: see the task of every room next to the altar. Uncommon: your next Monster Room pays one extra item, at least rare. Rare: your next boss asks for 1 less.');
    const v = view({ shield: 1, 'swap-stone': 1, 'rune:vault': 1, cloak: 1, 'lucky-coin': 1 }, { 'lucky-coin': 1 });
    expect(offerableItems(v, room, []).map((i) => i.id)).toEqual(['shield', 'cloak']);
    expect(altarAsk(v, room, ['shield'])).toBe('Destroy it to see the task of every room next to the altar?');
    expect(altarAsk(v, room, ['cloak'])).toBe('Destroy it so your next boss asks for 1 less?');
    expect(altarAsk(view({ 'swap-stone': 1 }), room, [])).toBe('You have no item the altar takes.');
    expect(altarOfferAction('shield')).toMatchObject({ id: 'offer', args: { item: 'shield' }, sure: 'Are you sure? There is no going back.' });
  });
  it('the hero names the revealed tasks by direction', () => {
    const v = { state: { moves: [{ to: 'e' }, { to: 'w' }] }, rooms: [{ id: 'a', x: 1, y: 1 }, { id: 'e', x: 2, y: 1, visited: false, intel: { content: true }, task: { title: 'Ghouls: 4 Bones' } }, { id: 'w', x: 0, y: 1, visited: false, intel: { content: true }, task: { title: 'Giant rats: 3 Bones' } }] } as never;
    expect(altarLine('reveal-neighbour-tasks', v, 'a')).toBe('The altar shows us: east, Ghouls: 4 Bones; west, Giant rats: 3 Bones.');
    expect(altarLine('next-boss-delta')).toBe('The altar blessed us: the next boss wants one less!');
  });
});
