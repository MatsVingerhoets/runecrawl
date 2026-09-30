import { describe, expect, it } from 'vitest';
import { inShape, simpleTask, validateBoard } from '@runecrawl/shared';
import { gridBoard, gridLabyrinth, type GridSpec } from './grid.js';

const L = ['####....', '####....', '####....', '####....', '########', '########', '########', '########'];
const U = ['###..###', '###..###', '###..###', '###..###', '########', '########', '########'];
const spec = (over: Partial<GridSpec>): GridSpec => ({
  id: 'lab', name: 'Lab', cols: 8, rows: 8, seed: 1, loops: 5, tasks: [simpleTask('Rats: Bones', 'Bones')], chests: [['key:bronze'], ['shield']], doorKeys: ['key:bronze'],
  boss: { name: 'Boss', task: simpleTask('Boss: Bones', 'Bones') }, ...over,
});

describe('shaped grid labyrinths (board-layouts-01)', () => {
  for (const [name, mask, rows] of [['L', L, 8], ['U', U, 7]] as const) {
    it(`${name}: every room lies on the shape, every shape position has a room, the board validates (many seeds)`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const s = spec({ mask: [...mask], rows, seed });
        const { labyrinth, rooms } = gridLabyrinth(s);
        const cells = rooms.filter((r) => r.kind !== 'boss');
        expect(cells.every((r) => inShape(labyrinth.grid!, r.x!, r.y!))).toBe(true);
        expect(cells.length).toBe(mask.join('').split('#').length - 1);
        expect(validateBoard(gridBoard('b', 'B', [s]))).toEqual({ ok: true, problems: [] });
      }
    });
  }
  it('rejects a shape without the start, or one that falls apart', () => {
    expect(() => gridLabyrinth(spec({ mask: ['.#######', ...L.slice(1)] }))).toThrow(/start/);
    expect(() => gridLabyrinth(spec({ mask: ['####....', '####....', '........', '########', '########', '########', '########', '########'] }))).toThrow(/not connected/);
  });
  it('starts in any corner: the entrance is there and every room is reachable from it', () => {
    for (const start of [{ x: 7, y: 0 }, { x: 0, y: 7 }, { x: 7, y: 7 }]) {
      const s = spec({ start });
      const { labyrinth, rooms } = gridLabyrinth(s);
      const entry = rooms.find((r) => r.id === labyrinth.entry)!;
      expect([entry.kind, entry.x, entry.y]).toEqual(['start', start.x, start.y]);
      expect(rooms.filter((r) => r.kind === 'start')).toHaveLength(1);
      expect(validateBoard(gridBoard('b', 'B', [s]))).toEqual({ ok: true, problems: [] });
    }
  });
  it('without a mask it is the full rectangle, unchanged', () => {
    const { labyrinth, rooms } = gridLabyrinth(spec({ cols: 7, rows: 7 }));
    expect(labyrinth.grid).toEqual({ cols: 7, rows: 7 });
    expect(rooms.length).toBe(50);
  });
});
