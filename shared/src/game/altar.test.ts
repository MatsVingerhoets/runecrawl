import { describe, expect, it } from 'vitest';
import { altarUsesLeft, offerable, offerAtAltar } from './altar.js';
import { applyDrop, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { effectiveTask } from './modifiers.js';
import { BONE_FRAGMENT, VAULT_RUNE } from './items.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';
import { buildTeamView } from './view.js';

/** tinyBoard with room 'a' turned into a Blood Altar (neighbours: start, chest, boss1). */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.a = { ...b.rooms.a!, kind: 'altar', task: undefined };
  return b;
})();
const at = (inventory: Record<string, number>, over: Partial<TeamState> = {}): TeamState => ({ ...initialState(board), currentRoom: 'a', currentRoomDone: true, visited: ['start', 'a'], inventory, ...over });
const offer = (s: TeamState, item: unknown, rules = DEFAULT_RULES) => offerAtAltar(board, s, item, rules, 'o1');
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as { reason?: string }).reason); return r as Extract<T, { ok: true }>; };

describe('Blood Altar (room-types-14)', () => {
  it('a common reveals the task of every room next to the altar, for this team only; the item is gone, nothing granted', () => {
    const r = ok(offer(at({ shield: 2 }), 'shield'));
    expect(r.effect).toBe('reveal-neighbour-tasks');
    expect(r.state.inventory).toEqual({ shield: 1 });
    expect(r.state.pendingRewards).toEqual([]);
    expect(Object.keys(r.state.intel).sort()).toEqual(['boss1', 'chest', 'start']);
    const boss = buildTeamView(board, r.state, []).rooms.find((x) => x.id === 'boss1')!;
    expect([boss.intel?.content, boss.task?.title]).toEqual([true, 'Giant key']); // the hero names it (altarLine)
    expect(altarUsesLeft(r.state, 'a', DEFAULT_RULES)).toBe(0);
  });

  it("an uncommon gives the next Monster Room the shrine's bonus (owner): one extra item at least rare, +10% legendary", () => {
    const r = ok(offer(at({ 'lucky-coin': 1 }), 'lucky-coin'));
    expect(r.state.rewardModifiers).toEqual([{ id: 'o1', target: 'next-monster', extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1, source: 'blood-altar' }]);
  });

  it('a rare makes the next boss ask one less, never below one; it stacks with a Cursed Shrine +1', () => {
    const r = ok(offer(at({ cloak: 1 }), 'cloak'));
    expect(r.state.taskModifiers).toEqual([{ id: 'o1', target: 'next-boss', delta: -1, source: 'blood-altar' }]);
    const atBoss = ok(move(board, r.state, 'boss1')).state;
    expect(effectiveTask(board.rooms.boss1!.task!, atBoss, 'boss1', DEFAULT_RULES).options[0]![0]!.count).toBe(1); // 1 − 1 → floor 1
    const both = { ...r.state, taskModifiers: [...r.state.taskModifiers, { id: 's', target: 'next-boss' as const, delta: 1, source: 'cursed-shrine' }] };
    expect(effectiveTask(board.rooms.boss1!.task!, ok(move(board, both, 'boss1')).state, 'boss1', DEFAULT_RULES).options[0]![0]!.count).toBe(1); // +1 −1
    expect(ok(applyDrop(board, atBoss, 'Giant key')).state.completed).toContain('boss1');
  });

  it('refuses, spending nothing: legendary (owner: not offerable), rune, bone item, pouched, not owned, no altar, no use left', () => {
    const cases: [TeamState, unknown, string][] = [
      [at({ 'swap-stone': 1 }), 'swap-stone', 'the altar takes no legendary items'],
      [at({ [VAULT_RUNE]: 1 }), VAULT_RUNE, 'runes and bone items cannot be offered'],
      [at({ [BONE_FRAGMENT]: 1 }), BONE_FRAGMENT, 'runes and bone items cannot be offered'],
      [at({ shield: 1 }, { pouched: { shield: 1 } }), 'shield', 'items in the Sealed Pouch cannot be offered'],
      [at({}), 'shield', 'your team does not have that item'],
      [at({ shield: 1 }), 5, 'offer one item'],
      [at({ shield: 1 }, { currentRoom: 'start' }), 'shield', 'there is no altar here'],
      [at({ shield: 1 }, { specialUses: { a: 1 } }), 'shield', 'your team has used this altar already'],
    ];
    for (const [s, item, reason] of cases) expect(offer(s, item)).toEqual({ ok: false, reason });
    expect(['shield', 'lucky-coin', 'cloak', 'swap-stone', VAULT_RUNE].map((id) => offerable(id, DEFAULT_RULES))).toEqual([true, true, true, false, false]);
  });

  it('an override mapping legendary works (configurable)', () => {
    const rules = { ...DEFAULT_RULES, altar: { ...DEFAULT_RULES.altar, offerings: { ...DEFAULT_RULES.altar.offerings, legendary: { effect: 'next-boss-delta' as const, delta: -2 } } } };
    expect(ok(offer(at({ 'swap-stone': 1 }), 'swap-stone', rules as never)).state.taskModifiers).toEqual([{ id: 'o1', target: 'next-boss', delta: -2, source: 'blood-altar' }]);
  });
});
