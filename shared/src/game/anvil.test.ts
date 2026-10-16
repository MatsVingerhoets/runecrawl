import { describe, expect, it } from 'vitest';
import { anvilUsesLeft, forgeable, forgeAtAnvil } from './anvil.js';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { BONE_FRAGMENT, itemDef, VAULT_RUNE } from './items.js';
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
const forge = (s: TeamState, items: unknown, seed = 'f', rules = DEFAULT_RULES) => forgeAtAnvil(board, s, items, rules, seededRng(seed));

describe("Smith's Anvil (room-types-08)", () => {
  it('two commons become one uncommon; both are spent and the use is counted', () => {
    const r = forge(at({ shield: 1, 'smoke-bomb': 1 }), ['shield', 'smoke-bomb']);
    if (!r.ok) throw new Error(r.reason);
    expect(r.rarity).toBe('uncommon');
    expect(itemDef(r.item)!.rarity).toBe('uncommon');
    expect(r.state.inventory).toMatchObject({ shield: 0, 'smoke-bomb': 0, [r.item]: 1 });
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
    const two = { ...DEFAULT_RULES, anvil: { usesPerTeam: 2 } };
    const first = forge(at({ shield: 4 }), ['shield', 'shield'], 'a', two);
    if (!first.ok) throw new Error(first.reason);
    expect(forge(first.state, ['shield', 'shield'], 'b', two).ok).toBe(true);
    expect(anvilUsesLeft({ specialUses: { a: 1 } }, 'other', DEFAULT_RULES)).toBe(1);
  });

  it('a sealed unit is spent last, like any other use (the pouch keeps the rest)', () => {
    const r = forge(at({ shield: 3 }, { pouched: { shield: 1 } }), ['shield', 'shield']);
    if (!r.ok) throw new Error(r.reason);
    expect([r.state.inventory.shield, r.state.pouched.shield]).toEqual([1, 1]);
  });
});
