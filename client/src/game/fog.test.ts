import { describe, expect, it } from 'vitest';
import { cloudRects, FOG, fogCells, veilRects } from './fog';
import { mazeLayout } from './mazeLayout';
import { CELL, GAP, PITCH } from './roomKit';

// a path A(1,3) → B(2,3) → C(3,3) all visited, C current; D(4,3) and E(3,2) known neighbours of C; F(2,2) a known
// neighbour of B (not adjacent to C); G(6,6) known, far away
const rooms = [
  { id: 'A', x: 1, y: 3, kind: 'start' as const, name: 'Entrance' },
  { id: 'B', x: 2, y: 3, name: 'B' },
  { id: 'C', x: 3, y: 3, name: 'C' },
  { id: 'D', x: 4, y: 3, name: 'D' },
  { id: 'E', x: 3, y: 2, name: 'E' },
  { id: 'F', x: 2, y: 2, name: 'F' },
  { id: 'G', x: 6, y: 6, name: 'G' },
];
const edges = [{ from: 'A', to: 'B' }, { from: 'B', to: 'C' }, { from: 'C', to: 'D' }, { from: 'C', to: 'E' }, { from: 'B', to: 'F' }];
const visited = (id: string) => ['A', 'B', 'C'].includes(id);
const layout = mazeLayout('toa', 7, 7, rooms, edges, visited, []);
const cells = fogCells(layout, 'C');
const at = (x: number, y: number) => cells.find((c) => c.x === x && c.y === y)!;

describe('fog of war v2: four visibility states relative to the current room', () => {
  it('current = visible; its unvisited N/E/S/W neighbours = adjacent; visited rooms = discovered; the rest = hidden', () => {
    expect(at(3, 3).visibility).toBe('visible');
    expect(at(4, 3).visibility).toBe('adjacent');
    expect(at(3, 2).visibility).toBe('adjacent');
    expect(at(2, 3).visibility).toBe('discovered'); // the room we came from: a visited neighbour is discovered, not veiled
    expect(at(1, 3).visibility).toBe('discovered');
    expect(at(2, 2).visibility).toBe('hidden'); // known to the client, but not adjacent to the current room → clouds
    expect(at(6, 6).visibility).toBe('hidden');
    expect(at(3, 4).visibility).toBe('hidden'); // empty position next to the current room: nothing there to veil
    expect(cells).toHaveLength(49);
    expect(cells.filter((c) => c.visibility === 'adjacent')).toHaveLength(2);
  });
  it('with the current room elsewhere (another labyrinth) every visited room is discovered and nothing is adjacent', () => {
    const other = fogCells(layout, 'not-here');
    expect(other.filter((c) => c.visibility === 'visible' || c.visibility === 'adjacent')).toHaveLength(0);
    expect(other.filter((c) => c.visibility === 'discovered')).toHaveLength(3);
  });
});

describe('fog of war v2: cover geometry', () => {
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const cellRect = (x: number, y: number) => ({ x: x * PITCH, y: y * PITCH, w: CELL, h: CELL });
  it('clouds cover every hidden cell and never a visible, adjacent or discovered one', () => {
    const clouds = cloudRects(cells);
    expect(clouds).toHaveLength(cells.filter((c) => c.visibility === 'hidden').length);
    for (const c of cells) if (c.visibility !== 'hidden') for (const r of clouds) expect(overlaps(r, cellRect(c.x, c.y))).toBe(false);
  });
  it('the veil covers exactly the adjacent cells (+ the near half of their corridors), and clouds swallow the far half of a corridor into a hidden room', () => {
    const veil = veilRects(cells);
    expect(veil).toHaveLength(2);
    expect(veil.find((r) => r.x === 4 * PITCH - GAP / 2 && r.y === 3 * PITCH - GAP / 2)).toBeTruthy();
    const corridorBF = { x: 2 * PITCH + 40, y: 2 * PITCH + CELL, w: 80, h: GAP }; // vertical corridor from B (2,3) up to F (2,2)
    const hiddenF = cloudRects(cells).find((r) => r.x === 2 * PITCH - GAP / 2 && r.y === 2 * PITCH - GAP / 2)!;
    expect(overlaps(hiddenF, corridorBF)).toBe(true); // far half hidden
    expect(hiddenF.y + hiddenF.h).toBe(2 * PITCH + CELL + GAP / 2); // …only up to the middle of the gap
  });
  it('adjacent cloud covers merge seamlessly', () => {
    const clouds = cloudRects(cells);
    const c00 = clouds.find((r) => r.x === -GAP / 2 && r.y === -GAP / 2)!, c10 = clouds.find((r) => r.x === PITCH - GAP / 2 && r.y === -GAP / 2)!;
    expect(c00.x + c00.w).toBe(c10.x);
  });
  it('keeps every parameter in the central config', () => {
    expect(FOG.veilOpacity).toBeGreaterThanOrEqual(0.55);
    expect(FOG.veilOpacity).toBeLessThanOrEqual(0.75);
    expect(FOG.hiddenToAdjacentMs).toBeGreaterThanOrEqual(300);
    expect(FOG.hiddenToAdjacentMs).toBeLessThanOrEqual(700);
    expect(FOG.adjacentToVisibleMs).toBeGreaterThanOrEqual(200);
    expect(FOG.adjacentToVisibleMs).toBeLessThanOrEqual(500);
  });
});
