import { describe, expect, it } from 'vitest';
import { FOG, fogCells, fogRects, visibilityOf } from './fog';
import { mazeLayout } from './mazeLayout';
import { CELL, GAP, PITCH } from './roomKit';

const rooms = [
  { id: 'A', x: 3, y: 3, kind: 'start' as const, name: 'Entrance' },
  { id: 'B', x: 4, y: 3, name: 'Skeletons: 5 Bones' },
];
const layout = mazeLayout('toa', 7, 7, rooms, [{ from: 'A', to: 'B' }], (id) => id === 'A', []);

describe('fog of war: visibility model', () => {
  it('maps the layout states onto the three visibilities', () => {
    expect(visibilityOf('unknown')).toBe('undiscovered');
    expect(visibilityOf('visited')).toBe('discovered');
    expect(visibilityOf('known')).toBe('known');
  });
  it('lists one cell per grid position with discovered = not undiscovered', () => {
    const cells = fogCells(layout);
    expect(cells).toHaveLength(49);
    expect(cells.find((c) => c.x === 3 && c.y === 3)).toEqual({ x: 3, y: 3, discovered: true, visibility: 'discovered' });
    expect(cells.find((c) => c.x === 4 && c.y === 3)).toEqual({ x: 4, y: 3, discovered: true, visibility: 'known' }); // adjacent, not visited: visible, no fog
    expect(cells.filter((c) => !c.discovered)).toHaveLength(47);
  });
});

describe('fog of war: cover geometry', () => {
  const cells = fogCells(layout);
  const rects = fogRects(cells);
  const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  it('covers every undiscovered cell and never a discovered or known one', () => {
    expect(rects).toHaveLength(47);
    for (const c of cells.filter((c) => c.discovered)) {
      const cell = { x: c.x * PITCH, y: c.y * PITCH, w: CELL, h: CELL };
      for (const r of rects) expect(overlaps(r, cell)).toBe(false);
    }
  });
  it('merges adjacent undiscovered cells (no gap between their covers) and stops mid-gap toward a discovered cell', () => {
    const at = (x: number, y: number) => rects.find((r) => r.x === x * PITCH - GAP / 2 && r.y === y * PITCH - GAP / 2)!;
    expect(at(0, 0).x + at(0, 0).w).toBe(at(1, 0).x); // seamless
    expect(at(2, 3).x + at(2, 3).w).toBe(3 * PITCH - GAP / 2); // ends in the middle of the gap before the discovered cell
  });
  it('keeps every parameter in the central config', () => {
    expect(FOG.opacity).toBeGreaterThan(0.9);
    expect(FOG.revealMs).toBeGreaterThanOrEqual(300);
    expect(FOG.revealMs).toBeLessThanOrEqual(800);
  });
});
