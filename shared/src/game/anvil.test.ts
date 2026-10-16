import { describe, expect, it } from 'vitest';
import { anvilUsesLeft, forgeable, forgeAtAnvil } from './anvil.js';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { BONE_FRAGMENT, ITEM_DEFS, itemDef, VAULT_RUNE } from './items.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';

/** tinyBoard with room 'a' turned into an anvil the team stands in. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.a = { ...b.rooms.a!, kind: 'anvil', task: undefined };
  return b;
})();
const at = (inventory: Record<string, number>, over: Partial<TeamState> = {}): TeamState => ({ ...initialState(board), currentRoom: 'a', currentRoomDone: true, inventory, ...over });
const forge = (s: TeamState, items: unknown, seed = 'f', rules = DEFAULT_RULES) => forgeAtAnvil(board, s, items, rules, seededRng(seed), { id: 'p1', now: new Date('2026-10-16T12:00:00Z') });

describe("Smith's Anvil (room-types-08)", () => {
  it('two commons become one uncommon, offered like a reward (owner); both are spent and the use is counted', () => {
    const r = forge(at({ shield: 1, 'smoke-bomb': 1 }), ['shield', 'smoke-bomb']);
    if (!r.ok) throw new Error(r.reason);
    expect(r.rarity).toBe('uncommon');
    expect(itemDef(r.item)!.rarity).toBe('uncommon');
    expect(r.state.inventory).toEqual({ shield: 0, 'smoke-bomb': 0 }); // the item waits in the offer
    expect(r.state.pendingRewards).toEqual([{ id: 'p1', source: 'anvil', stage: 'offer', room: 'a', items: [{ item: r.item, rarity: 'uncommon' }], mode: 'all', modifiers: [], createdAt: '2026-10-16T12:00:00.000Z' }]);
    expect(r.state.specialUses.a).toBe(1);
    expect(anvilUsesLeft(r.state, 'a', DEFAULT_RULES)).toBe(0);
  });

  it('two units of one item may go on together; one unit of it is not enough', () => {
    expect(forge(at({ shield: 2 }), ['shield', 'shield']).ok).toBe(true);
    expect(forge(at({ shield: 1 }), ['shield', 'shield'])).toEqual({ ok: false, reason: 'your team does not have those items' });
  });

  it('the result is always exactly one rarity up, over many seeds', () => {
    for (let i = 0; i < 60; i++) {
      const c = forge(at({ shield: 2 }), ['shield', 'shield'], `c${i}`), u = forge(at({ 'lucky-coin': 2 }), ['lucky-coin', 'lucky-coin'], `u${i}`), r = forge(at({ cloak: 2 }), ['cloak', 'cloak'], `r${i}`);
      expect([c.ok && c.rarity, u.ok && u.rarity, r.ok && r.rarity]).toEqual(['uncommon', 'rare', 'legendary']);
    }
  });

  it('refuses, spending nothing: mixed rarity, legendary, rune, bone item, not owned, wrong shape, no anvil, no use left', () => {
    const cases: [TeamState, unknown, string][] = [
      [at({ shield: 1, 'lucky-coin': 1 }), ['shield', 'lucky-coin'], 'both items must be of the same rarity'],
      [at({ 'swap-stone': 2 }), ['swap-stone', 'swap-stone'], 'legendary items, runes and bone items cannot be forged'],
      [at({ [VAULT_RUNE]: 2 }), [VAULT_RUNE, VAULT_RUNE], 'legendary items, runes and bone items cannot be forged'],
      [at({ [BONE_FRAGMENT]: 2 }), [BONE_FRAGMENT, BONE_FRAGMENT], 'legendary items, runes and bone items cannot be forged'],
      [at({ shield: 1 }), ['shield', 'smoke-bomb'], 'your team does not have those items'],
      [at({ shield: 2 }), ['shield'], 'lay two items on the anvil'],
      [at({ shield: 2 }), 'shield', 'lay two items on the anvil'],
      [at({ shield: 2 }, { currentRoom: 'start' }), ['shield', 'shield'], 'there is no anvil here'],
      [at({ shield: 2 }, { specialUses: { a: 1 } }), ['shield', 'shield'], 'your team has used this anvil already'],
    ];
    for (const [s, items, reason] of cases) expect(forge(s, items)).toEqual({ ok: false, reason });
    expect([forgeable('shield'), forgeable('swap-stone'), forgeable(VAULT_RUNE), forgeable(BONE_FRAGMENT), forgeable('nope')]).toEqual([true, false, false, false, false]);
  });

  it('usesPerTeam 2 allows a second forge at the same anvil; each anvil counts its own', () => {
    const two = { ...DEFAULT_RULES, anvil: { ...DEFAULT_RULES.anvil, usesPerTeam: 2 } };
    const first = forge(at({ shield: 4 }), ['shield', 'shield'], 'a', two);
    if (!first.ok) throw new Error(first.reason);
    expect(forge(first.state, ['shield', 'shield'], 'b', two).ok).toBe(true);
    expect(anvilUsesLeft({ specialUses: { a: 1 } }, 'other', DEFAULT_RULES)).toBe(1);
  });

  it('leans toward items the team does not have: an owned item weighs anvil.ownedWeight (owner: fewer dupes)', () => {
    const uncommons = ITEM_DEFS.filter((d) => d.rarity === 'uncommon' && d.pools.includes('general')).map((d) => d.id);
    const lacking = uncommons[0]!;
    const owned = Object.fromEntries(uncommons.filter((id) => id !== lacking).map((id) => [id, 1]));
    const share = (ownedWeight: number) => {
      const rules = { ...DEFAULT_RULES, anvil: { ...DEFAULT_RULES.anvil, ownedWeight } };
      let n = 0;
      for (let i = 0; i < 400; i++) {
        const r = forge(at({ shield: 2, ...owned }), ['shield', 'shield'], `o${i}`, rules);
        if (r.ok && r.item === lacking) n++;
      }
      return n / 400;
    };
    expect(share(0.25)).toBeGreaterThan(2 * share(1)); // one lacking item among the owned rest
    expect(share(0)).toBe(1); // weight 0: never an item the team has, while one is left
  });

  it('items in the Sealed Pouch cannot be forged (owner 2026-10-16); the loose units can, the pouch keeps its own', () => {
    expect(forge(at({ shield: 2 }, { pouched: { shield: 1 } }), ['shield', 'shield'])).toEqual({ ok: false, reason: 'items in the Sealed Pouch cannot be forged' });
    expect(forge(at({ shield: 1, 'smoke-bomb': 1 }, { pouched: { 'smoke-bomb': 1 } }), ['shield', 'smoke-bomb'])).toEqual({ ok: false, reason: 'items in the Sealed Pouch cannot be forged' });
    const r = forge(at({ shield: 3 }, { pouched: { shield: 1 } }), ['shield', 'shield']);
    if (!r.ok) throw new Error(r.reason);
    expect([r.state.inventory.shield, r.state.pouched.shield]).toEqual([1, 1]);
  });
});
