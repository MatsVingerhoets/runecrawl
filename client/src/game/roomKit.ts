/**
 * Room kit assembler (room-kit ticket 8; geometry from art/ROOM-KIT.md).
 *
 * A cell is never a painted whole: it is a floor variant, four wall strips, four corner blocks and
 * one door piece per connected side, each an atlas frame placed at a fixed offset. This module is
 * pure (no Pixi) so the layout is unit-tested; the renderer turns the parts into sprites.
 * All sizes are screen px (the atlas frames are authored at half size and upscaled ×2).
 */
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
// Wear overlays (room-kit tickets 9–10). Placement rules (owner): per room 0–1 wall, 0–1 corner and
// 0–1 floor overlay, a quarter of the rooms bare, never in the middle 60% of the floor, never over a
// doorway, never two overlays overlapping. Slots are fixed rectangles that satisfy this by construction.

/** The centre of the floor that always stays clear (60% of the floor rect). */
export const CLEAR_RECT = { x: FLOOR_RECT.x + FLOOR_RECT.w * 0.2, y: FLOOR_RECT.y + FLOOR_RECT.h * 0.2, w: FLOOR_RECT.w * 0.6, h: FLOOR_RECT.h * 0.6 } as const;

interface Slot { x: number; y: number }
interface OverlayDef { name: string; w: number; h: number; slots: Slot[] }

/** Wall wear: on the side columns above/below the door band, or on the top ledge / bottom band beside the door. */
const WALL_OVERLAYS: OverlayDef[] = [
  { name: 'overlay_wall_crack_01', w: 12, h: 28, slots: [{ x: 2, y: 28 }, { x: 2, y: 110 }, { x: CELL - 14, y: 28 }, { x: CELL - 14, y: 110 }] },
  { name: 'overlay_wall_crack_02', w: 28, h: 10, slots: [{ x: 20, y: 14 }, { x: 108, y: 14 }, { x: 20, y: 146 }, { x: 108, y: 146 }] },
  { name: 'overlay_wall_chip_01', w: 12, h: 12, slots: [{ x: 2, y: 30 }, { x: CELL - 14, y: 30 }, { x: 2, y: 126 }, { x: CELL - 14, y: 126 }] },
  { name: 'overlay_hiero_fade_01', w: 28, h: 14, slots: [{ x: 20, y: 0 }, { x: 108, y: 0 }] },
];
/** Corner wear: at the foot of the wall in a bottom floor corner. */
const CORNER_OVERLAYS: OverlayDef[] = [{ name: 'overlay_corner_rubble_01', w: 26, h: 22, slots: [{ x: 15, y: 120 }, { x: CELL - 41, y: 120 }] }];
/** Floor wear: in the floor's edge band (outside the clear centre). Slot index = the corner it sits in (BL, BR, TL, TR). */
const FLOOR_OVERLAYS: OverlayDef[] = [{ name: 'overlay_floor_crack_01', w: 32, h: 20, slots: [{ x: 20, y: 124 }, { x: CELL - 52, y: 124 }, { x: 20, y: 26 }, { x: CELL - 52, y: 26 }] }];

const place = (def: OverlayDef, slot: Slot): Part => ({ name: def.name, x: slot.x, y: slot.y, w: def.w, h: def.h, layer: 'overlay' });
const pickDef = (defs: OverlayDef[], available: readonly string[], n: number) => {
  const have = defs.filter((d) => available.includes(d.name));
  return have.length ? have[n % have.length] : undefined;
};

/**
 * The wear overlays of one room, from a stable hash of its key: 0–1 wall + 0–1 corner + 0–1 floor
 * detail, 25% of rooms bare, centre clear, doors clear, no overlaps. `available` = overlay names that exist.
 */
export function overlayParts(key: string, available: readonly string[]): Part[] {
  const h = hash(key + ':wear');
  if (h % 4 === 0) return [];
  const parts: Part[] = [];
  if ((h >>> 2) & 1) {
    const def = pickDef(WALL_OVERLAYS, available, h >>> 8);
    if (def) parts.push(place(def, def.slots[(h >>> 12) % def.slots.length]!));
  }
  let corner = -1;
  if ((h >>> 3) & 1) {
    const def = pickDef(CORNER_OVERLAYS, available, h >>> 16);
    if (def) {
      corner = (h >>> 18) % def.slots.length;
      parts.push(place(def, def.slots[corner]!));
    }
  }
  if ((h >>> 4) & 1) {
    const def = pickDef(FLOOR_OVERLAYS, available, h >>> 20);
    if (def) {
      const slots = def.slots.filter((_, i) => i !== corner); // not in the corner the rubble took
      parts.push(place(def, slots[(h >>> 22) % slots.length]!));
    }
  }
  return parts;
}
