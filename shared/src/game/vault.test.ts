import { describe, expect, it } from 'vitest';
import { acceptReward, rerollOffer } from './pending.js';
import { initialState } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { itemDef } from './items.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';
import { lootVaultOn, vaultLooted } from './vault.js';

/** tinyBoard with room 'chest' turned into a Sealed Vault next to 'a'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.chest = { ...b.rooms.chest!, kind: 'vault', chest: undefined };
  return b;
})();
const outside: TeamState = { ...initialState(board), currentRoom: 'a', currentRoomDone: true };
const inside = (s: TeamState = outside): TeamState => ({ ...s, currentRoom: 'chest', visited: [...s.visited, 'chest'] });
const loot = (before: TeamState, after: TeamState, seed = 'v', rules = DEFAULT_RULES) => lootVaultOn(board, before, after, rules, seededRng(seed), { id: 'v1', now: new Date('2026-10-16T12:00:00Z') });

describe('Sealed Vault (room-types-11)', () => {
  it('walking in pays vault.reward as one offer that pops up (1 guaranteed rare + 1 general roll) and counts the vault as looted', () => {
    for (let i = 0; i < 40; i++) {
      const s = loot(outside, inside(), `s${i}`);
      expect(vaultLooted(s, 'chest')).toBe(true);
      expect(s.pendingRewards).toHaveLength(1);
      const p = s.pendingRewards[0]!;
      expect(p).toMatchObject({ id: 'v1', source: 'vault', stage: 'offer', room: 'chest', pool: 'general', mode: 'all' });
      expect(p.items).toHaveLength(2);
      expect(p.items[0]!.rarity).toBe('rare');
      for (const it of p.items) expect(itemDef(it.item)!.rarity).toBe(it.rarity);
    }
  });

  it('pays once per team: walking in again, or standing still, adds nothing', () => {
    const first = loot(outside, inside());
    const taken = acceptReward(first, 'v1');
    if (!taken.ok) throw new Error(taken.reason);
    const out = { ...taken.state, currentRoom: 'a' };
    expect(loot(out, inside(out)).pendingRewards).toEqual([]);
    const fresh = inside();
    expect(loot(fresh, fresh)).toBe(fresh);
    expect(loot(outside, { ...outside, currentRoom: 'start' }).pendingRewards).toEqual([]); // not a vault
  });

  it('every guaranteed rarity gives one item; rolls 0 with no guarantee gives nothing (but the vault is still just a room)', () => {
    const rules = { ...DEFAULT_RULES, vault: { reward: { guaranteed: ['legendary', 'uncommon'] as const, rolls: 0 } } };
    const s = loot(outside, inside(), 'g', rules as never);
    expect(s.pendingRewards[0]!.items.map((i) => i.rarity)).toEqual(['legendary', 'uncommon']);
    const none = { ...DEFAULT_RULES, vault: { reward: { guaranteed: [], rolls: 0 } } };
    expect(loot(outside, inside(), 'n', none).pendingRewards).toEqual([]);
  });

  it('Greedy Hands applies to the first item and a Lucky Coin rerolls the whole offer, keeping its guarantee', () => {
    const greedy = loot(outside, inside({ ...outside, armed: [{ item: 'greedy-hands', at: '2026-10-16T11:00:00Z' }] as never }));
    expect(greedy.pendingRewards[0]).toMatchObject({ mode: 'pick-one', modifiers: ['greedy-hands'] });
    expect(greedy.armed).toEqual([]);
    const coined = loot(outside, inside({ ...outside, inventory: { 'lucky-coin': 1 } }));
    const re = rerollOffer(coined, 'v1', DEFAULT_RULES, seededRng('re'));
    if (!re.ok) throw new Error(re.reason);
    expect(re.pending.items).toHaveLength(2);
    expect(re.pending.items[0]!.rarity).toBe('rare');
  });
});
