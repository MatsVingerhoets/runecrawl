/**
 * Room kit assembler (room-kit ticket 8; geometry from art/ROOM-KIT.md).
 *
 * A cell is never a painted whole: it is a floor variant, four wall strips, four corner blocks and
 * one door piece per connected side, each an atlas frame placed at a fixed offset. This module is
 * pure (no Pixi) so the layout is unit-tested; the renderer turns the parts into sprites.
 * All sizes are screen px (the atlas frames are authored at half size and upscaled ×2).
 */
import wearOverlays from './wearOverlays.json';

export const CELL = 160;
export const WALL_TOP = 24; // the decorative top band
export const WALL = 16; // left / right / bottom strips
export const DOOR = 48; // doorway width along its wall
export const GAP = 48; // corridor gap between cells (corridor-kit); grid pitch = CELL + GAP
export const PITCH = CELL + GAP;

/** The playable floor inside the walls. */
export const FLOOR_RECT = { x: WALL, y: WALL_TOP, w: CELL - 2 * WALL, h: CELL - WALL_TOP - WALL } as const;
/** Door offsets: centred on the top/bottom strip and on the side strips. */
export const DOOR_X = (CELL - DOOR) / 2; // 56
export const DOOR_Y = WALL_TOP + (FLOOR_RECT.h - DOOR) / 2; // 60

export const FLOORS = ['floor_base_01', 'floor_base_02', 'floor_base_03'] as const;

export interface RoomSpec {
  north: boolean;
  east: boolean;
  south: boolean;
  west: boolean;
  floorVariant: string;
}

export type PartLayer = 'floor' | 'wall' | 'corner' | 'door' | 'corridor' | 'transition' | 'overlay';

export interface Part {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  layer: PartLayer;
}

/** FNV-1a: a stable per-room number so a room keeps its variant across renders. */
export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  // FNV's low bits are weak for near-identical keys (every "toa:room-N:corner" came out ≡ 0 mod 4), so finish with a murmur3 mix
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

/** The floor variant a room gets from the ones that exist (ticket 10 owns the full placement rules). */
export function floorVariantFor(key: string, available: readonly string[] = FLOORS): string | undefined {
  return available.length ? available[hash(key) % available.length] : undefined;
}

/** The parts of one cell in z-order: floor, walls, corners, doors. Offsets are relative to the cell origin. */
export function roomParts(spec: RoomSpec): Part[] {
  const parts: Part[] = [
    { name: spec.floorVariant, x: FLOOR_RECT.x, y: FLOOR_RECT.y, w: 128, h: 128, layer: 'floor' },
    { name: 'wall_top_01', x: WALL, y: 0, w: CELL - 2 * WALL, h: WALL_TOP, layer: 'wall' },
    { name: 'wall_left_01', x: 0, y: WALL_TOP, w: WALL, h: FLOOR_RECT.h, layer: 'wall' },
    { name: 'wall_right_01', x: CELL - WALL, y: WALL_TOP, w: WALL, h: FLOOR_RECT.h, layer: 'wall' },
    { name: 'wall_bottom_01', x: WALL, y: CELL - WALL, w: CELL - 2 * WALL, h: WALL, layer: 'wall' },
    { name: 'corner_tl_01', x: 0, y: 0, w: WALL, h: WALL_TOP, layer: 'corner' },
    { name: 'corner_tr_01', x: CELL - WALL, y: 0, w: WALL, h: WALL_TOP, layer: 'corner' },
    { name: 'corner_bl_01', x: 0, y: CELL - WALL, w: WALL, h: WALL, layer: 'corner' },
    { name: 'corner_br_01', x: CELL - WALL, y: CELL - WALL, w: WALL, h: WALL, layer: 'corner' },
  ];
  if (spec.north) parts.push({ name: 'door_top_01', x: DOOR_X, y: 0, w: DOOR, h: WALL_TOP, layer: 'door' });
  if (spec.south) parts.push({ name: 'door_bottom_01', x: DOOR_X, y: CELL - WALL, w: DOOR, h: WALL, layer: 'door' });
  if (spec.west) parts.push({ name: 'door_left_01', x: 0, y: DOOR_Y, w: WALL, h: DOOR, layer: 'door' });
  if (spec.east) parts.push({ name: 'door_right_01', x: CELL - WALL, y: DOOR_Y, w: WALL, h: DOOR, layer: 'door' });
  return parts;
}

/** Corridor geometry (art/ROOM-KIT.md, Corridors): 80 across = 18 wall + 44 floor + 18 wall, matching the door passage. */
export const CORRIDOR_ACROSS = 80;
export const CORRIDOR_WALL = 18;
export const CORRIDOR_FLOOR = CORRIDOR_ACROSS - 2 * CORRIDOR_WALL; // 44 = DOOR − the two 2px jambs
/** Where a corridor sits, relative to the origin of the room on its west (horizontal) or north (vertical) side. */
export const CORRIDOR_H = { x: CELL, y: DOOR_Y + 2 - CORRIDOR_WALL, w: GAP, h: CORRIDOR_ACROSS } as const; // y 44
export const CORRIDOR_V = { x: DOOR_X + 2 - CORRIDOR_WALL, y: CELL, w: CORRIDOR_ACROSS, h: GAP } as const; // x 40

/**
 * The parts of the corridor joining a room to its east ('h') or south ('v') neighbour, in z-order,
 * relative to that room's origin: the base, then the two transition end blocks over its ends.
 */
export function corridorParts(dir: 'h' | 'v'): Part[] {
  const t = WALL; // a transition is one wall thickness long
  if (dir === 'h') {
    const c = CORRIDOR_H;
    return [
      { name: 'corridor_horizontal_01', ...c, layer: 'corridor' },
      { name: 'corridor_transition_left_01', x: c.x, y: c.y, w: t, h: c.h, layer: 'transition' },
      { name: 'corridor_transition_right_01', x: c.x + c.w - t, y: c.y, w: t, h: c.h, layer: 'transition' },
    ];
  }
  const c = CORRIDOR_V;
  return [
    { name: 'corridor_vertical_01', ...c, layer: 'corridor' },
    { name: 'corridor_transition_top_01', x: c.x, y: c.y, w: c.w, h: t, layer: 'transition' },
    { name: 'corridor_transition_bottom_01', x: c.x, y: c.y + c.h - t, w: c.w, h: t, layer: 'transition' },
  ];
}

// ---------------------------------------------------------------------------------------------
// Wear overlays (room-kit tickets 9–10). Owner's rules: three categories — wallDamage, floorDamage,
// cornerDamage — and per room 0–1 of each, a quarter of the rooms bare, never in the middle 60% of
// the floor, never over a doorway, never two overlays overlapping, small and sparse. The set itself
// (names, categories, placement families, sizes) is generated into wearOverlays.json by
// scripts/wear-overlays.mjs; the slot families below turn a family + size into candidate rectangles.

/** The centre of the floor that always stays clear (60% of the floor rect). */
export const CLEAR_RECT = { x: FLOOR_RECT.x + Math.round(FLOOR_RECT.w * 0.2), y: FLOOR_RECT.y + Math.round(FLOOR_RECT.h * 0.2), w: Math.round(FLOOR_RECT.w * 0.6), h: Math.round(FLOOR_RECT.h * 0.6) } as const; // x 42–118, y 48–120

export type WearCategory = 'wall' | 'floor' | 'corner';
/** Where an overlay may go: side wall columns, the top ledge / bottom band, the carved border, any wall, the floor's edge band, a floor corner, along the foot of a wall (horizontal / vertical strip). */
export type WearPlace = 'side' | 'band' | 'border' | 'anyWall' | 'floorEdge' | 'corner' | 'footH' | 'footV';
export interface WearDef { name: string; category: WearCategory; place: WearPlace; w: number; h: number }

export const WEAR: readonly WearDef[] = wearOverlays as WearDef[];
export const wallDamage = WEAR.filter((d) => d.category === 'wall');
export const floorDamage = WEAR.filter((d) => d.category === 'floor');
export const cornerDamage = WEAR.filter((d) => d.category === 'corner');

interface Slot { x: number; y: number }
const M = 2; // margin inside a band
const DOOR_TOP = DOOR_Y, DOOR_BOTTOM = DOOR_Y + DOOR; // the side columns' door band (y)
const DOOR_L = DOOR_X, DOOR_R = DOOR_X + DOOR; // the top/bottom strips' door band (x)
const range = (from: number, to: number, step: number) => { const out: number[] = []; for (let v = from; v <= to; v += step) out.push(v); return out; };

/** Candidate positions for an overlay of (w,h) in a placement family. Every slot avoids the doorways and the clear centre by construction. */
export function slotsFor(place: WearPlace, w: number, h: number): Slot[] {
  const xs = [WALL, CELL - WALL - w]; // the two side columns (x for something w wide, 2px in from the edge)
  const sideXs = [M, CELL - M - w];
  const ys: Slot[] = [];
  switch (place) {
    case 'side': // side wall columns, above and below the door band
      for (const x of sideXs) for (const y of [...range(WALL_TOP + M, DOOR_TOP - M - h, 8), ...range(DOOR_BOTTOM + M, CELL - WALL - M - h, 8)]) ys.push({ x, y });
      return ys;
    case 'band': { // the top ledge (under the border) and the bottom band, beside the door
      const bandXs = [...range(WALL + M, DOOR_L - M - w, 10), ...range(DOOR_R + M, CELL - WALL - M - w, 10)];
      for (const x of bandXs) { ys.push({ x, y: WALL_TOP - h }); ys.push({ x, y: CELL - WALL + M }); }
      return ys;
    }
    case 'border': // the carved border row of the top strip, beside the door
      for (const x of [...range(WALL + M, DOOR_L - M - w, 10), ...range(DOOR_R + M, CELL - WALL - M - w, 10)]) ys.push({ x, y: 0 });
      return ys;
    case 'anyWall':
      return [...slotsFor('side', w, h), ...slotsFor('band', w, h)];
    case 'floorEdge': { // the floor's edge band outside the clear centre
      const L = FLOOR_RECT.x + M, R = FLOOR_RECT.x + FLOOR_RECT.w - M, T = FLOOR_RECT.y + M, B = FLOOR_RECT.y + FLOOR_RECT.h - M;
      const c = CLEAR_RECT;
      for (const x of range(L, R - w, 12)) { if (T + h <= c.y) ys.push({ x, y: T }); if (B - h >= c.y + c.h) ys.push({ x, y: B - h }); }
      for (const y of range(T, B - h, 12)) { if (L + w <= c.x) ys.push({ x: L, y }); if (R - w >= c.x + c.w) ys.push({ x: R - w, y }); }
      return ys;
    }
    case 'corner': { // the four floor corners, right against the walls' base lines
      const L = FLOOR_RECT.x, R = FLOOR_RECT.x + FLOOR_RECT.w - w, T = FLOOR_RECT.y, B = FLOOR_RECT.y + FLOOR_RECT.h - h;
      return [{ x: L, y: B }, { x: R, y: B }, { x: L, y: T }, { x: R, y: T }];
    }
    case 'footH': { // along the bottom / top wall inside the floor
      const T = FLOOR_RECT.y + 1, B = FLOOR_RECT.y + FLOOR_RECT.h - 1 - h;
      for (const x of range(FLOOR_RECT.x + M, FLOOR_RECT.x + FLOOR_RECT.w - M - w, 16)) { ys.push({ x, y: B }); ys.push({ x, y: T }); }
      return ys;
    }
    case 'footV': { // along the left / right wall inside the floor
      for (const y of range(FLOOR_RECT.y + M, FLOOR_RECT.y + FLOOR_RECT.h - M - h, 16)) { ys.push({ x: FLOOR_RECT.x + 1, y }); ys.push({ x: FLOOR_RECT.x + FLOOR_RECT.w - 1 - w, y }); }
      return ys;
    }
  }
  return xs.map((x) => ({ x, y: 0 }));
}

type R = { x: number; y: number; w: number; h: number };
const overlaps = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
const DOOR_RECTS: R[] = roomParts({ north: true, east: true, south: true, west: true, floorVariant: '' }).filter((p) => p.layer === 'door');

/** One overlay of a category for a room: the def from the hash, then the first of its slots (from the hash) that hits nothing already placed, the centre or a door. */
function pickOne(defs: readonly WearDef[], available: readonly string[], h: number, placed: Part[]): Part | undefined {
  const have = defs.filter((d) => available.includes(d.name));
  if (!have.length) return undefined;
  const def = have[h % have.length]!;
  const slots = slotsFor(def.place, def.w, def.h);
  for (let i = 0; i < slots.length; i++) {
    const s = slots[((h >>> 8) + i) % slots.length]!;
    const p: Part = { name: def.name, x: s.x, y: s.y, w: def.w, h: def.h, layer: 'overlay' };
    if (overlaps(p, CLEAR_RECT) || DOOR_RECTS.some((d) => overlaps(p, d)) || placed.some((q) => overlaps(p, q))) continue;
    return p;
  }
  return undefined;
}

/**
 * The wear overlays of one room, from stable hashes of its key: 0–1 wallDamage + 0–1 cornerDamage +
 * 0–1 floorDamage, 25% of rooms bare, centre clear, doors clear, no overlaps. `available` = names that exist in the atlas.
 */
export function overlayParts(key: string, available: readonly string[]): Part[] {
  if (hash(key + ':wear') % 4 === 0) return [];
  const parts: Part[] = [];
  for (const [defs, tag] of [[wallDamage, 'wall'], [cornerDamage, 'corner'], [floorDamage, 'floor']] as const) {
    const h = hash(`${key}:${tag}`);
    if (h & 1) continue; // 50%: this category stays clean
    const p = pickOne(defs, available, h >>> 1, parts);
    if (p) parts.push(p);
  }
  return parts;
}
