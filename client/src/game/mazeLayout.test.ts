import { describe, expect, it } from 'vitest';
import { FOG_DIM, mazeLayout } from './mazeLayout';
import { FLOORS, WEAR } from './roomKit';

// a 3×2 corner of a maze: A–B joined east-west, A–C joined north-south, D known but unlinked, E unknown (not in the view)
const rooms = [
  { id: 'A', x: 0, y: 0, name: 'Entrance', kind: 'start' as const },
  { id: 'B', x: 1, y: 0, name: 'Chest', kind: 'chest' as const, chest: { emptied: true } },
  { id: 'C', x: 0, y: 1, name: 'Skeletons: 5 Bones', enemy: 'enemy_skeleton_01' },
  { id: 'D', x: 1, y: 1, name: 'Zombies: 10 Fishing bait', enemy: 'enemy_zombie_01' },
];
const edges = [
  { from: 'A', to: 'B', door: { key: 'key:bronze', open: false } }, // locked → one gate, on B's threshold (B is the room behind the door)
  { from: 'C', to: 'A' }, // direction does not matter for the layout
];
const AVAILABLE = [...FLOORS, ...WEAR.map((d) => d.name), 'content_entrance_01', 'content_chest_01', 'content_chest_open_01', 'enemy_skeleton_01'];
const visited = (id: string) => id === 'A' || id === 'B';

describe('mazeLayout', () => {
  const layout = mazeLayout('toa', 3, 2, rooms, edges, visited, AVAILABLE);
  const cell = (x: number, y: number) => layout.cells.find((c) => c.x === x && c.y === y)!;

  it('produces one cell per grid position with the owner\'s room data', () => {
    expect(layout.cells).toHaveLength(6);
    expect(cell(0, 0)).toMatchObject({ id: 'A', state: 'visited', north: false, east: true, south: true, west: false });
    expect(cell(1, 0)).toMatchObject({ id: 'B', state: 'visited', west: true, east: false, south: false });
    expect(cell(0, 1)).toMatchObject({ id: 'C', state: 'known', north: true, east: false });
    expect(cell(1, 1)).toMatchObject({ id: 'D', state: 'known', north: false, west: false });
    expect(FLOORS).toContain(cell(0, 0).floorVariant);
    for (const c of layout.cells) expect(['clean', 'worn', 'weathered']).toContain(c.level);
  });

  it('resolves each room\'s content config (type, sprites per lane, label, marker) and its sprite parts', () => {
    expect(cell(0, 0).config).toEqual({ type: 'entrance', sprite: 'content_entrance_01', enemy: undefined, reward: undefined, label: 'Entrance', marker: undefined });
    expect(cell(0, 0).content.map((p) => p.name)).toEqual(['content_entrance_01']);
    expect(cell(1, 0).config).toMatchObject({ type: 'chest', sprite: 'content_chest_open_01', label: 'Chest' });
    expect(cell(0, 1).config).toMatchObject({ type: 'task', enemy: 'enemy_skeleton_01', label: 'Skeletons: 5 Bones', marker: 'unknown' }); // known, not visited
    expect(cell(0, 1).content.map((p) => p.name)).toEqual(['enemy_skeleton_01']);
    expect(cell(1, 1).config).toMatchObject({ type: 'task', enemy: undefined, label: 'Zombies: 10 Fishing bait' }); // no zombie art yet → label only
    expect(cell(1, 1).content).toEqual([]);
    for (const c of layout.cells) for (const p of c.content) expect(p.layer).toBe('content');
  });

  it('keeps unknown positions as closed silhouettes without wear or content', () => {
    expect(cell(2, 0)).toMatchObject({ id: undefined, state: 'unknown', north: false, east: false, south: false, west: false, overlays: [], content: [], config: { type: 'empty', label: '' } });
    expect(cell(2, 0).key).toBe('toa:2,0');
    expect(FOG_DIM.unknown).toBeLessThan(FOG_DIM.known);
  });

  it('puts ONE closed gate on a locked edge — in the doorway of the room behind the door (`to`), facing `from` — and nowhere else', () => {
    expect(cell(0, 0).gates).toEqual({ north: false, east: false, south: false, west: false }); // A (from): no gate on its side
    expect(cell(1, 0).gates).toEqual({ north: false, east: false, south: false, west: 'closed' }); // B (to): the gate in its west doorway
    expect(cell(0, 1).gates).toEqual({ north: false, east: false, south: false, west: false });
    const unlocked = mazeLayout('toa', 3, 2, rooms, [{ from: 'A', to: 'B', door: { open: true } }], visited, AVAILABLE);
    expect(unlocked.cells.find((c) => c.id === 'B')!.gates!.west).toBe('open'); // unlocked: the raised gate, still on B's threshold
    expect(unlocked.cells.find((c) => c.id === 'A')!.gates!.east).toBe(false);
    expect(mazeLayout('toa', 3, 2, rooms, [{ from: 'A', to: 'B' }], visited, AVAILABLE).cells.find((c) => c.id === 'B')!.gates!.west).toBe(false); // no door: no gate
  });

  it('draws a corridor for every connected pair and nothing in the other gaps', () => {
    expect(layout.corridors.map((c) => `${c.from}-${c.to}:${c.dir}`).sort()).toEqual(['A-B:h', 'A-C:v']);
    const ab = layout.corridors.find((c) => c.to === 'B')!;
    expect(ab).toMatchObject({ x: 0, y: 0, state: 'visited' });
    expect(ab.parts.map((p) => p.layer)).toEqual(expect.arrayContaining(['corridor', 'transition']));
    const ac = layout.corridors.find((c) => c.to === 'C')!;
    expect(ac.state).toBe('visited'); // the brighter of visited A and known C
  });

  it('opens a side only from a known room, and only when the client knows the edge', () => {
    const noEdges = mazeLayout('toa', 3, 2, rooms, [], visited, AVAILABLE);
    expect(noEdges.corridors).toEqual([]);
    for (const c of noEdges.cells) expect(c.north || c.east || c.south || c.west).toBe(false);
    const nobodyVisited = mazeLayout('toa', 3, 2, rooms, edges, () => false, AVAILABLE);
    expect(nobodyVisited.corridors.every((c) => c.state === 'known')).toBe(true);
  });

  it('is stable and picks only art that exists', () => {
    const again = mazeLayout('toa', 3, 2, rooms, edges, visited, AVAILABLE);
    expect(again).toEqual(layout);
    const bare = mazeLayout('toa', 3, 2, rooms, edges, visited, ['floor_base_02']);
    for (const c of bare.cells) { expect(c.floorVariant).toBe('floor_base_02'); expect(c.overlays).toEqual([]); }
  });
});
