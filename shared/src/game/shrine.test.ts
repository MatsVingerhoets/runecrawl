import { describe, expect, it } from 'vitest';
import { applyDrop, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { effectiveTask } from './modifiers.js';
import { bossRewardOn } from './pending.js';
import { seededRng } from './rng.js';
import { DEFAULT_RULES, RARITIES } from './rules.js';
import { shrineUsed, wakeShrine } from './shrine.js';
import type { Board, TeamState } from './types.js';

/** tinyBoard with room 'chest' turned into a Cursed Shrine beside 'a'. */
const board: Board = (() => {
  const b = tinyBoard();
  b.rooms.chest = { ...b.rooms.chest!, kind: 'shrine', chest: undefined };
  return b;
})();
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error((r as { reason?: string }).reason); return r as Extract<T, { ok: true }>; };
const inA = (): TeamState => ok(applyDrop(board, ok(move(board, initialState(board), 'a')).state, 'Goblin mail')).state;
const atShrine = (): TeamState => ok(move(board, inA(), 'chest')).state;
const woken = (): TeamState => ok(wakeShrine(board, atShrine(), DEFAULT_RULES, 's1')).state;
const toBoss = (s: TeamState): TeamState => ok(move(board, ok(move(board, s, 'a')).state, 'boss1')).state;
const bossCount = (s: TeamState) => effectiveTask(board.rooms.boss1!.task!, s, 'boss1', DEFAULT_RULES).options[0]![0]!.count;
const now = new Date('2026-10-16T12:00:00Z');

describe('Cursed Shrine (room-types-10)', () => {
  it('waking sets the curse, the next-boss task + reward modifiers and the use; a second wake (here or anywhere) is refused', () => {
    const s = woken();
    expect(s.shrine).toEqual({ room: 'chest' });
    expect(s.taskModifiers).toEqual([{ id: 's1:task', target: 'next-boss', delta: 1, source: 'cursed-shrine' }]);
    expect(s.rewardModifiers).toEqual([{ id: 's1:reward', target: 'next-boss', extraRolls: 1, minRarity: 'rare', legendaryChanceBonus: 0.1, source: 'cursed-shrine' }]);
    expect(shrineUsed(s, 'chest')).toBe(true);
    expect(wakeShrine(board, s, DEFAULT_RULES, 's2')).toEqual({ ok: false, reason: 'your team has woken this shrine already' });
    expect(wakeShrine(board, { ...atShrine(), shrine: { room: 'elsewhere' } }, DEFAULT_RULES, 's2')).toEqual({ ok: false, reason: "your team already carries a shrine's curse" });
    expect(wakeShrine(board, inA(), DEFAULT_RULES, 's2')).toEqual({ ok: false, reason: 'there is no shrine here' });
  });

  it('the next boss asks for bossDelta more of this team only; one drop short does not clear it', () => {
    const cursed = toBoss(woken()), plain = toBoss(atShrine());
    expect([bossCount(cursed), bossCount(plain)]).toEqual([2, 1]);
    const one = ok(applyDrop(board, cursed, 'Giant key')).state;
    expect(one.completed).not.toContain('boss1');
    expect(ok(applyDrop(board, one, 'Giant key')).state.completed).toContain('boss1');
  });

  it('the boss falling pays the placement item plus the extra roll (≥ rare), and lifts the curse', () => {
    const cleared = ok(applyDrop(board, ok(applyDrop(board, toBoss(woken()), 'Giant key')).state, 'Giant key')).state;
    const r = bossRewardOn(cleared, 'boss1', 3, DEFAULT_RULES, seededRng('b'), 'b', now);
    expect(r.pending!.items).toHaveLength(2);
    expect(r.pending!.items[0]!.rarity).toBe('common'); // 3rd place
    expect(RARITIES.indexOf(r.pending!.items[1]!.rarity)).toBeGreaterThanOrEqual(RARITIES.indexOf('rare'));
    expect(r.pending!.modifiers).toEqual(['cursed-shrine']);
    expect([r.state.shrine, r.state.rewardModifiers, r.state.taskModifiers]).toEqual([null, [], []]);
  });

  it('a 4th place (no placement reward) still pays the shrine bonus; without a curse it pays nothing', () => {
    const cleared = ok(applyDrop(board, ok(applyDrop(board, toBoss(woken()), 'Giant key')).state, 'Giant key')).state;
    const r = bossRewardOn(cleared, 'boss1', 4, DEFAULT_RULES, seededRng('b4'), 'b4', now);
    expect(r.pending!.items).toHaveLength(1);
    expect(RARITIES.indexOf(r.pending!.items[0]!.rarity)).toBeGreaterThanOrEqual(RARITIES.indexOf('rare'));
    expect(r.state.shrine).toBeNull();
    const plain = ok(applyDrop(board, toBoss(atShrine()), 'Giant key')).state;
    expect(bossRewardOn(plain, 'boss1', 4, DEFAULT_RULES, seededRng('b4'), 'b4', now).pending).toBeNull();
  });

  it("after boss 1 falls, the next labyrinth's boss is normal", () => {
    const cleared = ok(applyDrop(board, ok(applyDrop(board, toBoss(woken()), 'Giant key')).state, 'Giant key')).state;
    const paid = bossRewardOn(cleared, 'boss1', 1, DEFAULT_RULES, seededRng('b'), 'b', now).state;
    expect(effectiveTask(board.rooms.boss2!.task!, ok(move(board, paid, 'entry2')).state, 'boss2', DEFAULT_RULES)).toEqual(board.rooms.boss2!.task);
  });

  it('leaving the boss unbeaten puts the curse back on the next boss (no better loot without the price)', () => {
    const at = toBoss(woken());
    const out = ok(move(board, { ...at, currentRoomDone: true }, 'a')).state; // e.g. a Smoke Bomb
    expect(out.taskModifiers).toEqual([{ id: 's1:task', target: 'next-boss', delta: 1, source: 'cursed-shrine' }]);
    expect(bossCount(ok(move(board, out, 'boss1')).state)).toBe(2);
  });
});
