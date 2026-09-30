import { describe, expect, it } from 'vitest';
import { inShape, simpleTask, validateBoard } from '@runecrawl/shared';
import { gridBoard, gridLabyrinth, TELEPORT_FAR_SHARE, type GridSpec } from './grid.js';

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

describe('boss teleport placement (boss-teleport-02)', () => {
  const walk = (rooms: { id: string }[], edges: { from: string; to: string; door?: unknown; teleport?: boolean }[], from: string) => {
    const d = new Map([[from, 0]]);
    const q = [from];
    while (q.length) {
      const c = q.shift()!;
      for (const e of edges) {
        if (e.door || e.teleport) continue;
        const n = e.from === c ? e.to : e.to === c ? e.from : null;
        if (n && !d.has(n)) { d.set(n, d.get(c)! + 1); q.push(n); }
      }
    }
    return d;
  };
  it('one teleport room per labyrinth, in the farthest ~25 % by walking distance without keys; its teleport is the only way to the boss (many seeds, any corner)', () => {
    const rows = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const start = [{ x: 0, y: 0 }, { x: 7, y: 0 }, { x: 0, y: 7 }, { x: 7, y: 7 }][seed % 4]!;
      const { labyrinth, rooms, edges } = gridLabyrinth(spec({ seed, start }));
      const tps = rooms.filter((r) => r.kind === 'teleport');
      expect(tps).toHaveLength(1);
      const dist = walk(rooms, edges, labyrinth.entry);
      const cells = [...dist.values()].sort((a, b) => b - a);
      const cutoff = cells[Math.round(cells.length * TELEPORT_FAR_SHARE) - 1]!;
      expect(dist.get(tps[0]!.id)).toBeGreaterThanOrEqual(cutoff);
      expect(edges.filter((e) => e.to === labyrinth.boss || e.from === labyrinth.boss)).toEqual([{ from: tps[0]!.id, to: labyrinth.boss, teleport: true }]);
      rows.add(tps[0]!.y);
    }
    expect(rows.size).toBeGreaterThan(3); // not always the same spot
  });
});
