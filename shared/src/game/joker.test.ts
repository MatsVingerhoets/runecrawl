import { describe, expect, it } from 'vitest';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { BONE_FRAGMENT, ITEM_DEFS, itemDef, VAULT_RUNE } from './items.js';
import { jokerUsesLeft, swapAtJoker, swappable } from './joker.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';

/** tinyBoard with room 'a' turned into a Joker's Room the team stands in. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.a = { ...b.rooms.a!, kind: 'joker', task: undefined };
  return b;
})();
const at = (inventory: Record<string, number>, over: Partial<TeamState> = {}): TeamState => ({ ...initialState(board), currentRoom: 'a', currentRoomDone: true, inventory, ...over });
const swap = (s: TeamState, item: unknown, seed = 'j', rules = DEFAULT_RULES) => swapAtJoker(board, s, item, rules, seededRng(seed), { id: 'p1', now: new Date('2026-10-16T12:00:00Z') });

describe("Joker's Room (room-types-09)", () => {
  it('one item becomes a different item of the same rarity, offered like a reward (owner); the item is spent and the use counted', () => {
    const r = swap(at({ shield: 2 }), 'shield');
    if (!r.ok) throw new Error(r.reason);
    expect(r.rarity).toBe('common');
    expect(r.item).not.toBe('shield');
    expect(r.state.inventory).toEqual({ shield: 1 }); // one Shield stays, the new item waits in the offer
    expect(r.state.pendingRewards).toEqual([{ id: 'p1', source: 'joker', stage: 'offer', room: 'a', items: [{ item: r.item, rarity: 'common' }], mode: 'all', modifiers: [], createdAt: '2026-10-16T12:00:00.000Z' }]);
    expect(r.state.specialUses.a).toBe(1);
    expect(jokerUsesLeft(r.state, 'a', DEFAULT_RULES)).toBe(0);
  });

  it('over many seeds: never the same item, always the same rarity; a legendary swaps for another legendary', () => {
    for (let i = 0; i < 60; i++) {
      for (const id of ['shield', 'lucky-coin', 'cloak', 'swap-stone']) {
        const r = swap(at({ [id]: 1 }), id, `s${i}`);
        if (!r.ok) throw new Error(r.reason);
        expect(r.item).not.toBe(id);
        expect(itemDef(r.item)!.rarity).toBe(itemDef(id)!.rarity);
      }
    }
  });

  it('refuses, spending nothing: pouched, rune, bone item, not owned, wrong shape, no joker, no use left', () => {
    const cases: [TeamState, unknown, string][] = [
      [at({ shield: 1 }, { pouched: { shield: 1 } }), 'shield', 'items in the Sealed Pouch cannot be swapped'],
      [at({ [VAULT_RUNE]: 1 }), VAULT_RUNE, 'runes and bone items cannot be swapped'],
      [at({ [BONE_FRAGMENT]: 1 }), BONE_FRAGMENT, 'runes and bone items cannot be swapped'],
      [at({ shield: 0 }), 'shield', 'your team does not have that item'],
      [at({ shield: 1 }), ['shield'], 'hand the joker one item'],
      [at({ shield: 1 }, { currentRoom: 'start' }), 'shield', 'there is no joker here'],
      [at({ shield: 1 }, { specialUses: { a: 1 } }), 'shield', 'your team has used this room already'],
    ];
    for (const [s, item, reason] of cases) expect(swap(s, item)).toEqual({ ok: false, reason });
    expect([swappable('shield'), swappable('swap-stone'), swappable(VAULT_RUNE), swappable(BONE_FRAGMENT), swappable('nope')]).toEqual([true, true, false, false, false]);
  });

  it('a loose unit next to a sealed one may go; the pouch keeps its unit', () => {
    const r = swap(at({ shield: 2 }, { pouched: { shield: 1 } }), 'shield');
    if (!r.ok) throw new Error(r.reason);
    expect([r.state.inventory.shield, r.state.pouched.shield]).toEqual([1, 1]);
  });

  it('no other item of that rarity in the general pool → refused before spending', () => {
    const others = ITEM_DEFS.filter((d) => d.rarity === 'legendary' && d.pools.includes('general') && d.id !== 'swap-stone').map((d) => d.id);
    const rules = { ...DEFAULT_RULES, rewards: { ...DEFAULT_RULES.rewards, pools: { ...DEFAULT_RULES.rewards.pools, general: { ...DEFAULT_RULES.rewards.pools.general, itemWeights: { ...DEFAULT_RULES.rewards.pools.general.itemWeights, ...Object.fromEntries(others.map((id) => [id, 0])) } } } } };
    expect(swap(at({ 'swap-stone': 1 }), 'swap-stone', 'x', rules)).toEqual({ ok: false, reason: 'the joker has no other legendary item' });
  });

  it('leans toward items the team does not have: an owned item weighs joker.ownedWeight (owner: fewer dupes)', () => {
    const uncommons = ITEM_DEFS.filter((d) => d.rarity === 'uncommon' && d.pools.includes('general')).map((d) => d.id);
    const [given, lacking] = [uncommons[0]!, uncommons[1]!];
    const owned = Object.fromEntries(uncommons.filter((id) => id !== lacking && id !== given).map((id) => [id, 1]));
    const share = (ownedWeight: number) => {
      const rules = { ...DEFAULT_RULES, joker: { ...DEFAULT_RULES.joker, ownedWeight } };
      let n = 0;
      for (let i = 0; i < 400; i++) {
        const r = swap(at({ [given]: 1, ...owned }), given, `o${i}`, rules);
        if (r.ok && r.item === lacking) n++;
      }
      return n / 400;
    };
    expect(share(0.25)).toBeGreaterThan(2 * share(1));
    expect(share(0)).toBe(1);
  });

  it('usesPerTeam 2 allows a second swap in the same room', () => {
    const two = { ...DEFAULT_RULES, joker: { ...DEFAULT_RULES.joker, usesPerTeam: 2 } };
    const first = swap(at({ shield: 2 }), 'shield', 'a', two);
    if (!first.ok) throw new Error(first.reason);
    expect(swap(first.state, 'shield', 'b', two).ok).toBe(true);
  });
});
