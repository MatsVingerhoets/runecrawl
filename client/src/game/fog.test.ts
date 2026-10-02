import { describe, expect, it } from 'vitest';
import { blendFogField, contentAlpha, FOG, fogCells, fogField, veilAlpha, veilPieces, veilRects } from './fog';
import { domeMean, noiseTables, sample, T } from './fogNoise';
import { mazeLayout } from './mazeLayout';
import { CELL, CORRIDOR_H, CORRIDOR_V, FLOORS, GAP, PITCH, type Rect } from './roomKit';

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

describe('fog of war: five visibility states relative to the current room', () => {
  it('current = visible; unvisited N/E/S/W neighbours = adjacent; other known rooms = revealed; visited = discovered; unknown = hidden', () => {
    expect(at(3, 3).visibility).toBe('visible');
    expect(at(4, 3).visibility).toBe('adjacent');
    expect(at(3, 2).visibility).toBe('adjacent');
    expect(at(2, 3).visibility).toBe('discovered'); // the room we came from: a visited neighbour is discovered, not veiled
    expect(at(1, 3).visibility).toBe('discovered');
    expect(at(2, 2).visibility).toBe('revealed'); // known to the client, not entered, not next to the current room → darker veil, no mist (owner, 2026-09-29)
    expect(at(6, 6).visibility).toBe('revealed');
    expect(at(5, 5).visibility).toBe('hidden'); // nothing known there → mist
    expect(at(3, 4).visibility).toBe('hidden'); // empty position next to the current room: nothing there to veil
    expect(cells).toHaveLength(49);
    expect(cells.filter((c) => c.visibility === 'adjacent')).toHaveLength(2);
  });
  it('with the current room elsewhere (another labyrinth) every visited room is discovered, nothing is adjacent, known rooms are revealed', () => {
    const other = fogCells(layout, 'not-here');
    expect(other.filter((c) => c.visibility === 'visible' || c.visibility === 'adjacent')).toHaveLength(0);
    expect(other.filter((c) => c.visibility === 'discovered')).toHaveLength(3);
    expect(other.filter((c) => c.visibility === 'revealed')).toHaveLength(4);
  });
});

describe('fog of war: "next to you" means joined by a corridor', () => {
  it('a room beside the current one behind a wall is revealed, not adjacent', () => {
    const walled = mazeLayout('toa', 7, 7, [...rooms, { id: 'H', x: 3, y: 4, name: 'H' }], [...edges, { from: 'D', to: 'H' }], visited, []);
    const v = fogCells(walled, 'C');
    expect(v.find((c) => c.x === 3 && c.y === 4)!.visibility).toBe('revealed'); // south of C, no corridor C–H
    expect(v.find((c) => c.x === 4 && c.y === 3)!.visibility).toBe('adjacent'); // D, corridor C–D
  });
  it('shows content sprites only in rooms in view: current, next to you (corridor), discovered', () => {
    expect(['visible', 'adjacent', 'discovered'].map((v) => contentAlpha(v as never))).toEqual([1, 1, 1]);
    expect(contentAlpha('revealed')).toBe(0);
  });
  it('darkening / lightening a veil is slower than lifting it', () => {
    expect(FOG.veilChangeMs).toBeGreaterThan(FOG.adjacentToVisibleMs);
  });
});

describe('fog of war: admin reveal-all (every room counts as known, PixiBoard passes known = visited || revealAll)', () => {
  const all = mazeLayout('toa', 7, 7, rooms, edges, () => true, []);
  const revealed = fogCells(all, 'C');
  it('shows every room: current visible, the rest discovered, no veil; only empty positions stay under the mist', () => {
    expect(revealed.filter((c) => c.visibility === 'visible').map((c) => [c.x, c.y])).toEqual([[3, 3]]);
    expect(revealed.filter((c) => c.visibility === 'adjacent')).toHaveLength(0);
    expect(revealed.filter((c) => c.visibility === 'discovered')).toHaveLength(rooms.length - 1);
    expect(revealed.filter((c) => c.visibility === 'hidden')).toHaveLength(49 - rooms.length);
    expect(veilRects(revealed, all.corridors)).toHaveLength(0);
  });
});

describe('fog of war: veil geometry', () => {
  const overlaps = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const veil = veilRects(cells, layout.corridors);
  it('covers each adjacent and revealed room (its CELL square) and the near half of each corridor into it — never a bare gap', () => {
    expect(veil).toContainEqual({ x: 4 * PITCH, y: 3 * PITCH, w: CELL, h: CELL }); // D
    expect(veil).toContainEqual({ x: 3 * PITCH, y: 2 * PITCH, w: CELL, h: CELL }); // E
    expect(veil).toContainEqual({ x: 3 * PITCH + CELL + GAP / 2, y: 3 * PITCH + CORRIDOR_H.y, w: GAP / 2, h: CORRIDOR_H.h }); // C → D, D's half
    expect(veil).toContainEqual({ x: 3 * PITCH + CORRIDOR_V.x, y: 2 * PITCH + CELL, w: CORRIDOR_V.w, h: GAP / 2 }); // E → C, E's half
    expect(veil).toContainEqual({ x: 2 * PITCH, y: 2 * PITCH, w: CELL, h: CELL }); // F (revealed)
    expect(veil).toContainEqual({ x: 2 * PITCH + CORRIDOR_V.x, y: 2 * PITCH + CELL, w: CORRIDOR_V.w, h: GAP / 2 }); // F → B, F's half
    expect(veil).toContainEqual({ x: 6 * PITCH, y: 6 * PITCH, w: CELL, h: CELL }); // G (revealed, no corridor)
    expect(veil).toHaveLength(7);
    const room = (x: number, y: number) => ({ x: x * PITCH, y: y * PITCH, w: CELL, h: CELL });
    for (const c of cells) if (veilAlpha(c.visibility) === 0) for (const r of veil) expect(overlaps(r, room(c.x, c.y))).toBe(false);
  });
  it('is darker over revealed rooms than over the neighbours of the current room, and each piece knows its room', () => {
    expect(veilAlpha('revealed')).toBeGreaterThan(veilAlpha('adjacent'));
    expect(veilAlpha('visible') + veilAlpha('discovered') + veilAlpha('hidden')).toBe(0);
    const f = veilPieces(cells, layout.corridors).filter((p) => p.x === 2 && p.y === 2);
    expect(f).toHaveLength(2); // F's room + its corridor half
  });
});

describe('fog of war: one continuous mist mass (density field)', () => {
  const field = fogField(cells, 7, 7);
  const at = (px: number, py: number) => {
    const i = Math.floor((px - field.x0) / field.texel), j = Math.floor((py - field.y0) / field.texel);
    return field.data[j * field.w + i]!;
  };
  const centre = (x: number, y: number) => [x * PITCH + CELL / 2, y * PITCH + CELL / 2] as const;
  it('is dense inside the hidden region, gaps between hidden cells included — no seams at cell boundaries', () => {
    for (const [x, y] of [[5, 5], [6, 5], [5, 6], [0, 5]] as const) expect(at(...centre(x, y))).toBeGreaterThan(0.95);
    // a line across three hidden cells and the two gaps between them stays flat
    const row = Array.from({ length: 50 }, (_, k) => at(4 * PITCH + k * 10, 5 * PITCH + CELL / 2)); // (4,5) … (6,5), short of the grid edge
    expect(Math.max(...row) - Math.min(...row)).toBeLessThan(0.03);
  });
  it('never lies on a visible, adjacent, revealed or discovered room', () => {
    for (const c of cells) {
      if (c.visibility === 'hidden') continue;
      for (let py = 4; py < CELL; py += 8) for (let px = 4; px < CELL; px += 8) expect(at(c.x * PITCH + px, c.y * PITCH + py)).toBeLessThan(0.05);
    }
  });
  it('rounds the corners of the region, so the fog edge does not trace room shapes', () => {
    const side = at(-GAP / 2 + 4, 6 * PITCH + CELL / 2); // just inside the straight left side of the region
    const corner = at(-GAP / 2 + 4, -GAP / 2 + 4); // the same distance inside, at the region's corner
    expect(corner).toBeLessThan(side - 0.15); // the corner is cut round (below the outline), the side is not
  });
  it('leaves a corridor into a revealed room clear of mist (the veil darkens it instead)', () => {
    const x = 2 * PITCH + CELL / 2; // corridor B (2,3) → F (2,2), vertical, in the gap y 576 … 624
    for (let y = 2 * PITCH + CELL + 4; y < 3 * PITCH; y += 8) expect(at(x, y)).toBeLessThan(0.1);
  });
  it('blends two fields for the retreat / close-in transition', () => {
    const other = fogField(fogCells(layout, 'B'), 7, 7);
    const mid = blendFogField(field, other, 0.5);
    for (let n = 0; n < mid.data.length; n += 97) expect(mid.data[n]).toBeCloseTo((field.data[n]! + other.data[n]!) / 2, 5);
    expect(blendFogField(field, other, 1).data).toEqual(other.data);
  });
  it('keeps every parameter in the central config', () => {
    expect(FOG.veilOpacity).toBeGreaterThanOrEqual(0.55);
    expect(FOG.veilOpacity).toBeLessThanOrEqual(0.75);
    expect(FOG.revealedOpacity).toBeGreaterThan(FOG.veilOpacity);
    expect(FOG.revealedOpacity).toBeLessThan(1); // the room's shape must still show
    expect(FOG.hiddenToAdjacentMs).toBeGreaterThanOrEqual(300);
    expect(FOG.hiddenToAdjacentMs).toBeLessThanOrEqual(700);
    expect(FOG.adjacentToVisibleMs).toBeGreaterThanOrEqual(200);
    expect(FOG.adjacentToVisibleMs).toBeLessThanOrEqual(500);
    expect(FOG.cloudTones).toHaveLength(5);
  });
});

describe('fog of war: mist noise tables', () => {
  const tabs = noiseTables();
  it('tile seamlessly and stay in 0…1', () => {
    for (const t of tabs) {
      for (const [x, y] of [[3.5, 7.25], [100.1, 400.9], [511.5, 0.5]] as const) expect(sample(t, x + T, y - T)).toBeCloseTo(sample(t, x, y), 5);
      expect(Math.min(...t.subarray(0, 4096))).toBeGreaterThanOrEqual(0);
      expect(Math.max(...t.subarray(0, 4096))).toBeLessThanOrEqual(1);
    }
  });
  it('know the mean of the dome tables, so the edge bites in as much as it bulges out', () => {
    const m = domeMean.get(tabs[2]!)!;
    expect(m).toBeGreaterThan(0.3);
    expect(m).toBeLessThan(0.8);
  });
});

describe('fog of war on a shaped labyrinth (board-layouts-01): no cell and no mist outside the shape', () => {
  const U = ['###..###', '###..###', '###..###', '###..###', '########', '########', '########'];
  const inU = (x: number, y: number) => U[y]![x] === '#';
  const shaped = mazeLayout('tob', 8, 7, [{ id: 'S', x: 0, y: 0, kind: 'start' as const, name: 'Entrance' }], [], () => true, [], inU);
  const field = fogField(fogCells(shaped, 'S'), 8, 7);
  const density = (px: number, py: number) => field.data[Math.floor((py - field.y0) / field.texel) * field.w + Math.floor((px - field.x0) / field.texel)]!;
  it('lays out only the 48 positions of the U', () => {
    expect(shaped.cells).toHaveLength(48);
    expect(shaped.cells.some((c) => !inU(c.x, c.y))).toBe(false);
  });
  it('the gap between the arms stays clear, the unknown arms are deep in mist', () => {
    expect(density(3.5 * PITCH, 1 * PITCH + CELL / 2)).toBe(0); // between the arms
    expect(density(6 * PITCH + CELL / 2, 1 * PITCH + CELL / 2)).toBeGreaterThan(0.5); // the unknown right arm
  });
});

describe('fog of war: intel (sys-06)', () => {
  // A current (0,0); B (2,0) content revealed, not joined to A; C (1,1) exits only; D (2,1) kind only; E (0,1) a bare position
  const rooms = [
    { id: 'A', x: 0, y: 0, name: 'Entrance', kind: 'start' as const },
    { id: 'B', x: 2, y: 0, name: 'Skeletons: 5 Bones', kind: 'task' as const, enemy: 'enemy_skeleton_01', intel: { kind: true as const, content: true as const } },
    { id: 'C', x: 1, y: 1, name: '', intel: { exits: true as const } },
    { id: 'D', x: 2, y: 1, name: '', kind: 'chest' as const, intel: { kind: true as const } },
    { id: 'E', x: 0, y: 1, name: '' },
  ];
  const edges = [{ from: 'C', to: 'E' }, { from: 'C', to: 'D' }];
  const layout = mazeLayout('toa', 3, 2, rooms, edges, (id) => id === 'A', [...FLOORS, 'content_chest_01', 'enemy_skeleton_01']);
  const vis = new Map(fogCells(layout, 'A').map((c) => [`${c.x},${c.y}`, c.visibility]));
  const cell = (x: number, y: number) => layout.cells.find((c) => c.x === x && c.y === y)!;

  it('content and kind intel make a room SCOUTED (dark veil, content shown); exits-only and bare positions stay REVEALED', () => {
    expect(vis.get('2,0')).toBe('scouted');
    expect(vis.get('2,1')).toBe('scouted');
    expect(vis.get('1,1')).toBe('revealed');
    expect(vis.get('0,1')).toBe('revealed');
    expect(veilAlpha('scouted')).toBe(FOG.revealedOpacity);
    expect(contentAlpha('scouted')).toBe(1);
    expect(contentAlpha('revealed')).toBe(0);
  });

  it('the layout carries the intel state and draws only what was revealed', () => {
    expect(cell(2, 0)).toMatchObject({ intel: 'content', config: { type: 'task', enemy: 'enemy_skeleton_01', label: 'Skeletons: 5 Bones' } });
    expect(cell(2, 1)).toMatchObject({ intel: 'kind', config: { type: 'chest', sprite: 'content_chest_01', label: '' } });
    expect(cell(1, 1)).toMatchObject({ intel: 'exits', west: true, east: true, north: false, config: { type: 'empty' } });
    expect(cell(0, 1).intel).toBeUndefined();
    expect(cell(0, 1).config).toEqual({ type: 'empty', label: '' });
  });
});
