import { describe, expect, it } from 'vitest';
import { applyDrop, initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { bindModifiers, dropRoomModifiers, effectiveTask, roomDelta } from './modifiers.js';
import { DEFAULT_RULES } from './rules.js';
import type { DropTask, TaskModifier, TeamState } from './types.js';

const board = tinyBoard();
const rules = { taskModifiers: { pointsStep: 10, maxStack: 2 } };
const mod = (delta: number, target: TaskModifier['target'] = { room: 'a' }, source = 'curse-of-burden'): TaskModifier => ({ id: `m${delta}${JSON.stringify(target)}`, target, delta, source });
const withMods = (state: TeamState, ...mods: TaskModifier[]): TeamState => ({ ...state, taskModifiers: mods });
const ok = (r: { ok: boolean; state?: TeamState; reason?: string }): TeamState => { if (!r.ok) throw new Error(r.reason); return r.state!; };

describe('effectiveTask (sys-08)', () => {
  const bones: DropTask = { title: 'Bones', options: [[{ items: ['Bones'], count: 3 }]] };
  const multi: DropTask = { title: 'Either', options: [[{ items: ['A'], count: 1 }, { items: ['B'], count: 2 }], [{ items: ['C'], count: 5 }]] };
  const points: DropTask = { title: 'Zilyana', options: [[{ items: ['Hilt', 'Helmet'], count: 100, points: { Hilt: 100, Helmet: 50 } }]] };

  it('moves every requirement of every option by the delta, in steps; count requirements step by 1', () => {
    expect(effectiveTask(bones, withMods(initialState(board), mod(1)), 'a', rules).options).toEqual([[{ items: ['Bones'], count: 4 }]]);
    expect(effectiveTask(multi, withMods(initialState(board), mod(1)), 'a', rules).options).toEqual([[{ items: ['A'], count: 2 }, { items: ['B'], count: 3 }], [{ items: ['C'], count: 6 }]]);
    expect(effectiveTask(bones, withMods(initialState(board), mod(1, { room: 'b' })), 'a', rules)).toBe(bones); // another room's modifier: untouched (same object)
  });
  it('points requirements step by the lowest item value; nothing goes below one step', () => {
    expect(effectiveTask(points, withMods(initialState(board), mod(1)), 'a', rules).options[0]![0]!.count).toBe(150);
    expect(effectiveTask(points, withMods(initialState(board), mod(-1)), 'a', rules).options[0]![0]!.count).toBe(50);
    expect(effectiveTask(points, withMods(initialState(board), mod(-2)), 'a', rules).options[0]![0]!.count).toBe(50);
    const one: DropTask = { title: 'Dragon bones', options: [[{ items: ['Dragon bones'], count: 1 }]] };
    expect(effectiveTask(one, withMods(initialState(board), mod(-1)), 'a', rules).options[0]![0]!.count).toBe(1);
    const noValues: DropTask = { title: 'p', options: [[{ items: ['X'], count: 30, points: {} }]] };
    expect(effectiveTask(noValues, withMods(initialState(board), mod(1)), 'a', rules).options[0]![0]!.count).toBe(40); // falls back to rules.pointsStep
  });
  it('stacks up to maxStack in either direction; extra modifiers stay listed but add nothing', () => {
    const s = withMods(initialState(board), mod(1), { ...mod(1), id: 'x' }, { ...mod(1), id: 'y' });
    expect(roomDelta(s, 'a', rules)).toBe(2);
    expect(roomDelta(withMods(initialState(board), mod(-3)), 'a', rules)).toBe(-2);
    expect(effectiveTask(bones, s, 'a', rules).options[0]![0]!.count).toBe(5);
    expect(roomDelta(s, 'a', DEFAULT_RULES)).toBe(DEFAULT_RULES.taskModifiers.maxStack);
  });
});

describe('binding and dropping (sys-08)', () => {
  it("'next-monster' binds on arrival at the next uncompleted task room, not at a chest or a completed room; 'next-boss' waits for a boss room", () => {
    let s = withMods(initialState(board), mod(1, 'next-monster'), mod(1, 'next-boss'));
    s = ok(move(board, s, 'a')); // task room → the monster curse binds here, the boss one keeps floating
    expect(s.taskModifiers.map((m) => m.target)).toEqual([{ room: 'a' }, 'next-boss']);
    // leaving a cursed room without finishing drops its modifier
    s = ok(applyDrop(board, s, 'Goblin mail', 2));
    s = ok(move(board, s, 'chest'));
    expect(s.taskModifiers.map((m) => m.target)).toEqual(['next-boss']);
    // a completed room does not bind a new floating curse
    s = withMods(s, mod(1, 'next-monster'), mod(1, 'next-boss'));
    s = ok(move(board, s, 'a'));
    expect(s.taskModifiers.map((m) => m.target)).toEqual(['next-monster', 'next-boss']);
    s = ok(move(board, s, 'boss1'));
    expect(s.taskModifiers.map((m) => m.target)).toEqual(['next-monster', { room: 'boss1' }]);
    expect(bindModifiers(board, s, 'chest')).toBe(s); // a chest binds nothing
  });

  it('with +1 on "Goblin mail ×1", one drop leaves the room open and the second completes it, which drops the modifier', () => {
    let s = ok(move(board, withMods(initialState(board), mod(1, 'next-monster')), 'a'));
    s = ok(applyDrop(board, s, 'Goblin mail', 1, rules));
    expect(s.currentRoomDone).toBe(false);
    expect(s.completed).toEqual([]);
    s = ok(applyDrop(board, s, 'Goblin mail', 1, rules));
    expect(s.currentRoomDone).toBe(true);
    expect(s.completed).toEqual(['a']);
    expect(s.taskModifiers).toEqual([]);
    expect(dropRoomModifiers(s, 'a')).toBe(s);
  });
});
