/**
 * Room kit assembler (room-kit ticket 8; geometry from art/ROOM-KIT.md).
 *
 * A cell is never a painted whole: it is a floor variant, four wall strips, four corner blocks and
 * one door piece per connected side, each an atlas frame placed at a fixed offset. This module is
 * pure (no Pixi) so the layout is unit-tested; the renderer turns the parts into sprites.
 * All sizes are screen px (the atlas frames are authored at half size and upscaled ×2).
 */
import type { LabyrinthTheme, RoomKind } from '@runecrawl/shared';
import type { BarrierKind } from './barrier';
import { ENTRANCE_ROPE, ROPE_AT } from './entranceShaft';
import { MULTI_ROOM_BOSSES } from './multiRooms';

export const CELL = 160;
export const WALL_TOP = 24; // the decorative top band
/** board-ambience-per-theme: the top band's carved panels per board — ToA the Egyptian lotus / ankh / eye, ToB a bat, a blood
 *  chalice and a web, CoX crystals, a snake and the Olm's head (same stone, re-carved: scripts/wall-top-theme.mjs). */
export const WALL_TOP_ART: Record<'toa' | 'tob' | 'cox', string> = { toa: 'wall_top_01', tob: 'wall_top_tob_01', cox: 'wall_top_cox_01' };
export const WALL = 16; // left / right / bottom strips
export const DOOR = 48; // doorway width along its wall
export const GAP = 48; // corridor gap between cells (corridor-kit); grid pitch = CELL + GAP
export const PITCH = CELL + GAP;

/** The playable floor inside the walls. */
export const FLOOR_RECT = { x: WALL, y: WALL_TOP, w: CELL - 2 * WALL, h: CELL - WALL_TOP - WALL } as const;
/** Door offsets: centred on the top/bottom strip and on the side strips. */
export const DOOR_X = (CELL - DOOR) / 2; // 56
export const DOOR_Y = WALL_TOP + (FLOOR_RECT.h - DOOR) / 2; // 60
export type Side = 'north' | 'east' | 'south' | 'west';
export const FLOORS = ['floor_base_01', 'floor_base_02', 'floor_base_03', 'floor_base_04'] as const;

export interface RoomSpec {
  north: boolean;
  east: boolean;
  south: boolean;
  west: boolean;
  floorVariant: string;
}

export type PartLayer = 'floor' | 'wall' | 'corner' | 'door' | 'corridor' | 'transition' | 'overlay' | 'content';

export interface Part {
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  layer: PartLayer;
  /** crop: draw (w × h) of the frame starting at (ox, oy) inside it — how a long wall / big floor walks a seamless part */
  ox?: number;
  oy?: number;
  /** drawn in its own colours, not under the labyrinth's kit tint (a theme's own boss-room parts are authored as seen) */
  untinted?: boolean;
  /** animated part: its frames in order (`name` is frame 0), played at `fps`, starting at frame `phase` */
  frames?: readonly string[];
  fps?: number;
  phase?: number;
  /** room-types-17: draw a pixel floor shadow under this part (`groundShadow`) */
  shadow?: boolean;
  /** task-pool-04: see-through (0–1), a ghost room boss (the Revenant dragon) */
  alpha?: number;
  /** task-pool-04: a multi-boss room's boss — number `i` of the `n` that take turns on the enemy spot (`multiTurnAt`) */
  turn?: { i: number; n: number };
  /** crypt-06: this part lights its room (`ROOM_LIGHT`, drawn under the room's sprites by `roomLight`) */
  light?: boolean;
  /** board-hd-06: the entrance rope — the board draws the sunlight shaft under it and dust in the beam (entranceShaft.ts) */
  shaft?: boolean;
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
  const doors: ['north' | 'south' | 'west' | 'east', string, Rect][] = [
    ['north', 'door_top_01', { x: DOOR_X, y: 0, w: DOOR, h: WALL_TOP }],
    ['south', 'door_bottom_01', { x: DOOR_X, y: CELL - WALL, w: DOOR, h: WALL }],
    ['west', 'door_left_01', { x: 0, y: DOOR_Y, w: WALL, h: DOOR }],
    ['east', 'door_right_01', { x: CELL - WALL, y: DOOR_Y, w: WALL, h: DOOR }],
  ];
  for (const [side, door, rect] of doors) if (spec[side]) parts.push({ name: door, ...rect, layer: 'door' });
  return parts;
}

/**
 * The boss room (boss-teleport ticket 3, owner 2026-09-29): a standalone room BOSS_SPAN × BOSS_SPAN cells big — the
 * cells plus the gaps between them, so it lines up with the grid pitch (368 px for 2 × 2) — assembled from the same
 * kit parts as every room: the floor, wall strips and corners, with each long run walking its seamless part from the
 * right source offset (no stretched or new art, no inner walls). No doors: it is not joined to the maze.
 */
export const BOSS_SPAN = 2;
export const BOSS_SIZE = BOSS_SPAN * CELL + (BOSS_SPAN - 1) * GAP; // 368
/** The boss room's back wall is twice a room's top band (art/BOSS-ROOM.md, boss kit part 1). */
export const BOSS_WALL_TOP = 2 * WALL_TOP; // 48
/** Width of the processional path down the middle of the boss room (boss kit 2). */
export const BOSS_PATH_W = 48;
/** The dais (boss kit 3): 160 × 80, centred, flush against the back wall; its top platform is x 20…140, y 0…60 of it —
 * wide enough for BOSS_SPRITE with a margin (owner: the boss must fit). */
export const BOSS_DAIS = { x: (BOSS_SIZE - 160) / 2, y: BOSS_WALL_TOP, w: 160, h: 80 } as const;
export const BOSS_PLATFORM = { x: BOSS_DAIS.x + 20, y: BOSS_DAIS.y, w: BOSS_DAIS.w - 40, h: BOSS_DAIS.h - 20 } as const;
/** Pillars (boss kit 4): 40 px, two either side of the path, mirror-symmetric; the lower right one is a broken stump. */
export const BOSS_PILLAR = 40;
const PILLAR_DX = 88, PILLAR_ROWS = [176, 272]; // centre offset from the axis; centre rows (below the dais, above the label band)
export const BOSS_PILLARS: readonly { x: number; y: number; broken: boolean }[] = PILLAR_ROWS.flatMap((cy, row) =>
  [-1, 1].map((side) => ({ x: BOSS_SIZE / 2 + side * PILLAR_DX - BOSS_PILLAR / 2, y: cy - BOSS_PILLAR / 2, broken: row === 1 && side === 1 })),
);
/** Braziers (boss kit 5): 32 px, either side of the dais at its mid-height, 24 px clear of it. */
export const BOSS_BRAZIER = 32;
/** The HD brazier's fire loop (board-hd-08, owner 2026-10-28: picked loop C): RD subtle_motion take 1 cut by
 * scripts/boss-brazier-rd.mjs — RD's flame, coals and sparks, the bowl locked to the still; 28 × 37, one row taller
 * than the still for the highest spark. Owner: "glitchy" → smoothed by scripts/boss-brazier-smooth.mjs (steady coals, frames
 * reordered, an in-between per pair, slow embers): 16 frames at 12 fps. (The scripted loop boss_brazier_03_f* from scripts/boss-brazier-fire.mjs stays as art.) */
export const BRAZIER_FRAMES = Array.from({ length: 16 }, (_, i) => `boss_brazier_03_sm_f${i}`);
export const BRAZIER_FPS = 12;
/** Rows the fire frames add above the still (sparks); the bowl stays where the still sits. */
export const BRAZIER_FIRE_TOP = 1;
/** board-hd-07: the brazier cut from the RD boss-room concept (scripts/boss-concept-cut.mjs). */
export const BRAZIER_HD = { w: 28, h: 36 } as const;
/** board-hd-07 concept: the dais and pillar block cut from the same RD concept (scripts/boss-concept-cut.mjs). */
export const DAIS_HD = { w: 146, h: 73 } as const;
/** board-hd-07 back wall (owner 2026-10-27: "start from scratch" → picked RD version B): the wall is 76 rows deep, over the
 * floor's top; the dais starts at y 62 under the wall's base (its top as drawn in the concept, see-through in the wall where
 * RD drew the dais) and the concept's slab path right under the stairs (with the joint row before its first slab). */
export const WALL_HD_H = 76;
export const DAIS_HD_Y = 62;
export const PATH_HD = { w: 42, y: 135 } as const;
export const PILLAR_HD = { w: 29, h: 44 } as const; // the block on its plinth (owner 2026-10-27: the pillars)
/** board-hd-08 (owner 2026-10-28: "the glowing wall", then "lighting all emblems on the back wall"): the unlock beat — the
 * wall's emblem panels light up turquoise (scripts/boss-door-02.mjs), one overlay per mirrored pair, in a cascade toward the
 * gate: the lotuses first, then the ankhs, the eyes beside the gate last (`lead` = ms ahead of the eyes, which keep the
 * orb beat's timing). They stay lit once the gate is open. Rects in room px (wall x + WALL). */
export const EMBLEM_GLOWS = [
  { name: 'boss_lotus_02_lit', rect: { x: WALL, y: 25, w: 336, h: 31 }, lead: 300 },
  { name: 'boss_ankhs_02_lit', rect: { x: WALL + 45, y: 25, w: 246, h: 31 }, lead: 150 },
  { name: 'boss_eyes_02_lit', rect: { x: WALL + 93, y: 25, w: 150, h: 31 }, lead: 0 },
] as const;
export const BOSS_BRAZIERS: readonly { x: number; y: number }[] = [-1, 1].map((side) => ({
  x: side < 0 ? BOSS_DAIS.x - 24 - BOSS_BRAZIER : BOSS_DAIS.x + BOSS_DAIS.w + 24,
  y: BOSS_DAIS.y + BOSS_DAIS.h / 2 - BOSS_BRAZIER / 2,
}));
/** Where the boss stands: bottom-centre anchor on the dais's top platform, a few px above its front edge. */
export const BOSS_CONTACT = { x: BOSS_SIZE / 2, y: BOSS_PLATFORM.y + BOSS_PLATFORM.h - 6 } as const;

/**
 * Cover [start, start + length) with pieces of a seamless part `period` long: each piece's source offset continues the
 * pattern. `phase` = the source offset at `start` (to centre a tile on an axis).
 */
export function tileRun(start: number, length: number, period: number, phase = 0): { pos: number; src: number; len: number }[] {
  const out: { pos: number; src: number; len: number }[] = [];
  for (let d = 0; d < length; ) {
    const src = (d + phase) % period, len = Math.min(period - src, length - d);
    out.push({ pos: start + d, src, len });
    d += len;
  }
  return out;
}

/** The exit door (board-hd-08): wall B's gate panels, x 145–190 rows 23–64 of boss_wall_top_03 (the sill is row 65). */
export const BOSS_DOOR = { x: WALL + 145, y: 23, w: 46, h: 42 } as const;
export type ExitDoorState = 'sealed' | 'opening' | 'open';
/** The gate's frames, sealed → open (board-hd-08, owner: option C, the parting doors — scripts/boss-door-02.mjs): the outer
 * panels slide 1 px a frame behind the jambs, the middle one sinks into the sill, a dark stair passage behind. */
export const EXIT_DOOR_LIFT = 16;
export const EXIT_DOOR_FRAMES = Array.from({ length: EXIT_DOOR_LIFT + 1 }, (_, i) => `boss_door_02_f${String(i).padStart(2, '0')}`);
/**
 * The reveal sequence (boss-exit-door-02, owner brief 2026-09-30: "defeating the boss activated an ancient hidden
 * mechanism"): the boss dies (WARDEN_DEFEAT: the core overloads and it bursts) → a held breath → the orb wakes (flickers, flares) → the mechanism jolts → the heavy
 * slab grinds up (slow start, steady middle, easing into place) → it settles with a thud. ms, in order.
 */
export const EXIT_DOOR_TIMING = { deathMs: 2100, pauseMs: 400, orbMs: 450, joltMs: 200, moveMs: 1800, settleMs: 250 } as const;
const PHASES = ['death', 'pause', 'orb', 'jolt', 'move', 'settle'] as const;
export type ExitDoorPhase = (typeof PHASES)[number] | 'open';
/** When each phase starts, ms from the boss's defeat. */
export const EXIT_DOOR_AT = (() => {
  let t = 0;
  const at = {} as Record<(typeof PHASES)[number], number>;
  for (const p of PHASES) { at[p] = t; t += EXIT_DOOR_TIMING[`${p}Ms`]; }
  return at;
})();
export const EXIT_DOOR_MS = EXIT_DOOR_AT.settle + EXIT_DOOR_TIMING.settleMs; // 5200 (death 2100: the HD Warden's core overload)

/** How far the slab has risen (0 … 1) `m` (0 … 1) through the move: a trapezoid speed profile — it gathers speed over
 * the first 30 %, moves steadily, and eases into the open position over the last 20 %. Never constant from the start. */
export function slabLift(m: number): number {
  const A = 0.3, D = 0.2, v = 1 / (1 - A / 2 - D / 2);
  if (m <= 0) return 0;
  if (m >= 1) return 1;
  if (m < A) return (v * m * m) / (2 * A);
  if (m < 1 - D) return v * (A / 2 + (m - A));
  const r = 1 - m;
  return 1 - (v * r * r) / (2 * D);
}

const ORB_FLICKER: readonly [number, number][] = [[0.12, 0.45], [0.22, 0.1], [0.36, 0.8], [0.46, 0.25], [1, 1]]; // (until u, level): it sputters awake

export interface ExitDoorFrame {
  phase: ExitDoorPhase;
  /** index into EXIT_DOOR_FRAMES: how far the panels have parted */
  frame: number;
  /** the eye panels' glow overlay (0–1) and a second layer on top of it (0–1) for the flicker's peaks */
  flare: number; flash: number;
  /** the room's offset this instant, whole screen px (jolt ±2, rumble ±1, a 1-px settle thud) */
  offset: { x: number; y: number };
  /** grit sifting from the lintel + chips dropping off the slab while it moves */
  dust: boolean;
  open: boolean;
}

/** Where the reveal is `t` ms after the boss was beaten. Pure and deterministic (the renderer only spawns particles). */
export function exitDoorAt(t: number): ExitDoorFrame {
  const T = EXIT_DOOR_TIMING, AT = EXIT_DOOR_AT;
  const phase: ExitDoorPhase = t >= EXIT_DOOR_MS ? 'open' : [...PHASES].reverse().find((p) => t >= AT[p]) ?? 'death';
  const m = Math.min(1, Math.max(0, (t - AT.move) / T.moveMs));
  const frame = t < AT.move ? 0 : Math.round(slabLift(m) * EXIT_DOOR_LIFT);
  let flare = 0, flash = 0;
  if (phase === 'orb') {
    const u = (t - AT.orb) / T.orbMs;
    const level = ORB_FLICKER.find(([until]) => u < until)?.[1] ?? 1;
    flare = level;
    flash = level >= 0.8 ? (u > 0.46 ? 0.35 + 0.35 * ((u - 0.46) / 0.54) : 0.3) : 0;
  } else if (phase === 'jolt') { flare = 1; flash = 0.7; }
  else if (phase === 'move') { flare = 1; flash = Math.max(0, 0.7 * (1 - m / 0.25)); } // the peak fades as it starts; the eyes stay lit
  else if (phase === 'settle' || phase === 'open') flare = 1;
  let x = 0, y = 0;
  const step = (ms: number) => Math.floor(t / ms);
  if (phase === 'jolt') x = [2, -2, 1, -1, 1][Math.min(4, Math.floor((t - AT.jolt) / 40))]!;
  else if (phase === 'move' && m < 0.95) { const h = hash(`rumble:${step(60)}`) % 100; if (h < 40 * (1 - 0.6 * m)) x = h % 2 ? 1 : -1; }
  else if (phase === 'settle' && t - AT.settle < 70) y = 1; // it drops into its housing
  return { phase, frame, flare, flash, offset: { x, y }, dust: phase === 'move' && m < 0.9, open: phase === 'open' };
}

/**
 * olm-boss-room (owner 2026-11-13: the other end bosses' rooms were "just a dupe" of the Egyptian one — "each will need
 * their own flair"): what a theme's boss room swaps. `interior`: its whole inside as one drawn image (BOSS_SIZE square,
 * in SEEN colours, drawn untinted) instead of the kit's floor, path, dais, pillars, braziers and back wall — the kit's side
 * and bottom walls still frame it; `door`: the exit's frames sealed → open and where they go (`sealed`: frame 0 is drawn
 * while sealed — the Egyptian gate is part of its wall instead); `glows`: what lights up when the boss dies and stays
 * lit; `pulses`: lights that breathe all the time (an animated glow centred on each point).
 */
export interface BossRoomStyle {
  interior?: string;
  door: { frames: readonly string[]; rect: { x: number; y: number; w: number; h: number }; sealed: boolean };
  glows: readonly { name: string; rect: { x: number; y: number; w: number; h: number }; lead: number }[];
  pulses?: { frames: readonly string[]; size: number; fps: number; at: readonly { x: number; y: number }[] };
  /** the interior image holds the side and bottom walls too (Verzik's hall: the kit's walls recoloured mauve, which a tint
   * cannot do) — the kit's own wall strips are not drawn over it */
  ownWalls?: boolean;
}
export const BOSS_ROOM_DEFAULT: BossRoomStyle = { door: { frames: EXIT_DOOR_FRAMES, rect: BOSS_DOOR, sealed: false }, glows: EMBLEM_GLOWS };
const COX_GLOW = 48;
const mirrored = (pts: readonly (readonly [number, number])[]) => pts.flatMap(([x, y]) => [{ x, y }, { x: BOSS_SIZE - x, y }]);
/** The crystals of Olm's cave that wake when he dies (centres in room px, left half; mirrored): on the rock face, beside
 * the cave mouth, on the mound, and the four spires. */
export const COX_CRYSTALS = mirrored([[37, 62], [72, 32], [135, 58], [50, 112], [48, 184]]);
/** The two glowing clusters beside the mound: they breathe all the time. */
export const COX_LIGHTS = mirrored([[131, 136]]);
export const COX_DOOR_FRAMES = Array.from({ length: EXIT_DOOR_LIFT + 1 }, (_, i) => `boss_cox_crystal_door_f${String(i).padStart(2, '0')}`);
/** Verzik's hall: the purple niches beside the doorway (centres, left half; mirrored) and the candelabra's flames. */
export const TOB_NICHES = mirrored([[117, 46], [139, 46]]);
export const TOB_CANDLES = mirrored([[108, 72]]);
const TOB_CANDLE = 40;
export const TOB_DOOR_FRAMES = Array.from({ length: EXIT_DOOR_LIFT + 1 }, (_, i) => `boss_tob_seal_f${String(i).padStart(2, '0')}`);
/** The Great Olm's room is a crystal cave (owner on RD's concept: "you really managed to nail what i was looking for";
 * scripts/olm-room-build.mjs): a rock-face back wall with a cave mouth, a rock mound he stands on, an earth path, crystal
 * spires where the pillars were. A wall of crystals seals the cave mouth and shatters when he dies. */
export const BOSS_ROOM_STYLE: Partial<Record<LabyrinthTheme, BossRoomStyle>> = {
  cox: {
    interior: 'boss_cox_cave',
    // 128 × 128 frames: the seal RD drew inside the cave mouth (scripts/olm-room-build.mjs), frame origin = room (120, −30)
    door: { frames: COX_DOOR_FRAMES, rect: { x: BOSS_SIZE / 2 - 64, y: -30, w: 128, h: 128 }, sealed: true },
    glows: COX_CRYSTALS.map((c, i) => ({ name: 'boss_cox_glow', rect: { x: c.x - COX_GLOW / 2, y: c.y - COX_GLOW / 2, w: COX_GLOW, h: COX_GLOW }, lead: (Math.floor(i / 2) % 3) * 150 })),
    pulses: { frames: Array.from({ length: 8 }, (_, i) => `boss_cox_glow_f${i}`), size: COX_GLOW, fps: 3, at: COX_LIGHTS },
  },
  // verzik-boss-room (owner 2026-11-13: the tinted Egyptian room was "a soft copy of the toa one"; on the mock: "oh shit that
  // is nice"; scripts/verzik-room-build.mjs): a gothic hall on the SHARED floor tile and kit walls, recoloured mauve — back wall
  // with a doorway and purple niches, a half-round web dais, candelabra beside it, columns along the side walls, a woven web rug.
  // The candles breathe; the niches flare when she dies, and the double doors behind her open on a staircase going down
  // (owner: "this happens in osrs for real when defeating her").
  tob: {
    interior: 'boss_tob_hall',
    ownWalls: true,
    door: { frames: TOB_DOOR_FRAMES, rect: { x: BOSS_SIZE / 2 - 48, y: 0, w: 96, h: 96 }, sealed: true }, // RD's doorway crop: the doors swing open on a staircase down
    glows: TOB_NICHES.map((c, i) => ({ name: 'boss_tob_glow', rect: { x: c.x - COX_GLOW / 2, y: c.y - COX_GLOW / 2, w: COX_GLOW, h: COX_GLOW }, lead: (Math.floor(i / 2) % 2) * 150 })),
    pulses: { frames: Array.from({ length: 8 }, (_, i) => `boss_tob_candle_f${i}`), size: TOB_CANDLE, fps: 3, at: TOB_CANDLES },
  },
};
export const bossRoomStyle = (theme: LabyrinthTheme): BossRoomStyle => BOSS_ROOM_STYLE[theme] ?? BOSS_ROOM_DEFAULT;

export function bossRoomParts(floorVariant: string, size = BOSS_SIZE, door: ExitDoorState = 'sealed', style: BossRoomStyle = BOSS_ROOM_DEFAULT): Part[] {
  const FLOOR_TILE = 128; // the floor tile's native length (screen px)
  const inner = size - 2 * WALL, sideLen = size - BOSS_WALL_TOP - WALL;
  const parts: Part[] = [];
  if (style.interior) parts.push({ name: style.interior, x: 0, y: 0, w: size, h: size, layer: 'floor', untinted: true }); // a theme's own inside, as drawn
  else {
  // floor: the seamless tile over the whole floor (its last rows run under the bottom wall, like a cell's)
  // the floor tile is centred on the room's axis, so its seams fall symmetrically either side of the path
  const floorPhase = (((WALL - (size / 2 - FLOOR_TILE / 2)) % FLOOR_TILE) + FLOOR_TILE) % FLOOR_TILE;
  for (const row of tileRun(BOSS_WALL_TOP, sideLen + 8, FLOOR_TILE))
    for (const col of tileRun(WALL, inner, FLOOR_TILE, floorPhase))
      parts.push({ name: floorVariant, x: col.pos, y: row.pos, w: col.len, h: row.len, ox: col.src, oy: row.src, layer: 'floor' });
  // the processional path (boss kit 2), centred, from the back wall to the bottom wall; the dais will sit over its top end
  // board-hd-07: the concept's slab path, from under the stairs to the bottom wall
  parts.push({ name: 'boss_path_03', x: (size - PATH_HD.w) / 2, y: PATH_HD.y, w: PATH_HD.w, h: size - WALL - PATH_HD.y, layer: 'overlay' });
  // the dais (boss kit 3), flush against the back wall under the sun disk, over the path's top end
  // board-hd-07 concept (owner 2026-10-27): the RD concept's dais, centred under the frieze, its stairs down to the path
  parts.push({ name: 'boss_dais_03', x: (size - DAIS_HD.w) / 2, y: DAIS_HD_Y, w: DAIS_HD.w, h: DAIS_HD.h, layer: 'overlay' });
  // four pillars flanking the path (boss kit 4), the lower right one a broken stump
  // board-hd-07 concept: the RD concept's pillar block on each spot (centred, its base on the spot's bottom edge); no broken one yet
  // (odd width: rounded toward the wall on each side, so the two halves stay mirror images)
  for (const p of BOSS_PILLARS) parts.push({ name: 'boss_pillar_03', x: p.x + (p.x + BOSS_PILLAR / 2 < size / 2 ? Math.floor : Math.ceil)((BOSS_PILLAR - PILLAR_HD.w) / 2), y: p.y + BOSS_PILLAR - PILLAR_HD.h, w: PILLAR_HD.w, h: PILLAR_HD.h, layer: 'overlay' });
  // two braziers flanking the dais (boss kit 5)
  // (a slow fire loop; the two start half a loop apart so they never flicker in step)
  // board-hd-07: the RD concept's brazier (28 × 36), centred on its 32-px spot with its base on the spot's bottom edge
  // (its top 4 px below the deeper wall's base, where RD drew it in the wall take — never under the wall)
  BOSS_BRAZIERS.forEach((b, i) => parts.push({ name: BRAZIER_FRAMES[0]!, x: b.x + (BOSS_BRAZIER - BRAZIER_HD.w) / 2, y: Math.max(b.y + BOSS_BRAZIER - BRAZIER_HD.h, WALL_HD_H + 4) - BRAZIER_FIRE_TOP, w: BRAZIER_HD.w, h: BRAZIER_HD.h + BRAZIER_FIRE_TOP, layer: 'overlay', frames: BRAZIER_FRAMES, fps: BRAZIER_FPS, phase: i * (BRAZIER_FRAMES.length / 2) }));
  parts.push({ name: 'boss_wall_top_03', x: WALL, y: 0, w: inner, h: WALL_HD_H, layer: 'wall' }); // one symmetric piece, never walked
  // the exit gate: sealed it IS the wall; open = the parted gate's last frame with the eye panels lit (board-hd-08);
  // while opening, the renderer plays EXIT_DOOR_FRAMES and fades the glow in
  }
  const own = style.interior ? { untinted: true } : {};
  if (style.pulses) for (const [i, c] of style.pulses.at.entries()) parts.push({ name: style.pulses.frames[0]!, x: c.x - style.pulses.size / 2, y: c.y - style.pulses.size / 2, w: style.pulses.size, h: style.pulses.size, layer: 'overlay', frames: style.pulses.frames, fps: style.pulses.fps, phase: (i * style.pulses.frames.length) / 2, untinted: true }); // half a breath apart
  if (door === 'open') parts.push({ name: style.door.frames[EXIT_DOOR_LIFT]!, ...style.door.rect, layer: 'wall', ...own }, ...style.glows.map((g) => ({ name: g.name, ...g.rect, layer: 'wall' as const, ...own })));
  else if (door === 'sealed' && style.door.sealed) parts.push({ name: style.door.frames[0]!, ...style.door.rect, layer: 'wall', ...own });
  // the sides (board-hd-07, owner 2026-10-27: stones without a joint where stacked side pieces met): one stone strip per side
  // from the top corner to the bottom corner — its top stays the tall corner, the rest the side wall
  if (style.ownWalls) return parts; // the walls are in the interior image
  for (const [name, x] of [['boss_side_left_02', 0], ['boss_side_right_02', size - WALL]] as const)
    parts.push({ name, x, y: BOSS_WALL_TOP, w: WALL, h: sideLen, ox: 0, oy: BOSS_WALL_TOP, layer: 'wall' });
  parts.push(
    { name: 'boss_side_left_02', x: 0, y: 0, w: WALL, h: BOSS_WALL_TOP, ox: 0, oy: 0, layer: 'corner' },
    { name: 'boss_side_right_02', x: size - WALL, y: 0, w: WALL, h: BOSS_WALL_TOP, ox: 0, oy: 0, layer: 'corner' },
    // the bottom wall with both corners as one strip, mirrored at the axis (board-hd-07: no cut stones at the old 128-px seams)
    { name: 'boss_wall_bottom_02', x: 0, y: size - WALL, w: size, h: WALL, layer: 'corner' },
  );
  return parts;
}

/**
 * The HD Warden's hover (board-hd-08 item 3, owner 2026-10-28: "now we need the hover idle and shadow"): the boss portal's
 * float — 0–6 px up and down, eased at both ends (0.5 − 0.5·cos), a 2-s loop, whole screen px (owner: the portal float is
 * the smooth one, "blocky" = steps too far apart) — over a two-tone oval shadow on the dais that shrinks and fades as it rises (darker than the portal's: the boss dais
 * is lit, so 0.59 barely showed).
 */
/** The HD Warden's idle (board-hd-08, owner 2026-10-29: "i like the 6fps one the most"): RD's breathing, cleaned
 * (scripts/warden-idle-clean.mjs). Frames are 112 × 104 with the 88 × 80 sprite at (12, 12): `axis`/`bottom` = its
 * symmetry axis and lowest row inside a frame. */
export const WARDEN_IDLE = { frames: Array.from({ length: 8 }, (_, i) => `boss_warden_02_idle_f${i}`), fps: 6, w: 112, h: 104, axis: 54, bottom: 92 } as const;
/** board-plates-and-bosses (owner 2026-11-12: "continue with verzik", "i like 52 more"): Verzik Vitur, the ToB end boss, in
 * her final spider form — RD still take 3 at 52 % (104 × 96) and RD's raw idle (PROMPTS 235–238). Frames are 128 × 120 with
 * the still at (12, 12). */
/* verzik-boss-room (owner 2026-11-13: "46% is better"): now at 46 % — RD's idle of the 46 % still (PROMPTS 281; RD redrew her
 * 88 × 88 on 112 × 112 frames, still at (12, 12)); frames 1–7 of its 8 (the 8th redrew the legs, a jump at the loop). */
export const VERZIK_IDLE = { frames: Array.from({ length: 7 }, (_, i) => `boss_verzik_01_idle_f${i}`), fps: 6, w: 112, h: 112, axis: 56, bottom: 100 } as const;
/** board-plates-and-bosses (owner 2026-11-12: "we need to looks more to the olmlet", then "a is really good. and 52%"): the
 * Great Olm, the CoX end boss, as a whole standing creature after the Olmlet — RD still at 52 % (80 × 106) and RD's raw idle
 * (PROMPTS 239–241). Frames are 104 × 128 with the still at (12, 12). */
export const OLM_IDLE = { frames: Array.from({ length: 8 }, (_, i) => `boss_olm_01_idle_f${i}`), fps: 6, w: 104, h: 128, axis: 52, bottom: 116 } as const;
/** An end boss with HD art: its still, its idle (frame size, the sprite's centre column `axis` and lowest row `bottom` inside a
 * frame), and how it is on the dais — hovering like the Warden (the default), or standing on its legs over one soft oval
 * (`stands`: the oval's radii, alpha and centre `dy` px from the contact line; the boss shadow rule). `defeat`: it has the
 * Warden's defeat sequence (WARDEN_DEFEAT); `dies`: its own defeat take (BossDies); without either a beaten boss leaves the
 * dais empty for now. */
export interface BossHd { still: string; idle: { frames: readonly string[]; fps: number; w: number; h: number; axis: number; bottom: number }; stands?: { rx: number; ry: number; alpha: number; dy: number }; defeat?: boolean; dies?: BossDies }
/** A standing end boss's defeat as one RD take played once (scripts/end-boss-die-install.mjs): square frames with the feet on
 * row `bottom`; `shadow[f]` = the floor shadow's width under frame f ÷ the standing one's (0 = nothing near the ground any more). */
export interface BossDies { frames: readonly string[]; size: number; axis: number; bottom: number; shadow: readonly number[]; /** the last frame is its remains: they stay on the dais of the open room (as the Warden's do) */ rests?: boolean; /** how long the take plays (default: the door sequence's death phase); a longer one holds the door back until it is over */ ms?: number }
/** Verzik's defeat (owner 2026-11-13: "yea lets go with e"; PROMPTS 253): as in OSRS she flees — she shrinks into a small
 * bat that flies up and away; the last frame is empty, the dais stays bare. */
/* Verzik's defeat, approved 2026-11-14 ("thats really perfect actually"): the dramatic 46 % take (PROMPTS 286) up to the frame
 * where her wings are out, then RD's fly-away drawn from that frame (PROMPTS 293) — she beats her wings in place and climbs out
 * through the top. 192-px frames (the 128-px take sits at (32, 64)); longer than the door's death phase, so `ms` holds the door back. */
export const VERZIK_DIES: BossDies = { frames: Array.from({ length: 29 }, (_, i) => `boss_verzik_01_die_f${i}`), size: 192, axis: 96, bottom: 184, ms: 3800, shadow: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0.9, 0.85, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0, 0, 0, 0, 0, 0] }; // PROMPTS 286 (frames 1–14) + 293 (RD fly-away from its winged frame); same pace per frame as a 16-frame take
/** The Great Olm's defeat (take 2, PROMPTS 254): he throws his head back, his legs give way, he collapses and lies dead —
 * the body stays on the dais. */
export const OLM_DIES: BossDies = { frames: Array.from({ length: 16 }, (_, i) => `boss_olm_01_die_f${i}`), size: 128, axis: 64, bottom: 120, shadow: [1, 1.11, 1.23, 1.16, 1.2, 1.19, 1.19, 1.23, 1.25, 1.35, 1.44, 1.44, 1.44, 1.44, 1.44, 1.44], rests: true };
/** Which frame of a `dies` take shows `t` ms after the killing blow: spread evenly over the door sequence's death phase
 * (EXIT_DOOR_TIMING.deathMs) or over its own `ms`, the last frame held after it. Pure. */
export function diesFrameAt(t: number, n: number, ms: number = EXIT_DOOR_TIMING.deathMs): number {
  return Math.max(0, Math.min(n - 1, Math.floor((t * n) / ms)));
}
/** How much later the door sequence runs for a boss whose defeat take is longer than the death phase (0 otherwise): the
 * take plays first, then the pause, the orb and the door follow as always. */
export const diesLead = (dies?: BossDies): number => Math.max(0, (dies?.ms ?? EXIT_DOOR_TIMING.deathMs) - EXIT_DOOR_TIMING.deathMs);
/** Bosses with HD art (board-hd-08): drawn as the HD still / idle on the dais while sealed; themes without art show an empty dais. */
export const BOSS_HD: Partial<Record<LabyrinthTheme, BossHd>> = {
  toa: { still: 'boss_warden_02', idle: WARDEN_IDLE, defeat: true },
  cox: { still: 'boss_olm_01', idle: OLM_IDLE, stands: { rx: 38, ry: 7, alpha: 0.6, dy: -4 }, dies: OLM_DIES },
  tob: { still: 'boss_verzik_01', idle: VERZIK_IDLE, stands: { rx: 42, ry: 7, alpha: 0.6, dy: -5 }, dies: VERZIK_DIES },
};
export const WARDEN_HOVER = { lift: 6, periodMs: 2000, rest: 10, shadow: { rx: 28, ry: 5, alpha: 0.75, dy: -6 } } as const;
/** Screen px above its resting height at `t` ms (0 at t = 0, 6 at half a loop). */
export function hoverLift(t: number): number {
  const rise = 0.5 - 0.5 * Math.cos((2 * Math.PI * t) / WARDEN_HOVER.periodMs);
  return Math.round(WARDEN_HOVER.lift * rise);
}
/** The shadow for a lift: radii (whole px) and core alpha; the rim is drawn at 55 % of it. Same rates as the portal's. */
export function hoverShadow(lift: number): { rx: number; ry: number; alpha: number } {
  const { rx, ry, alpha } = WARDEN_HOVER.shadow;
  return { rx: Math.round(rx - 0.8 * lift), ry: Math.max(2, Math.round(ry - 0.3 * lift)), alpha: alpha - 0.05 * lift };
}

/**
 * board-hd-08: the HD Warden's defeat — core overload (RD destroy take, PROMPTS row 105; owner 2026-10-29: "nr2 is sick,
 * i do think it should be a bit more dramatic tho" → the mock /art/warden-overload-preview.html, "looks really good").
 * RD's 12 frames on a slower build-up: it trembles harder while a red glow swells behind the core and its hover dies
 * down, the peak is held, then a flash, a blast shake, a red light over the floor and 22 chunks + embers flung out.
 * RD drops the remains 24 px under the still's feet where the hover is 10: the frames rise the other 14 px during the
 * burst (under the flash), so the remains lie on the dais contact. Frames are 128 × 128 with the still at (20, 12).
 */
export const WARDEN_DEFEAT = {
  frames: Array.from({ length: 12 }, (_, i) => `boss_warden_02_die_f${i}`),
  ms: [260, 220, 190, 170, 520, 90, 90, 90, 100, 110, 120, 140],
  size: 128, axis: 62, bottom: 92, ground: 116, core: { x: 64, y: 72 },
  burst: 1100, shakeMs: 420, floorMs: 900, flashMs: 260, whiteMs: 70,
} as const;
export const DEFEAT_MS = WARDEN_DEFEAT.ms.reduce((a, b) => a + b, 0); // 2100
const DEFEAT_RISE = WARDEN_DEFEAT.ground - WARDEN_DEFEAT.bottom - WARDEN_HOVER.rest; // 14
const RISE_AT = [0, 0, 0, 0, 0.3, 0.65]; // per frame (later frames: all of it)
const BUILD_MS = WARDEN_DEFEAT.ms.slice(0, 4).reduce((a, b) => a + b, 0); // the hover dies down over the build-up

export interface DefeatFrame {
  frame: number;
  /** the frame's offset (whole px) from its (axis, bottom) on the hover rest: tremble / shake, the dying hover, the rise */
  x: number; y: number;
  /** the hover lift left, for the shadow (null once it has burst) */
  lift: number | null;
  /** the red glow swelling behind the core (0–1, until the burst) and the red light over the floor after it (alpha) */
  glow: number; floor: number;
  flash: { color: number; alpha: number } | null;
  /** how far the frames have risen (px) — the debris starts from the core where it was at the burst */
  rise: number;
}

/** Where the defeat is `t` ms after the killing blow; `lift0` = the hover lift at that moment. Pure and deterministic. */
export function defeatAt(t: number, lift0: number): DefeatFrame {
  const D = WARDEN_DEFEAT;
  let frame = D.ms.length - 1;
  for (let f = 0, acc = 0; f < D.ms.length; f++) { acc += D.ms[f]!; if (t < acc) { frame = f; break; } }
  const e = t - D.burst;
  let x = 0, y = 0;
  if (e < 0) { const a = Math.min(2, Math.floor((t / D.burst) * 3)); x = a ? (Math.floor(t / 40) % 2 ? a : -a) : 0; } // a growing tremble
  else if (e < D.shakeMs) { const a = Math.ceil(3 * (1 - e / D.shakeMs)); x = Math.floor(t / 35) % 2 ? a : -a; y = Math.floor(t / 50) % 2 ? 1 : -1; } // the blast
  const lift = Math.round(lift0 * Math.max(0, 1 - t / BUILD_MS));
  const rise = Math.round(DEFEAT_RISE * (RISE_AT[frame] ?? 1));
  const flash = e < 0 || e >= D.flashMs ? null : e < D.whiteMs ? { color: 0xffffff, alpha: 0.5 } : { color: 0xff6a3a, alpha: 0.35 * (1 - (e - D.whiteMs) / (D.flashMs - D.whiteMs)) };
  return { frame, x, y: y - lift - rise, lift: e < 0 ? lift : null, glow: e < 0 ? Math.max(0, t / D.burst) : 0, floor: e >= 0 && e < D.floorMs ? 0.45 * (1 - e / D.floorMs) : 0, flash, rise };
}

/** The burst's debris: chunks (2–4 px, the Warden's stone) and embers (1 px, fading), flung up and out from the core. */
export interface Debris { ember: boolean; vx: number; vy: number; size: number; color: number; life: number }
export const DEFEAT_DEBRIS: readonly Debris[] = (() => {
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const STONE = [0x3b393a, 0x4f4a44, 0x5f5a4f, 0x2a2626];
  return Array.from({ length: 22 }, (_, i) => {
    const ember = i % 3 === 0, ang = -Math.PI * (0.08 + 0.84 * rnd()), sp = 0.1 + 0.13 * rnd();
    return { ember, vx: Math.cos(ang) * sp * (rnd() < 0.5 ? -1 : 1), vy: Math.sin(ang) * sp, size: ember ? 1 : 2 + Math.floor(rnd() * 3), color: ember ? 0xff9a3c : STONE[i % 4]!, life: 900 + rnd() * 900 };
  });
})();
const DEBRIS_G = 0.0006;
/** A piece `e` ms after the burst, relative to the core; `floor` px below the core it bounces once, then skids to rest. */
export function debrisAt(p: Debris, e: number, floor: number): { x: number; y: number; alpha: number } {
  let x = p.vx * e, y = p.vy * e + 0.5 * DEBRIS_G * e * e;
  const hit = (-p.vy + Math.sqrt(p.vy * p.vy + 2 * DEBRIS_G * floor)) / DEBRIS_G;
  if (e > hit) {
    const u = e - hit, vy2 = -0.35 * (p.vy + DEBRIS_G * hit);
    y = floor + vy2 * u + 0.5 * DEBRIS_G * u * u;
    x = p.vx * (hit + 0.6 * u);
    if (y > floor) { y = floor; x = p.vx * (hit + 0.6 * Math.min(u, 260)); }
  }
  return { x: Math.round(x) + 0, y: Math.round(y) + 0, alpha: p.ember ? Math.max(0, 1 - e / p.life) : 1 };
}

/**
 * The portal (art/PORTAL.md, portal kit 1): a theme-neutral animated rune ring with a swirling centre, lying on the
 * floor in the MIDDLE of the room (owner) — nudged 8 px above the floor centre so its ring ends above the label band.
 * It floats 0–6 px up and down over a shadow on the floor (owner). 56 × 68 on screen (a 48-px ring, 4 px of glow, room
 * to rise and the shadow below); 16 frames at 8 fps (a 2-s loop, the swirl every 1 s).
 */
export const PORTAL_SIZE = { w: 56, h: 68 } as const;
export const PORTAL_RING = 48;
/** Where the ring's centre sits inside a frame when the portal is at rest (lowest), screen px. */
export const PORTAL_REST = { x: 28, y: 34 } as const;
export const PORTAL_LIFT = 6;
/** The kit portal's loop (portal_01). Since boss-portal-special the boss teleport draws BOSS_PORTAL; portal_01 left the atlas. */
export const PORTAL_FRAMES = Array.from({ length: 32 }, (_, f) => `portal_01_f${String(f).padStart(2, '0')}`);
export const PORTAL_FPS = 16;
/** The float of every portal loop at frame f of 32: 0 → PORTAL_LIFT → 0 whole screen px on an eased cosine (portal-kit.mjs). */
export const portalLift = (f: number): number => Math.round(PORTAL_LIFT * (0.5 - 0.5 * Math.cos((f / 32) * 2 * Math.PI)));
/**
 * boss-portal-special (owner 2026-11-02: "the A+B looks fucking sick"): the boss teleport — a bigger black-stone ring with
 * gold trim and four gold crown points around the purple swirl, a beam of light with sparks rising from it. Stored at ½
 * size in two layers (`scripts/boss-portal-mocks.mjs game`): the board doubles them and floats the ring over its shadow
 * in whole screen px (`portalLift`) — the approved mock pixel for pixel, at a quarter of the atlas space.
 */
export const BOSS_PORTAL = {
  ring: Array.from({ length: 32 }, (_, f) => `portal_boss_f${String(f).padStart(2, '0')}`),
  shadow: Array.from({ length: PORTAL_LIFT + 1 }, (_, k) => `portal_boss_shadow_${k}`),
  scale: 2,
  /** the ring's centre at rest inside a doubled frame, screen px (authored 19.5, 28.5): the beam's top at the room's top edge */
  rest: { x: 40, y: 58 },
} as const;
/** room-types-16: the Ancient Portal — the same loop in grey stone, runes and swirl in its board's colour (owner 2026-10-16:
 * brownish ToA, green CoX, dark red ToB; `scripts/portal-kit.mjs ancient-<theme>`). */
export const ANCIENT_PORTAL_FRAMES: Record<LabyrinthTheme, string[]> = Object.fromEntries((['toa', 'cox', 'tob'] as const).map((t) => [t, Array.from({ length: 32 }, (_, f) => `portal_ancient_${t}_f${String(f).padStart(2, '0')}`)])) as Record<LabyrinthTheme, string[]>;
/** portal-links-01 (owner 2026-11-02): each pair its own colour — pair 0 in the board's colour, pair 1 in a second one
 * (teal ToA, gold CoX, amber ToB; `scripts/portal-kit.mjs ancient-<theme>-b`). */
export const ANCIENT_PORTAL_FRAMES_B: Record<LabyrinthTheme, string[]> = Object.fromEntries((['toa', 'cox', 'tob'] as const).map((t) => [t, Array.from({ length: 32 }, (_, f) => `portal_ancient_${t}_b_f${String(f).padStart(2, '0')}`)])) as Record<LabyrinthTheme, string[]>;
export const ancientPortalFrames = (theme: LabyrinthTheme, pair = 0): string[] => (pair % 2 ? ANCIENT_PORTAL_FRAMES_B : ANCIENT_PORTAL_FRAMES)[theme];
export const PORTAL_CENTRE = { x: CELL / 2, y: FLOOR_RECT.y + FLOOR_RECT.h / 2 - 26 } as const; // (80, 58): lifted 16 px with the room content, so a hero stands clear of it (owner, 2026-10-01)
/** The portal as an animated part centred on (cx, cy) — a cell's PORTAL_CENTRE by default. */
export function portalPart(cx: number = PORTAL_CENTRE.x, cy: number = PORTAL_CENTRE.y, frames: readonly string[] = PORTAL_FRAMES): Part {
  return { name: frames[0]!, x: cx - PORTAL_REST.x, y: cy - PORTAL_REST.y, w: PORTAL_SIZE.w, h: PORTAL_SIZE.h, layer: 'content', frames: [...frames], fps: PORTAL_FPS, phase: 0 };
}

/** Corridor geometry (art/ROOM-KIT.md, Corridors): 80 across = 18 wall + 44 floor + 18 wall, matching the door passage. */
export const CORRIDOR_ACROSS = 80;
export const CORRIDOR_WALL = 18;
export const CORRIDOR_FLOOR = CORRIDOR_ACROSS - 2 * CORRIDOR_WALL; // 44 = DOOR − the two 2px jambs
/** Where a corridor sits, relative to the origin of the room on its west (horizontal) or north (vertical) side. */
export const CORRIDOR_H = { x: CELL, y: DOOR_Y + 2 - CORRIDOR_WALL, w: GAP, h: CORRIDOR_ACROSS } as const; // y 44
export const CORRIDOR_V = { x: DOOR_X + 2 - CORRIDOR_WALL, y: CELL, w: CORRIDOR_ACROSS, h: GAP } as const; // x 40
/** The north doorway's footprint in the top wall band: the pillars on the corridor bands' columns, the lintel over the clear opening (kept wear-free). */
export const DOORWAY_NORTH = { x: CORRIDOR_V.x, y: 0, w: CORRIDOR_V.w, h: WALL_TOP } as const; // (40, 0) 80 × 24

/** The barriers themselves (layers, gate kinds, dissolve) live in ./barrier.ts. */
/** `kinds`: two gate kinds for the north + west and the south + east corridors (`/preview?scene=barrier&kinds=vault,crypt`), or
 *  four for north, west, south, east (`&kinds=shortcut,vault,crypt,challenge`). */
export const BARRIER_PREVIEW: { on: boolean; kinds: BarrierKind[]; mark?: BarrierKind } = { on: false, kinds: ['shortcut', 'vault'] };
/** The centre of a corridor's floor, relative to the origin of the room on its west ('h') or north ('v') side. */
export function corridorFloorCentre(dir: 'h' | 'v'): { x: number; y: number } {
  const c = dir === 'h' ? CORRIDOR_H : CORRIDOR_V;
  return dir === 'h' ? { x: c.x + c.w / 2, y: c.y + CORRIDOR_WALL + CORRIDOR_FLOOR / 2 } : { x: c.x + CORRIDOR_WALL + CORRIDOR_FLOOR / 2, y: c.y + c.h / 2 };
}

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
// Doors and rectangles shared by the kit. (The half-size wear overlays that used to live here — room-kit tickets 9–10,
// corridor-kit-05, boss kit 6 — were retired in board-hd-05: the HD rooms get sconces, sand trickles and scarabs instead.)

export interface Rect { x: number; y: number; w: number; h: number }
export type Doors = Pick<RoomSpec, 'north' | 'east' | 'south' | 'west'>;
export const ALL_DOORS: Doors = { north: true, east: true, south: true, west: true };

// ---------------------------------------------------------------------------------------------
// Special-room content (room-kit ticket 12). Start, chest, boss, key and encounter rooms are shown
// through a CONTENT SLOT in the clear centre of the floor — a content layer drawn above the wear and
// below the label and tokens — never by changing the base parts. Encounter (task) art comes later
// (cell-task-illustrations) through the same slot; the boss lives in the alcove, keys are edge markers.

/** The content slot: a 32×32 spot in the clear centre, above the label band. */
/**
 * Content placement (content-kit ticket 4, art/CONTENT-KIT.md "Placement"). Everything that is placed inside a
 * room lives in CONTENT_AREA: the floor inset 18 px from the side walls, 20 px from the top wall, ending 4 px
 * above the label band. Inside it, two lanes: marker (left), primary subject (centre).
 * Sizes are fractions of the floor rect (128 × 120): a primary object ≤ 3/8 × 1/3 of it, an enemy ≤ 5/16 × 2/5,
 * a marker 1/8 square (the right lane's reward / key was dropped in board-hd-09: keys became runes). Sprites are anchored at the bottom centre of their footprint
 * (the floor-contact point); the primary object and an enemy share the centre lane (a room shows one subject).
 * No drop shadows: a sprite carries at most its own 1-px contact row.
 */
export const LABEL_BAND = { x: FLOOR_RECT.x, y: FLOOR_RECT.y + FLOOR_RECT.h - 8 - 2 * 18, w: FLOOR_RECT.w, h: 2 * 18 + 8 } as const; // two 16-px lines above the baseline at floor bottom − 8 → y 100–144
// lifted 16 px, as far as the 8-px wall margin allows (owner, 2026-10-01: the hero and the room content overlapped — content
// up, hero down into the bottom strip): a 48-px enemy now spans y 32–80 exactly
export const CONTENT_AREA = { x: FLOOR_RECT.x + 18, y: FLOOR_RECT.y + 8, w: FLOOR_RECT.w - 36, h: LABEL_BAND.y - 20 - (FLOOR_RECT.y + 8) } as const; // x 34–126, y 32–80
export type ContentSlotName = 'primary' | 'enemy' | 'marker';
export interface ContentSlot {
  /** maximum sprite size, screen px */
  maxW: number;
  maxH: number;
  /** floor-contact point: the sprite's bottom-centre goes here */
  cx: number;
  cy: number;
  lane: 'left' | 'centre' | 'right';
}
const frac = (n: number, f: number) => Math.round(n * f);
export const CONTENT_SLOTS: Record<ContentSlotName, ContentSlot> = {
  primary: { maxW: frac(FLOOR_RECT.w, 3 / 8), maxH: frac(FLOOR_RECT.h, 1 / 3), cx: CELL / 2, cy: CONTENT_AREA.y + CONTENT_AREA.h - 8, lane: 'centre' }, // 48 × 40, contact (80, 72)
  enemy: { maxW: frac(FLOOR_RECT.w, 5 / 16), maxH: frac(FLOOR_RECT.h, 2 / 5), cx: CELL / 2, cy: CONTENT_AREA.y + CONTENT_AREA.h, lane: 'centre' }, // 40 × 48, contact (80, 80)
  marker: { maxW: frac(FLOOR_RECT.w, 1 / 8), maxH: frac(FLOOR_RECT.w, 1 / 8), cx: CONTENT_AREA.x + 10, cy: CONTENT_AREA.y + 18, lane: 'left' }, // 16 × 16, contact (44, 50)
};
/** Long, low floor objects may run wider than the primary slot (owner 2026-10-17: the anvil "should be lengthier"); they
 * stay low (≤ maxH) and well inside the content area (x 34–126). */
export const WIDE_OBJECTS: ReadonlySet<string> = new Set(['content_anvil_03', 'content_anvil_04']);
export const WIDE_MAX_W = 56;
/** task-pool-04: a Monster Room's boss (RD, owner-approved one at a time) stands on the enemy slot's contact point but may
 * use the whole content area's width (x 34–126) and the enemy slot's height — bosses are long beasts, not 40-px figures. */
export const ROOM_BOSS_MAX = { w: 92, h: 48 } as const;
/** Tall bosses (`tall` in ROOM_BOSS_ART) may rise over the top wall (owner 2026-11-03: "some higher bosses like zulrah are
 * allowed to go over the wall"): up to this height on the same contact point, so at most 16 px into the corridor gap above. */
export const ROOM_BOSS_TALL_H = CONTENT_AREA.y + CONTENT_AREA.h + 16;
/** Wide bosses (`wide` in ROOM_BOSS_ART) may run past the content area onto the floor (King Black Dragon's wings spread
 * its idle to 101 px): up to this width on the same centre, 10 px clear of each side wall (x 26–134; was 12 px until the
 * Maggot King's 65 % idle came out 106 px wide, owner 2026-11-08: "65% is perfect"). */
export const ROOM_BOSS_WIDE_W = FLOOR_RECT.w - 20;
/** A room whose bosses stand side by side in one sprite (`group`, the three Moons of Peril, owner 2026-11-07: 70 % "moved
 * closer", packed to 120 px) may run wider still: up to this width on the same centre, 4 px clear of each side wall. */
export const ROOM_BOSS_GROUP_W = FLOOR_RECT.w - 8;
/** Where a floor shadow sits under a sprite: its columns (x, w), `lift` rows above the bottom edge, `ry` its depth. */
export interface ShadowFoot { x: number; w: number; lift?: number; ry?: number }
/** A Monster Room boss's board art (`.claude/skills/room-boss-sprite`): frames `enemy_<key>_f00…` of w × h, looped at `fps`;
 * `shadow` places its floor shadow (SHADOW_FOOT: columns + `lift`) when the whole width at the bottom row is not right; a list
 * gives a room with two figures one shadow each (Royal Titans). */
export interface RoomBossArt {
  w: number; h: number; frames: number; fps: number;
  /** `false`: no floor shadow (a boss that rises out of its own water ring, the Leviathan) */
  shadow?: ShadowFoot | readonly ShadowFoot[] | false;
  /** may be taller than ROOM_BOSS_MAX, up to ROOM_BOSS_TALL_H (over the top wall) */
  tall?: true;
  /** may be wider than ROOM_BOSS_MAX, up to ROOM_BOSS_WIDE_W (onto the floor beside the content area) */
  wide?: true;
  /** several figures side by side: may be wider than ROOM_BOSS_WIDE_W, up to ROOM_BOSS_GROUP_W */
  group?: true;
  /** a prop under the boss (Zulrah's swamp puddle): frames `enemy_<key>_base_f00…` of w × h looped at `fps`, its top-left at
   * (the boss's left edge + x, the contact point + y) — drawn before the boss, so the body stands in it */
  base?: { w: number; h: number; frames: number; fps: number; x: number; y: number };
  /** see-through, 0–1: a ghost (the Revenant dragon, owner 2026-11-09: "its supposed to be ghostly" → "65% opacity is perfect"); the shadow stays solid */
  alpha?: number;
}
/** task-pool-04: the approved room bosses, keyed by the pool's boss key (the task's `pool` id before '#'). One line per boss. */
export const ROOM_BOSS_ART: Readonly<Record<string, RoomBossArt>> = {
  // owner 2026-11-03: still (PROMPTS row 112), raw RD idle at 6 fps (row 113, stray mouth pixels fixed); shadow the whole
  // width, centred on its feet (rows 35–36) — "too low and not spanning over it full width" → "this is exactly right".
  // 2026-11-05 (owner: "i feel like he is small compared to the other" → "vorkath on 125% is perfect"): the board frames scaled
  // up to 125 % (nearest-neighbour, as the approved mock), `wide`; one oval under all four feet in every frame
  // (`scripts/room-boss-shadow-fit.mjs`, the back foot stands higher)
  vorkath: { w: 101, h: 49, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: -5, w: 106, lift: 10, ry: 13 } },
  // owner 2026-11-03: still at 90 % with the chest hole filled (PROMPTS 116, 118 fix), raw RD idle (row 119); 6 fps like every
  // boss ("lets go with 6fps for all bosses"); rises over the top wall; no shadow — it stands in its swamp puddle (RD row
  // 118, no outline) with one big scripted ripple ring (row 119 ripples 2: "that is so good")
  zulrah: { w: 89, h: 90, frames: 8, fps: 6, tall: true, base: { w: 60, h: 14, frames: 16, fps: 8, x: 27, y: -6 } },
  // owner 2026-11-04: take 1 (PROMPTS row 120, left-edge cut closed) at 70 % (owner pick of 46 / 60 / 70), raw RD idle at
  // 6 fps (row 121) with frame 1's eyes in every frame ("that is so good!") and frame 1's right arm in frames 3–8 (owner: grey
  // slabs between arm and belly); the shadow only under his boots (columns 14–43)
  graardor: { w: 65, h: 73, frames: 8, fps: 6, tall: true, shadow: { x: 14, w: 30, lift: 2 } },
  // batch 1 (owner 2026-11-04): take 1 (PROMPTS row 123) at 80 % (owner), raw RD idle (row 127); he hovers, so his shadow lies
  // on the floor under his body and talons (columns 30–69), not under the wing tips
  kreearra: { w: 91, h: 82, frames: 8, fps: 6, tall: true, shadow: { x: 30, w: 40 } },
  // batch 1: form 1, take 1 (row 125) at 70 % (owner), RD idle (row 129) with the white marks cleared and frame 1's upper body
  // in frames 3–8 ("fix the kq idle yourself"). Shadow (owner 2026-11-05: "kalphite queens shadow needs to be much bigger"):
  // one oval under all seven leg tips in every frame, the raised outer ones too (`scripts/room-boss-shadow-fit.mjs`)
  kq: { w: 89, h: 73, frames: 8, fps: 6, tall: true, shadow: { x: -3, w: 92, lift: 13, ry: 17 } },
  // batch 1: take 1 (row 124) at 80 % (owner), RD idle take 2 (row 130) with frame 2's face in place of RD's blade grey in
  // frame 1; the shadow under his hooves (columns 22–57, ending on rows 79–80)
  kril: { w: 81, h: 81, frames: 8, fps: 6, tall: true, shadow: { x: 18, w: 44, lift: 1 } },
  // batch 1: take 2 (row 126) with her left wing rebuilt by mirroring (126 wing / wing 2) at 70 % (owner), RD idle take 5
  // (row 135, raw; owner: "this one is ok"); she hovers, so a soft shadow under her body (columns 25–60), not the wing tips
  zilyana: { w: 86, h: 74, frames: 8, fps: 6, tall: true, shadow: { x: 25, w: 36 } },
  // batch 2: take 1 (row 139) at 70 % (owner), RD idle take 1 (row 143, raw; owner: "vardorvis is perfect"); the shadow
  // under his feet (columns 13–35, ending on rows 70–73), not the axe blade
  vardorvis: { w: 45, h: 74, frames: 8, fps: 6, tall: true, shadow: { x: 10, w: 28, lift: 1 } },
  // batch 2: take 1 (row 137, despecked) at 70 % (owner), RD idle take 1 (row 142) played forward and back — 14 frames, the
  // loop jumped from frame 8 to 1 (owner: "cerberus idle is approved"); the shadow under his paws (columns 17–71, rows 69–72)
  cerberus: { w: 83, h: 73, frames: 14, fps: 6, tall: true, shadow: { x: 14, w: 60, lift: 1 } },
  // batch 2: take 2 (row 141, outlined) at 65 % (owner), RD idle take 1 (row 145, raw; owner: "hydra is approved"); heads
  // rise over the wall. Its shadow is one oval directly under the whole lower body (owner 2026-11-04: "directly under it
  // when its standing … it should also cover the whole sprite"): columns 2–83, rows 66–90, measured so every floor pixel
  // around the back foot (ends row 76), the front foot (row 87) and the tail is inside it (`ry` deepens it: the feet stand
  // on a diagonal, and an oval narrows at its top)
  hydra: { w: 80, h: 88, frames: 8, fps: 6, tall: true, shadow: { x: 4, w: 78, lift: 9, ry: 12 } },
  // batch 2: take 1 at 54 % (owner) with the back head rebuilt (snout 3 px right), the tail end outpainted and the fin
  // removed (rows 140–146), RD idle take 3 (row 147, raw; owner 2026-11-05: "this idle is good enough"); its wings spread
  // the frames to 101 px, past the content area's 92 (`wide`: x 30–131, on the floor). The shadow is one oval under the
  // whole lower body (columns 10–94), measured so all four feet stand on it in every frame
  kbd: { w: 101, h: 56, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: 12, w: 80, lift: 5, ry: 8 } },
  // batch 3 (2026-11-05): take 1 (row 148, despecked) at 70 % (owner), RD idle take 1 (row 153) with frame 3's green head glow
  // over RD's purple blob in frames 4–8 (owner: "needs to be fixed with the colors, the animation is fine"); it stands on its
  // two claws; one oval under the whole sprite — claws, belly and the hanging left arm (owner: "the shadow of muspah needs to
  // be much bigger so its arm is also on it"), `scripts/room-boss-shadow-fit.mjs` over all frames
  muspah: { w: 74, h: 73, frames: 8, fps: 6, tall: true, shadow: { x: 3, w: 68, lift: 16, ry: 20 } },
  // batch 3: take 1 (row 149) at 80 % (owner), RD idle take 1 (row 154) with the see-through gap between its back and the ice
  // (frames 5–8) filled with the ice above (owner: "there is a gap between his back and the ice"); the shadow under its body
  duke: { w: 72, h: 72, frames: 8, fps: 6, tall: true, shadow: { x: 6, w: 70, lift: 5, ry: 8 } },
  // batch 3: take 2 (row 152, the neck cut in take 1) at 70 % (owner), RD idle take 1 raw (row 155, owner: "leviathan is good
  // enough"); it rises out of its own water, so no floor shadow (owner: "no shadow for leviathan since he is in the water").
  // Its pool (owner 2026-11-05: "add a puddle to leviathan like zulrahs. but make it bigger and more blue"): Zulrah's RD
  // puddle ×1.35 recoloured to a blue ramp (`scripts/leviathan-puddle.mjs`) with one scripted ripple from the neck to the rim
  // (`scripts/zulrah-ripples.mjs`, 24 frames: 0.9 px a frame, Zulrah's pace)
  leviathan: { w: 73, h: 77, frames: 8, fps: 6, tall: true, shadow: false, base: { w: 80, h: 19, frames: 24, fps: 8, x: -1, y: -13 } },
  // batch 3: take 1 (row 151) at 70 % (owner), RD idle take 1 raw (row 156) at 8 fps (owner: "whisperer on 8fps is the best");
  // the shadow under her tentacles
  whisperer: { w: 37, h: 67, frames: 8, fps: 8, tall: true, shadow: { x: -3, w: 38, lift: 4, ry: 7 } },
  // batch 4 (owner 2026-11-05). Barrows → Dharok only ("i would only do one"): take 1 (row 157) with the axe carried past the
  // canvas edge and its light rim joined (rows "160 touch-ups", "160 axe v2"), 70 % with RD's white eyes put back after the
  // shrink ("161 picks"), RD idle take 1 raw at 6 fps (row 161); the shadow takes the lower axe blade and both boots
  barrows: { w: 40, h: 74, frames: 8, fps: 6, tall: true, shadow: { x: -5, w: 44, lift: 3, ry: 7 } },
  // take 1 (row 158) at 55 %, the shrink's white pixels filled; both RD idles redrew it smaller and its legs flickered
  // ("its like a discoball"), so the idle is the still itself with RD take 2's motion (body sinks ≤ 4 px, legs planted;
  // `scripts/room-boss-breathe.mjs`, row "162 still-idle"); the shadow takes every leg tip and both fangs
  araxxor: { w: 99, h: 59, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: -5, w: 106, lift: 7, ry: 14 } },
  // take 1 (row 159) at 60 %, RD idle take 1 raw (row 161, "kraken is good"); it lives in water: no floor shadow, a blue pool
  // like the Leviathan's, a bit bigger ("kraken needs a blue puddle under it like leviathan but a bit bigger": Zulrah's RD
  // puddle ×1.6 in blues + one ripple ring, 24 frames)
  kraken: { w: 71, h: 64, frames: 8, fps: 6, tall: true, shadow: false, base: { w: 96, h: 22, frames: 24, fps: 8, x: -13, y: -11 } },
  // take 1 (row 160) with its left leg carried past the canvas edge ("160 touch-ups"), 70 %, RD idle take 1 at 6 fps; RD painted
  // its own shadow under the legs, held steady from frame 4 ("thermy's shadow is dissapearing in some frames",
  // `scripts/room-boss-steady-shadow.mjs`) — so no second floor shadow
  thermy: { w: 73, h: 72, frames: 8, fps: 6, tall: true, shadow: false },
  // batch 5 (owner 2026-11-05: "these are fucking great"), drawn on wide 2× canvases with the default recipe (rows 163–170).
  // The Abyssal Sire from the owner's own picture (row 170), 70 %, RD idle take 1 raw (row 171); RD painted its shadow under
  // the legs and it holds still in every frame — so no second floor shadow
  sire: { w: 72, h: 71, frames: 8, fps: 6, tall: true, shadow: false },
  // Grotesque Guardians → Dusk in his combined form, from the owner's picture ("its the combined form"), 70 %, idle take 2
  // with the feet planted from frame 1 ("dusk is stomping on the floor", `scripts/room-boss-still-feet.mjs`, row 172)
  gg: { w: 67, h: 72, frames: 8, fps: 6, tall: true, shadow: { x: 6, w: 38, lift: 1, ry: 4 } },
  // Dagannoth Kings → Dagannoth Rex, take 3 (row 170), 70 %, RD idle take 1 raw (row 171)
  dks: { w: 67, h: 65, frames: 8, fps: 6, tall: true, shadow: { x: 18, w: 42, lift: 2, ry: 4 } },
  // "Callisto or Artio" → Callisto, take 1 (row 166), 60 %, RD idle take 2 raw (row 172: take 1 painted smoke + red specks)
  bears: { w: 89, h: 66, frames: 8, fps: 6, tall: true, shadow: { x: -6, w: 94, lift: 4, ry: 6 } },
  // batch 6 (owner 2026-11-06: "vetion 70, venenatis 47, scorpia 60 and crazy arch 60"; idles "use the idle raw. the rest is
  // also approved", rows 173–174). Skeletons → Vet'ion, idle take 2 RD raw (the owner kept the raw over the planted feet)
  skeletons: { w: 73, h: 73, frames: 8, fps: 6, tall: true, shadow: { x: 4, w: 66, lift: 3, ry: 6 } },
  // Spiders → Venenatis; RD's idle shrank it and swapped colours, so the idle is the still breathing with RD's own offsets
  // (`scripts/room-boss-breathe.mjs`, as Araxxor)
  // shadow under all eight leg tips, the back legs included (owner: "his back legs are not on it so it looks weird")
  spiders: { w: 92, h: 50, frames: 8, fps: 6, tall: true, shadow: { x: -2, w: 96, lift: 7, ry: 12 } },
  // shadow under the lower claw and every leg tip, the back legs included (owner: "skorpia's shadow is also too little"; then "it needs to be bigger, his left back leg is not on it": past the rear leg tip)
  scorpia: { w: 89, h: 66, frames: 8, fps: 6, tall: true, shadow: { x: 4, w: 98, lift: 7, ry: 13 } },
  // the Crazy archaeologist, idle take 1 with a 2-px trouser speck painted over (frame 6)
  crazyarch: { w: 49, h: 64, frames: 8, fps: 6, tall: true, shadow: { x: -1, w: 50, lift: 1, ry: 4 } },
  // owner 2026-11-12 ("for the chaos elemental + chaos fanatic … create both sprites with idles and shadows"): the Chaos room (mcf) and
  // the two rooms that pair them with another boss. Elemental: still take 1 at 50 % (owner), a scripted float from the still
  // (scripts/room-boss-float.mjs — RD's idle turned the cloud pink), its shadow under the cloud body, a little below it (it hovers).
  // Fanatic: still take 2 at 34 % (the Crazy archaeologist's height), raw RD idle; his right boot ends higher, hence the deeper oval. PROMPTS 217–221.
  chaosele: { w: 103, h: 44, frames: 8, fps: 6, wide: true, shadow: { x: 24, w: 58, lift: -3, ry: 4 } }, // RD idle take 3, its 8 raw frames (owner 2026-11-12: "this one is good enough"; PROMPTS 233–234); hovers: the oval sits under the cloud, a little below it
  fanatic: { w: 45, h: 65, frames: 8, fps: 6, tall: true, shadow: { x: 11, w: 28, lift: 4, ry: 9 } },
  // batch 7 (owner 2026-11-06: "continue for royal titans i want both to show"): Branda + Eldric in one sprite from both
  // wiki renders side by side (`scripts/room-boss-pair-ref.mjs`, row 176), 64 %; RD idle take 1 raw ("i like this one more
  // in 6fps", row 177); a shadow under each titan, feet + staff ("2 seperate shadows work better than one big one")
  titans: { w: 90, h: 72, frames: 8, fps: 6, tall: true, shadow: [{ x: 2, w: 34, lift: 1, ry: 4 }, { x: 51, w: 34, lift: 1, ry: 4 }] },
  // Doom of Mokhaiotl (owner 2026-11-07, 55 %): RD idle take 2 with the grey specks, frame 4's eyes, the grey gap fills and the
  // side crest spikes fixed (rows 178–179, "all approved"); shields bob up to 6 px; shadow by eye, wide and deep so the back
  // reaches it too ("the shadow of doom should be bigger his backside is not on it")
  doom: { w: 88, h: 60, frames: 8, fps: 6, tall: true, shadow: { x: 2, w: 84, lift: 6, ry: 11 } },
  // the Hunllefs (55 %, rows 178–180): Corrupted = RD idle take 1 raw; Crystalline = the same frames recoloured (owner:
  // "yea the recolor i pretty good"), so both rooms show the same creature; shadow under all four feet (shadow-fit)
  cg: { w: 100, h: 56, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: -2, w: 84, lift: 2, ry: 5 } },
  gauntlet: { w: 100, h: 56, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: -2, w: 84, lift: 2, ry: 5 } },
  // batch 8 (PROMPTS 181–182): the Moons of Peril — Blood, Blue and Eclipse Moon in one sprite, all three shown together.
  // Owner 2026-11-07: 70 % "moved closer, they are allowed to overlap a bit … send them apart" to RD — the still and the idle
  // were drawn apart, then packed 8 px into each other (scripts/room-boss-pack-figures.mjs); "moons is approved". They float:
  // one small shadow under each moon's tail, 3 rows below its lowest point.
  lunar: { w: 120, h: 75, frames: 8, fps: 6, tall: true, group: true, shadow: [{ x: 15, w: 20 }, { x: 49, w: 20 }, { x: 87, w: 20 }] },
  // The Hueycoatl at 60 % (owner 2026-11-07: "huey 60", "huey is approved"), RD idle take 1 raw: the wings flap out to 103
  // px (`wide`). It lies coiled on its rock mound: one shadow under the mound's base (columns 25–88) and the front claw.
  hueycoatl: { w: 103, h: 65, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: 22, w: 70, lift: 2, ry: 4 } },
  // Sarachnis at 55 % (owner 2026-11-07: "sarachnis 55", "sarachnis approved"), RD idle take 1 raw with its leg sparkles
  // fixed (scripts/room-boss-zone-ramp.mjs). One oval under ALL eight leg tips (columns 0–71, rows 44–47 — the inner ones end
  // higher), deep enough for both.
  sarachnis: { w: 72, h: 48, frames: 8, fps: 6, shadow: { x: -2, w: 76, lift: 2, ry: 5 } },
  // Amoxliatl at 80 % (owner 2026-11-07: "amox 80"), RD idle take 3 raw — takes 1–2 snapped the tail back on the wrap / swung
  // the arm icicles out like wings; take 3 was told the icicles "cannot bend" (owner 2026-11-08: "lets go with this"). She
  // floats: one shadow under the middle of her tail's sway (columns 15–34), below its lowest point; made bigger (owner
  // 2026-11-08: "the shadow of amoxliatl needs to be a bit bigger", then "double the shadow": 60 wide, 8 deep).
  amoxliatl: { w: 48, h: 75, frames: 8, fps: 6, tall: true, shadow: { x: -6, w: 60, ry: 8 } },
  // batch 9 (PROMPTS 186–187). The Mad Angel at 70 % (owner 2026-11-08: "mad angel 70", idle "good"), RD idle take 1 raw: its
  // wings rise and fall, the sword and the plinth stay still. Shadow under the plinth (columns 15–53).
  madangel: { w: 70, h: 73, frames: 8, fps: 6, tall: true, shadow: { x: 12, w: 44, lift: 1, ry: 4 } },
  // batch 10 (owner 2026-11-09, PROMPTS 193–194; the rooms have no named boss, so the wiki creature): the Rabbit of Prifddinas
  // that drops the Crystal grail at 30 %, Arvel the elf at 50 %, a Vyrewatch Sentinel at 60 % (hovers: its shadow sits a
  // little below its feet), a Revenant dragon at 60 % with its wing holes filled, see-through 65 % (owner: "its supposed to be
  // ghostly" → "65% opacity is perfect"). RD idles take 1 raw (owner: "all animations are good").
  grail: { w: 25, h: 27, frames: 8, fps: 6, shadow: { x: -10, w: 41, ry: 3 } },
  elves: { w: 32, h: 57, frames: 8, fps: 6, tall: true, shadow: { x: -4, w: 40, ry: 6 } },
  bloodshard: { w: 45, h: 57, frames: 8, fps: 6, tall: true, shadow: { x: 2, w: 24, lift: -4, ry: 3 } },
  revenants: { w: 92, h: 65, frames: 8, fps: 6, tall: true, alpha: 0.65, shadow: { x: -8, w: 104, lift: 2, ry: 6 } },
  // The Maggot King at 65 % (owner 2026-11-08: "65% is perfect"), take 3 (take 2 lost the left wing and claws), RD idle take 1
  // raw (owner: "good enough"; PROMPTS 191–192). One wide oval under the left claw, the bottom claw and the fan, twice as deep
  // toward the back of the room as first built (owner: "the shadow needs to stretch much farther back"); its bottom edge kept.
  maggot: { w: 106, h: 73, frames: 8, fps: 6, tall: true, wide: true, shadow: { x: -6, w: 116, lift: 11, ry: 19 } },
  // Brutus at 55 % (owner 2026-11-08: "brutus 55"), RD idle take 1 with frame 3's head moved into frames 1, 2, 7, 8 (RD smeared
  // the face; owner: approved). One oval under all four hooves (columns 28–76).
  brutus: { w: 86, h: 56, frames: 8, fps: 6, tall: true, shadow: { x: 20, w: 64, lift: 1, ry: 4 } },
  // The Shellbane Gryphon at 65 % (owner 2026-11-08: "gryphon 65"). RD idle take 2 (take 1's tail broke into a loose stick):
  // frame 1's eye moved into frames 5 and 7, the gap between face and head outline filled with the face colour (owner: "that
  // is it, finally"; PROMPTS 190). Shadow raised up behind the legs to the owner's drawn line (both hind feet on it).
  shellbane: { w: 81, h: 71, frames: 8, fps: 6, tall: true, shadow: { x: -10, w: 106, lift: 6, ry: 13 } },
  // Clue and raid rooms have no boss (owner 2026-11-09: "for all clues use uri"; raids: "the chests with purple glow are
  // perfect"). Uri at 55 %, RD idle take 1 raw (owner: approved). The raid chests are RD stills (ToA 50 %, CoX 40 %, ToB 45 %,
  // ToB take 2) with a scripted purple glow pulsing 5 px around them (scripts/raid-chest-glow.mjs, 12 frames); the shadow
  // sits under the chest, 5 px up inside the glow. PROMPTS 196–198. Pools share them through ROOM_BOSS_POOL_ART.
  uri: { w: 41, h: 55, frames: 8, fps: 6, tall: true, shadow: { x: 4, w: 30, ry: 3 } },
  chesttoa: { w: 82, h: 66, frames: 12, fps: 6, tall: true, shadow: { x: 1, w: 78, lift: 12, ry: 13 } }, // owner 2026-11-10 ("yes please"): the whole diagonal base on the shadow, like chesttob
  chestcox: { w: 45, h: 47, frames: 12, fps: 6, shadow: { x: 3, w: 38, lift: 7, ry: 5 } }, // same, 2026-11-10
  chesttob: { w: 62, h: 58, frames: 12, fps: 6, tall: true, shadow: { x: 5, w: 54, lift: 11, ry: 9 } }, // owner 2026-11-10: the thin oval (ry 3, lift 5) lay under the front corner only, the plinth's left end stood 6 rows above it → "floating"; this one passes shadow-fit on the whole base
  // Batch 12 (2026-11-10): Demonic gorilla at 40 % (owner: "fine at 40%"), RD idle take 1 with two white shrink specks recoloured;
  // the shadow under both hands and the back feet (the wings hang over nothing). PROMPTS 204–205.
  gorilla: { w: 48, h: 46, frames: 8, fps: 6, shadow: { x: 0, w: 40, lift: 7, ry: 10 } }, // owner 2026-11-10: "the shadow should be deeper to the back" (was lift 3, ry 6)
  // Rooms that span several bosses show a non-boss that fits the area (owner 2026-11-10): Konar quo Maten, the Slayer master,
  // for the Slayer bosses room (65 %); Renu the quetzal for Varlamore (60 %; the shadow under her body, the tail hangs free).
  // RD idles take 1, raw. PROMPTS 206–207.
  slayer: { w: 42, h: 65, frames: 8, fps: 6, tall: true, shadow: { x: -1, w: 34, lift: 0, ry: 3 } },
  varlamore: { w: 72, h: 56, frames: 8, fps: 6, tall: true, shadow: { x: 4, w: 46, lift: 0, ry: 4 } },
  // Sizes confirmed by the owner 2026-11-10: Tormented Demon take 2 at 55 % (RD idle take 1, white flame faults recoloured); the
  // Mysterious Figure (Desert Treasure II room) take 2 at 65 % (RD idle take 1, raw); the Frozen Door with all four god symbols
  // (God Wars room) at 60 %, a still. PROMPTS 207–209.
  tormented: { w: 56, h: 72, frames: 8, fps: 6, tall: true, shadow: { x: 9, w: 40, lift: 0, ry: 3 } }, // take 3 on a tall canvas at 45 % (owner: "the 45% look ssick"; takes 1–2 "squished af"), RD idle take 2
  // The Wilderness wards room: a small Blighted Volcano, where the wards are forged (owner 2026-11-11: "use the volcano" — any
  // ward art "looks bad overall"); RD still take 3, palette-cycled lava (scripts/volcano-lava-pulse.mjs). PROMPTS 212–213.
  wards: { w: 76, h: 47, frames: 12, fps: 6, shadow: { x: -5, w: 82, lift: 7, ry: 11 } }, // 60 % + a scripted lava pulse (owner: "volcano 60% is best and yea some kind of animation would be cool")
  dt2: { w: 34, h: 64, frames: 8, fps: 6, tall: true, shadow: { x: 1, w: 30, lift: 1, ry: 3 } },
  gwd: { w: 52, h: 54, frames: 1, fps: 6, tall: true, shadow: { x: -3, w: 58, lift: 0, ry: 4 } }, // owner: "60% for the frozen door"
  // The Fractured Archive's unique reward chest (owner 2026-11-10: "can we maybe do the chest from fractured archives for this?",
  // "lets go with 50%"): the ONE subject of every multi-raid room — a raid that is not in the pool, so it stands for no single
  // raid, and a crystal skull box that never reads as a chest room under the veil. With the raid chests' scripted purple glow (owner: "add a purple glow to it"), the shadow 5 px up inside it. PROMPTS 199–201.
  chesttfa: { w: 65, h: 63, frames: 12, fps: 6, tall: true, shadow: { x: 4, w: 62, lift: 11, ry: 9 } },
};
/** task-pool-04: pools that show another key's art — every clue tier shows Uri, a single-raid room its raid's chest, a
 * raid-or-raid room the Fractured Archive's chest (the
 * Kebos room is CoX or Hydra, Ver Sinhaza ToB or Barrows: the raid chest stands for both). */
export const ROOM_BOSS_POOL_ART: Readonly<Record<string, string>> = {
  clueb: 'uri', cluee: 'uri', cluem: 'uri', clueh: 'uri',
  toa: 'chesttoa', cox: 'chestcox', rkebos: 'chestcox', rmory: 'chesttob',
  rtc: 'chesttfa', rcb: 'chesttfa', rtb: 'chesttfa', raids: 'chesttfa',
};
/** task-pool-04: the name a multi-boss room's enemy carries — `multi_<pool id before '#'>`; its bosses are MULTI_ROOM_BOSSES'
 * (generated by scripts/multi-room-layout.mjs). */
export const MULTI_ENEMY = 'multi_';
export const multiRoomBosses = (enemy: string | undefined): readonly string[] | undefined => (enemy?.startsWith(MULTI_ENEMY) ? MULTI_ROOM_BOSSES[enemy.slice(MULTI_ENEMY.length)] : undefined);
/** task-pool-04 (owner 2026-11-12 on the mock's "shadow change": "really cool ... lets go with 9"): a multi-boss room shows ONE
 * boss at full size; every `holdMs` (9 s — owner 2026-11-12: "i want each boss to be visible longer", then "make it 9 seconds") the next takes its place — the boss goes dark (`dark`, the room's shadow colour), the dark
 * shape cross-fades into the next boss, which lights up again. No order is implied: the turns just loop. */
export const MULTI_TURN = { holdMs: 9000, changeMs: 1300, dark: 0x1e1712 } as const;
/** Where boss `i` of `n` is in the loop at `t` ms: how visible (0 = not drawn) and how far gone to the dark shape (0–1). */
export function multiTurnAt(t: number, i: number, n: number): { alpha: number; dark: number } {
  const cycle = MULTI_TURN.holdMs + MULTI_TURN.changeMs, at = ((t % (cycle * n)) + cycle * n) % (cycle * n), cur = Math.floor(at / cycle), p = Math.max(0, (at - cur * cycle - MULTI_TURN.holdMs) / MULTI_TURN.changeMs);
  const part = (a: number, b: number) => Math.max(0, Math.min(1, (p - a) / (b - a))), m = part(0.3, 0.7), mix = m * m * (3 - 2 * m), dark = Math.min(part(0, 0.3), 1 - part(0.7, 1));
  if (i === cur) return { alpha: 1 - mix, dark };
  return i === (cur + 1) % n ? { alpha: mix, dark } : { alpha: 0, dark: 0 };
}
export const roomBossFrames = (key: string): string[] => Array.from({ length: ROOM_BOSS_ART[key]?.frames ?? 0 }, (_, f) => `enemy_${key}_f${String(f).padStart(2, '0')}`);
export const roomBossBaseFrames = (key: string): string[] => Array.from({ length: ROOM_BOSS_ART[key]?.base?.frames ?? 0 }, (_, f) => `enemy_${key}_base_f${String(f).padStart(2, '0')}`);
const ROOM_BOSS_KEYS = Object.keys(ROOM_BOSS_ART);
/** Compact centre subjects that stand a little taller than the primary slot (owner-OK'd RD take 2026-10-18: the Hall's
 * trophy with its swords; 2026-10-18 the crypt's upright sarcophagus); still inside the floor and about the hero's height. */
export const TALL_OBJECTS: ReadonlySet<string> = new Set(['content_hall_01', 'content_crypt_01', 'content_crypt_02']);
export const TALL_MAX_H = 45;
/** The rect a sprite of w × h occupies in a slot (bottom-centre on the contact point). */
export function slotRect(slot: ContentSlot, w: number, h: number): Rect {
  return { x: slot.cx - Math.floor(w / 2), y: slot.cy - h, w, h };
}
/** The largest rect a slot can hold. */
export const slotBounds = (slot: ContentSlot): Rect => slotRect(slot, slot.maxW, slot.maxH);
/** Kept for the renderer's placeholder until content-kit-10: the primary slot's maximum box. */
export const CONTENT_SLOT = slotBounds(CONTENT_SLOTS.primary);

// a teleport room shows its portal (RoomView.portal); special rooms (room-types-01) draw as plain rooms until their art
// (room-types-17) — no text labels in rooms (owner, 2026-09-30)
export type RoomKindLike = RoomKind;
export interface RoomContent {
  kind: RoomKindLike;
  chestEmptied?: boolean;
  /** the team knows this chest is a mimic (room-types-05): it shows as one, breathing, until beaten (then emptied) */
  chestMimic?: boolean;
  /** room-types-07 (owner 2026-10-17): a rival's Bait Chest caught the team here; the mimic stands beside the room's enemy until beaten */
  baitMimic?: boolean;
  /** the enemy sprite of a task room (`enemy_<kind>_01`, content-kit 6–7), drawn in the centre lane on the enemy slot */
  enemy?: string;
}

/**
 * Content-kit sprites (art/CONTENT-KIT.md) with their screen size; per role the first available name wins, so a
 * replacement is a manifest entry, never a renderer change (the pre-kit stand-ins were retired in content-kit-12).
 */
export const CONTENT: Record<string, { w: number; h: number }> = {
  content_chest_02: { w: 42, h: 40 },
  content_chest_03: { w: 40, h: 36 },
  content_chest_04: { w: 40, h: 36 },
  content_chest_05: { w: 26, h: 20 },
  content_mimic_06: { w: 31, h: 28 }, // board-hd-06: the HD mimic (still; its RD breathing loop next)
  content_chest_open_06: { w: 24, h: 23 }, // its RD golden-rays opening's last frame (content_chest_rays_f00…f07 play in the burst)
  content_mimic_f00: { w: 32, h: 32 },
  content_mimic_06_f00: { w: 31, h: 29 }, // the HD mimic's breathing loop: content_mimic_06 with a row of headroom for the lid
  content_anvil_01: { w: 48, h: 38 },
  content_anvil_02: { w: 36, h: 32 },
  content_anvil_03: { w: 52, h: 28 },
  content_anvil_04: { w: 50, h: 22 },
  content_joker_01: { w: 36, h: 43 },
  content_joker_f00: { w: 36, h: 43 },
  content_shrine_f00: { w: 38, h: 36 },
  content_shrine_01: { w: 38, h: 36 },
  content_altar_01: { w: 40, h: 34 },
  content_vault_02: { w: 42, h: 33 },
  content_hall_01: { w: 42, h: 43 },
  content_crypt_01: { w: 28, h: 45 },
  content_crypt_02: { w: 26, h: 44 },
  enemy_skeleton_01: { w: 40, h: 48 },
  ...Object.fromEntries(ROOM_BOSS_KEYS.map((k) => [roomBossFrames(k)[0]!, { w: ROOM_BOSS_ART[k]!.w, h: ROOM_BOSS_ART[k]!.h }])),
};
export const CONTENT_ART = Object.keys(CONTENT);
/** The mimic's breathing loop (scripts/content-mimic.mjs): 32 frames at 16 fps, baked at screen size. */
export const MIMIC_FRAMES = Array.from({ length: 32 }, (_, f) => `content_mimic_f${String(f).padStart(2, '0')}`);
export const MIMIC_FPS = 16;
/** board-hd-06: the HD mimic's RD breathing loop (owner 2026-10-23: "yea this is workable"): 7 frames, the lid lifts 1 px and
 * the tongue sways, box and teeth still; ~1.1 s a breath. */
export const MIMIC_HD_FRAMES = Array.from({ length: 7 }, (_, f) => `content_mimic_06_f${String(f).padStart(2, '0')}`);
export const MIMIC_HD_FPS = 6;
/** room-types-17: the evil jester's RD idle loop (owner 2026-10-17: "make him animate a bit"), 8 frames. */
export const JESTER_FRAMES = Array.from({ length: 8 }, (_, f) => `content_joker_f${String(f).padStart(2, '0')}`);
export const JESTER_FPS = 8;
/** room-types-17: the Cursed Shrine's candle flames (owner 2026-10-17: "animate the shrine a bit like the flames"), an RD
 * subtle-motion loop of the approved still: only the two flames change between frames. */
export const SHRINE_FRAMES = Array.from({ length: 8 }, (_, f) => `content_shrine_f${String(f).padStart(2, '0')}`);
export const SHRINE_FPS = 8;
/** Room bosses by frame 0 (the name a room's enemy carries); their size limit is ROOM_BOSS_MAX. */
export const ROOM_BOSSES: ReadonlySet<string> = new Set(ROOM_BOSS_KEYS.map((k) => roomBossFrames(k)[0]!));
/** The tall ones (by frame 0): their height limit is ROOM_BOSS_TALL_H. */
export const TALL_ROOM_BOSSES: ReadonlySet<string> = new Set(ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.tall).map((k) => roomBossFrames(k)[0]!));
/** The wide ones (by frame 0): their width limit is ROOM_BOSS_WIDE_W. */
export const WIDE_ROOM_BOSSES: ReadonlySet<string> = new Set(ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.wide).map((k) => roomBossFrames(k)[0]!));
/** The groups (by frame 0): their width limit is ROOM_BOSS_GROUP_W. */
export const GROUP_ROOM_BOSSES: ReadonlySet<string> = new Set(ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.group).map((k) => roomBossFrames(k)[0]!));
/** The see-through room bosses (by frame 0) → their alpha. */
const ROOM_BOSS_ALPHA: Record<string, number> = Object.fromEntries(ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.alpha !== undefined).map((k) => [roomBossFrames(k)[0]!, ROOM_BOSS_ART[k]!.alpha!]));
/** A room boss's base prop part (by the boss's frame 0), placed against the boss's own rect. */
const ROOM_BOSS_BASE: Record<string, { key: string; base: NonNullable<RoomBossArt['base']> }> = Object.fromEntries(
  ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.base).map((k) => [roomBossFrames(k)[0]!, { key: k, base: ROOM_BOSS_ART[k]!.base! }]),
);
/** Animated content: frame 0's name → its loop. */
const CONTENT_LOOPS: Record<string, { frames: readonly string[]; fps: number }> = {
  [MIMIC_FRAMES[0]!]: { frames: MIMIC_FRAMES, fps: MIMIC_FPS },
  [MIMIC_HD_FRAMES[0]!]: { frames: MIMIC_HD_FRAMES, fps: MIMIC_HD_FPS },
  [JESTER_FRAMES[0]!]: { frames: JESTER_FRAMES, fps: JESTER_FPS },
  [SHRINE_FRAMES[0]!]: { frames: SHRINE_FRAMES, fps: SHRINE_FPS },
  ...Object.fromEntries(ROOM_BOSS_KEYS.map((k) => [roomBossFrames(k)[0]!, { frames: roomBossFrames(k), fps: ROOM_BOSS_ART[k]!.fps }])),
};
const CONTENT_BY_ROLE: Record<'entrance' | 'chestClosed' | 'chestOpen' | 'chestMimic', readonly string[]> = {
  entrance: [ENTRANCE_ROPE], // board-hd-06: the rope in its sunlight shaft (the half-size stairwell retired in board-hd-09)
  chestClosed: ['content_chest_05', 'content_chest_04', 'content_chest_03', 'content_chest_02'], // board-hd-06: the approved HD chest (RD small prop + outline), else earlier takes
  chestOpen: ['content_chest_open_06'], // board-hd-06: the HD chest after its golden rays
  chestMimic: ['content_mimic_06_f00', 'content_mimic_06', 'content_mimic_f00'], // board-hd-06: the HD mimic breathing, its still, else the kit's breathing one
};

/**
 * Room-content configuration (content-kit ticket 10): what a room shows, resolved from its kind + state + the
 * art that exists, before any Pixi object is made. `{ type: 'chest', sprite: 'content_chest_05', label: 'Chest' }`.
 */
export interface RoomContentConfig {
  type: 'entrance' | 'chest' | 'task' | 'boss' | 'empty';
  /** the primary sprite in the centre lane (entrance, chest) */
  sprite?: string;
  /** a task room's enemy in the centre lane */
  enemy?: string;
  /** room-types-17: a special room's props on their decor slots */
  decor?: readonly { name: string; slot: DecorSlotName }[];
  /** room-types-07: the bait's mimic, beside the enemy (or alone in the centre) */
  mimic?: string;
  /** the label text (UI layer, content-kit 9) */
  label: string;
  /** interaction marker: 'unknown' = known but not visited yet */
  marker?: 'unknown';
}

/** room-types-17 (folded into board-hd-06, owner 2026-10-17): the special rooms' board sprites, RD takes in the Board HD style, one at a time. */
const SPECIAL_CONTENT: Partial<Record<RoomKindLike, readonly string[]>> = {
  anvil: ['content_anvil_04', 'content_anvil_03', 'content_anvil_02', 'content_anvil_01'], // 04: 03 without its stone (owner); 03: RD take 4 (the v5 anvil) with the plinth cut short by hand (owner); 02: take 4 as generated; 01: the RD take on the hand-drawn slab
  joker: ['content_joker_f00', 'content_joker_01'], // the idle loop, else the still
  shrine: ['content_shrine_f00', 'content_shrine_01'], // the flame loop, else the still
  altar: ['content_altar_01'],
  vault: ['content_vault_02'], // on the floor in stacks (owner); take 1 on a dais was rejected
  hall: ['content_hall_01'],
  crypt: ['content_crypt_02', 'content_crypt_01'], // crypt-06: the upright sarcophagus — 02 in cold grey granite (owner: the room "feels lackluster"), 01 in the room's browns
};
/**
 * room-types-17 (owner 2026-10-17: "add more stuff … stuff in the corners, item stands, different kinds of racks"): decor
 * slots for a special room's RD props, around the centre subject and clear of the four doorways and the hero's spot
 * (bottom centre). Back slots stand against the top wall, starting at the floor line (the wall band holds the north doorway's
 * footprint). At most 32 px tall: props stay below the hero's ~40 px (owner 2026-10-17: a 39-px rack was "bigger than the
 * character"). Contact = bottom centre, like every content slot.
 */
export type DecorSlotName = 'backLeft' | 'backRight';
export const DECOR_SLOTS: Record<DecorSlotName, ContentSlot> = {
  backRight: { maxW: 38, maxH: 32, cx: FLOOR_RECT.x + FLOOR_RECT.w - 2 - 19, cy: FLOOR_RECT.y + 32, lane: 'right' }, // x 104–142, contact (123, 56)
  backLeft: { maxW: 38, maxH: 32, cx: FLOOR_RECT.x + 2 + 19, cy: FLOOR_RECT.y + 32, lane: 'left' }, // x 18–56, contact (37, 56)
};
/** A special room's props, one per decor slot, each an RD take installed by scripts/content-props.mjs. Empty: the smith's tool
 * rack and forge cooler were removed (owner 2026-10-17: "it really does not fit. just keep the anvil"). */
export const SPECIAL_DECOR: Partial<Record<RoomKindLike, readonly { name: string; slot: DecorSlotName }[]>> = {
};

/**
 * room-types-17 (owner 2026-10-17: the shrine "on the floor is a bit weird"): objects that stand straight on the floor get a
 * floor shadow drawn by the board (never baked into the RD art). The old anvil (content_anvil_01) carries its own under its slab.
 */
export const GROUND_SHADOW: ReadonlySet<string> = new Set(['content_mimic_06_f00', 'content_mimic_06', 'content_chest_05', 'content_chest_open_06', 'content_chest_04', 'content_chest_03', 'content_chest_02', 'content_shrine_01', 'content_shrine_f00', 'content_altar_01', 'content_vault_02', 'content_hall_01', 'content_crypt_01', 'content_crypt_02', 'content_anvil_02', 'content_anvil_03', 'content_anvil_04', ...[...ROOM_BOSSES].filter((n) => ROOM_BOSS_ART[n.replace(/^enemy_|_f00$/g, '')]?.shadow !== false)]);
export const GROUND_SHADOW_ALPHA = 0.4;
/**
 * crypt-06 (owner 2026-10-18: the crypt room "feels lackluster"): a centre subject that sets its room's light. The board
 * draws it over the room shell and under the sprites: cold dark bands stepping in from the walls, and a pale pool round the
 * subject. Stepped rings, never a smooth gradient, so it stays pixel art. Keyed by sprite, like GROUND_SHADOW.
 */
export interface RoomLight {
  /** the dark's colour, and its alpha per ring outside the pool (`reach` = ellipse distance, 1 = the pool's edge) */
  dark: number;
  rings: readonly { reach: number; alpha: number }[];
  /** the alpha beyond the last ring (the walls) */
  outer: number;
  /** the pool's tint inside the first ring */
  pool: { color: number; alpha: number };
  /** the pool's radii and how far below the subject's top its centre sits (fraction of its height) */
  rx: number;
  ry: number;
  cy: number;
  /** the pool breathes (owner 2026-10-18, option B for the crypt): the radii grow by `grow` and the pool's alpha by `glow`, and
   *  back, once per `ms`, eased */
  pulse?: { ms: number; grow: number; glow: number; beat?: 'heart' | 'flicker' | 'uneven' | 'radiate'; to?: number };
  /** the pool as light that falls off from its source instead of one flat disc: `bands` steps from `alpha` at the centre to
   *  the pool's own alpha at its edge; `wave` (0–1) lets `crests` brighter rings travel outward with the `radiate` beat */
  halo?: { bands: number; alpha: number; wave?: number; crests?: number };
}
/** How far the dark reaches past the room's walls (half a corridor), and in how many steps it fades out there. */
export const LIGHT_FADE = GAP / 2;
export const LIGHT_FADE_BANDS = 6;
/** How many pool sizes a breath steps through (each one a cached ring set; the outer ring moves < 1 px per step). */
export const LIGHT_STEPS = 48;
/** The light's breath at `t` ms: a step 0…LIGHT_STEPS, eased in and out (0 = at rest, LIGHT_STEPS = fully grown). */
/** The heartbeat pulse as shares of one beat: the strong thump peaks at `lub`, the weaker (`dub` of its height) `gap` later,
 *  each `w` wide on both sides; the rest of the beat is still. */
export const HEART = { lub: 0.14, gap: 0.2, w: 0.12, dub: 0.6 } as const;
export function lightStep(light: RoomLight, t: number): number {
  if (!light.pulse) return 0;
  if (light.pulse.beat === 'heart') {
    // a heartbeat instead of a breath: a strong thump, a weaker one right after, then a long rest (lub-dub ... lub-dub)
    const p = (((t % light.pulse.ms) + light.pulse.ms) % light.pulse.ms) / light.pulse.ms;
    const bump = (at: number, w: number) => (Math.abs(p - at) < w ? Math.cos(((p - at) / w) * (Math.PI / 2)) ** 2 : 0);
    return Math.round(LIGHT_STEPS * Math.max(bump(HEART.lub, HEART.w), HEART.dub * bump(HEART.lub + HEART.gap, HEART.w)));
  }
  if (light.pulse.beat === 'radiate') { // a ramp, not a swing: the halo's crests only ever travel outward
    const p = (((t % light.pulse.ms) + light.pulse.ms) % light.pulse.ms) / light.pulse.ms;
    return Math.floor(LIGHT_STEPS * p) % LIGHT_STEPS;
  }
  if (light.pulse.beat === 'flicker' || light.pulse.beat === 'uneven') {
    // sums of whole-number waves, so the loop closes on itself: `flicker` is a fire's restless glow (a slow sway with two
    // quicker ripples on it), `uneven` a lopsided swell that never feels regular (the Joker)
    const w = (2 * Math.PI * t) / light.pulse.ms;
    const v = light.pulse.beat === 'flicker' ? 0.5 + 0.28 * Math.sin(2 * w) + 0.16 * Math.sin(5 * w + 1.3) + 0.1 * Math.sin(9 * w + 0.4) : 0.5 + 0.3 * Math.sin(w) + 0.22 * Math.sin(2 * w + 0.9);
    return Math.round(LIGHT_STEPS * Math.min(1, Math.max(0, v)));
  }
  return Math.round(LIGHT_STEPS * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / light.pulse.ms)));
}
const CRYPT_LIGHT: RoomLight = { dark: 0x07080d, rings: [{ reach: 1, alpha: 0 }, { reach: 1.3, alpha: 0.1 }, { reach: 1.62, alpha: 0.2 }, { reach: 1.98, alpha: 0.3 }, { reach: 2.4, alpha: 0.4 }], outer: 0.5, pool: { color: 0xb8c0d0, alpha: 0.045 }, rx: 21, ry: 18, cy: 0.6, pulse: { ms: 3200, grow: 0.18, glow: 0.035 } };
/** room-ambient-light (owner 2026-10-18: "adding ambient stuff to the other rooms like we did with the skeleton room"), one
 *  room at a time. The Cursed Shrine: a sickly green pool round the candles in a green-black dark, a quicker, shallower breath
 *  than the crypt's, one breath per two turns of the 1 s flame loop so light and flames stay in step. */
const SHRINE_LIGHT: RoomLight = { dark: 0x04140a, rings: [{ reach: 1, alpha: 0 }, { reach: 1.3, alpha: 0.1 }, { reach: 1.62, alpha: 0.2 }, { reach: 1.98, alpha: 0.3 }, { reach: 2.4, alpha: 0.4 }], outer: 0.5, pool: { color: 0x58ff70, alpha: 0.12 }, rx: 22, ry: 18, cy: 0.55, pulse: { ms: 2000, grow: 0.1, glow: 0.04 } };
/** The Blood Altar: a deep red pool under the altar in a red-black dark, beating like a slow heart (~38 a minute). */
const ALTAR_LIGHT: RoomLight = { dark: 0x2c0308, rings: [{ reach: 1, alpha: 0 }, { reach: 1.3, alpha: 0.1 }, { reach: 1.62, alpha: 0.2 }, { reach: 1.98, alpha: 0.3 }, { reach: 2.4, alpha: 0.4 }], outer: 0.5, pool: { color: 0xff1c24, alpha: 0.12 }, rx: 27, ry: 21, cy: 0.6, pulse: { ms: 1600, grow: 0.12, glow: 0.07, beat: 'heart' } };
const RINGS = [{ reach: 1, alpha: 0 }, { reach: 1.3, alpha: 0.1 }, { reach: 1.62, alpha: 0.2 }, { reach: 1.98, alpha: 0.3 }, { reach: 2.4, alpha: 0.4 }];
/** The Vault: the gold gives off light — a gold glow falling off from the pile over the floor, in a brown-gold dusk; it
 *  shimmers in brightness, not in size. (First version, one flat pool that grew and shrank: owner 2026-11-16 "a bright circle
 *  that moves but not like it gives off light".) */
const VAULT_LIGHT: RoomLight = { dark: 0x160d02, rings: RINGS.map((r) => ({ reach: r.reach, alpha: r.alpha * 0.9 })), outer: 0.45, pool: { color: 0xffc030, alpha: 0.03 }, rx: 42, ry: 32, cy: 0.6, halo: { bands: 7, alpha: 0.3 }, pulse: { ms: 2400, grow: 0, glow: 0.05 } };
/** The Hall of Champions: warm torchlight falling off from the trophy over the whole floor, the corners in a brown dusk — a
 *  hall of honour, not a tomb. (A first, nearly dark-less version with one flat pool: owner 2026-11-16 "feels flat".) No
 *  light for the Smith's Anvil (owner, same day: "does not need ambient light"). */
const HALL_LIGHT: RoomLight = { dark: 0x140b03, rings: RINGS.map((r) => ({ reach: r.reach, alpha: r.alpha })), outer: 0.5, pool: { color: 0xffb840, alpha: 0.03 }, rx: 44, ry: 34, cy: 0.6, halo: { bands: 7, alpha: 0.32 }, pulse: { ms: 3600, grow: 0.06, glow: 0.03 } };
/** The Joker's Room: a purple pool that slides to green and back on a lopsided swell, in a violet dark. */
const JOKER_LIGHT: RoomLight = { dark: 0x10061a, rings: RINGS, outer: 0.5, pool: { color: 0xb04cff, alpha: 0.13 }, rx: 26, ry: 20, cy: 0.6, pulse: { ms: 2700, grow: 0.12, glow: 0.04, beat: 'uneven', to: 0x4cff7a } };
/** The Ancient Portal: it radiates — light in the portal's own colour (per board, per pair) falls off from the ring over the
 *  floor, and brighter rings travel outward from it (owner 2026-11-16: "like it looks like they radiate the light"). */
const portalLight = (color: number): RoomLight => ({ dark: 0x06070c, rings: RINGS, outer: 0.5, pool: { color, alpha: 0.03 }, rx: 44, ry: 34, cy: 0.5, halo: { bands: 9, alpha: 0.34, wave: 0.45, crests: 2 }, pulse: { ms: 3200, grow: 0, glow: 0, beat: 'radiate' } });
export const PORTAL_LIGHT_COLOR: Record<LabyrinthTheme, readonly [number, number]> = { toa: [0xd9a05a, 0x40d8c8], cox: [0x60f090, 0xffc840], tob: [0xd03040, 0xff9a30] };
export const ROOM_LIGHT: Readonly<Record<string, RoomLight>> = {
  content_crypt_01: CRYPT_LIGHT, content_crypt_02: CRYPT_LIGHT, content_shrine_f00: SHRINE_LIGHT, content_shrine_01: SHRINE_LIGHT, content_altar_01: ALTAR_LIGHT,
  content_vault_02: VAULT_LIGHT,
  content_hall_01: HALL_LIGHT, content_joker_f00: JOKER_LIGHT, content_joker_01: JOKER_LIGHT,
  ...Object.fromEntries((['toa', 'cox', 'tob'] as const).flatMap((t) => [0, 1].map((pair) => [ancientPortalFrames(t, pair)[0]!, portalLight(PORTAL_LIGHT_COLOR[t][pair]!)]))),
};
export interface LightRect extends Rect { color: number; alpha: number }
/** The light of a room whose subject stands at `p`, as one-row runs over the whole cell (the board fills each run); `step`
 *  = the breath (`lightStep`), 0 at rest. */
export function roomLight(light: RoomLight, p: Rect, step = 0, doors: Doors = ALL_DOORS): LightRect[] {
  const cx = p.x + p.w / 2, cy = p.y + p.h * light.cy;
  const k = step / LIGHT_STEPS, grow = 1 + (light.pulse?.grow ?? 0) * k, rx = light.rx * grow, ry = light.ry * grow;
  // a pool with a second colour (`pulse.to`, the Joker) fades out in the first and back in as the second: a straight blend
  // of purple and green passes through grey
  const two = light.pulse?.to !== undefined, base = light.pool.alpha + (light.pulse?.glow ?? 0) * k;
  const pool = { color: two && k >= 0.5 ? light.pulse!.to! : light.pool.color, alpha: two ? Math.round(base * Math.abs(1 - 2 * k) * 1000) / 1000 : base };
  const at = (x: number, y: number): { color: number; alpha: number } => {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d < light.rings[0]!.reach) {
      const h = light.halo;
      if (!h) return pool;
      const mid = (Math.floor((d / light.rings[0]!.reach) * h.bands) + 0.5) / h.bands; // the band's middle, 0 centre … 1 edge
      const crest = h.wave ? 1 + h.wave * Math.cos(2 * Math.PI * (mid * (h.crests ?? 1) - k)) : 1;
      // the pulse's glow lifts the whole halo, centre to edge (a source that brightens, not an edge that does)
      return { color: pool.color, alpha: Math.round(((light.pool.alpha + (h.alpha - light.pool.alpha) * (1 - mid) ** 1.5) * crest + (pool.alpha - light.pool.alpha)) * 1000) / 1000 };
    }
    const ring = light.rings.find((r) => d < r.reach);
    return { color: light.dark, alpha: ring ? ring.alpha : light.outer };
  };
  // beyond the walls the dark fades out in LIGHT_FADE_BANDS steps over the near half of each corridor (owner 2026-10-18: the
  // shadow "starts abruptly to the next room"), so it never stops dead against a lit corridor; only on the corridors of the
  // room's doors, never on the board around it (that read as a drop shadow round the room)
  const inH = (y: number) => y >= CORRIDOR_H.y && y < CORRIDOR_H.y + CORRIDOR_H.h, inV = (x: number) => x >= CORRIDOR_V.x && x < CORRIDOR_V.x + CORRIDOR_V.w;
  const inCorridor = (x: number, y: number) =>
    (x < 0 && doors.west && inH(y)) || (x >= CELL && doors.east && inH(y)) || (y < 0 && doors.north && inV(x)) || (y >= CELL && doors.south && inV(x));
  const none = { color: light.dark, alpha: 0 };
  const shade = (x: number, y: number): { color: number; alpha: number } => {
    const out = Math.max(-x, -y, x - (CELL - 1), y - (CELL - 1));
    if (out <= 0) return at(x, y);
    if (!inCorridor(x, y)) return none;
    const band = Math.floor(((out - 1) * LIGHT_FADE_BANDS) / LIGHT_FADE);
    return { color: light.dark, alpha: Math.round(light.outer * (1 - (band + 1) / (LIGHT_FADE_BANDS + 1)) * 1000) / 1000 };
  };
  const runs: LightRect[] = [];
  for (let y = -LIGHT_FADE; y < CELL + LIGHT_FADE; y++) {
    let start = -LIGHT_FADE, cur = shade(-LIGHT_FADE, y);
    for (let x = -LIGHT_FADE + 1; x <= CELL + LIGHT_FADE; x++) {
      const next = x < CELL + LIGHT_FADE ? shade(x, y) : null;
      if (next && next.color === cur.color && next.alpha === cur.alpha) continue;
      if (cur.alpha > 0) runs.push({ x: start, y, w: x - start, h: 1, ...cur });
      if (next) { start = x; cur = next; }
    }
  }
  return runs;
}
/**
 * Where an object touches the floor, as columns of its sprite (x from the sprite's left edge, w wide), when that is not
 * its whole width. The anvil stands on its feet (columns 15–42 of 50); its horn hangs in the air to the left
 * (owner 2026-10-17: the shadow under the whole sprite "is not aligned with it at all").
 */
export const SHADOW_FOOT: Readonly<Record<string, ShadowFoot | readonly ShadowFoot[]>> = {
  content_anvil_04: { x: 15, w: 28 },
  ...Object.fromEntries(ROOM_BOSS_KEYS.filter((k) => ROOM_BOSS_ART[k]!.shadow).map((k) => [roomBossFrames(k)[0]!, ROOM_BOSS_ART[k]!.shadow!])), // task-pool-04
};
/**
 * The floor shadow under a part as crisp pixel rows (a flat ellipse, 2 px wider than its footprint on each side, 3 rows
 * down and 2 up from its bottom edge): drawn under the part, so only the rim beside and below it shows. The footprint is
 * the part's whole width unless SHADOW_FOOT names the columns that stand on the floor (and `lift`: how many rows above the
 * bottom edge its feet end, when only a few claw tips reach that edge).
 */
/**
 * Objects with an uneven bottom (a hoard: stacks, a heap, gems and loose coins in front) get a CONTACT shadow under every
 * downward-facing edge that rests on the floor, instead of one flat ellipse at the lowest pixel, which left the stacks
 * floating (owner 2026-10-18: "it looks like the stack is floating now"). `from`: the first sprite row that stands on the
 * floor (edges above it hang in the air, e.g. the goblet's cup); the edges are taken from the art by roomKit.test.ts.
 */
export const SHADOW_CONTOUR: Readonly<Record<string, { from: number }>> = {
  content_vault_02: { from: 19 },
  // board-hd-06: the HD chest in three-quarter view; its bottom edge climbs up the side panel on the left and to the back
  // corner on the right, so one flat ellipse at its lowest row left those edges in the air (owner 2026-10-23: "it looks like
  // its floating again")
  content_chest_02: { from: 30 },
  content_chest_04: { from: 30 }, // the oak chest's side panel slants up on the left
  content_mimic_06: { from: 21 }, // the HD mimic stands at an angle; its lid overhangs the box on the left (rows above 21 are in the air)
  content_mimic_06_f00: { from: 22 }, // its breathing loop: the same art one row lower (the lid's headroom)
};
/** The contact-shadow edges as per-column rows (opaque pixel with a transparent pixel below), filled in from the art. */
export const SHADOW_EDGES: Readonly<Record<string, readonly (readonly number[])[]>> = {
  // node: per column x, every row y >= from where the art is opaque and the pixel below is not (checked against art/gen)
  content_vault_02: [[19], [19, 27], [20, 28], [20, 28], [20, 23, 28], [20, 23, 29], [22, 29], [29], [26], [23], [24], [25], [25, 30], [25, 31], [25, 32], [32], [32], [26, 31], [26, 30], [26], [27], [27], [27], [26], [26], [26], [26], [25], [27], [28], [28], [28], [28], [28], [28], [28], [29], [22, 30], [21, 30], [20, 30], [20, 29], [19, 28]],
  content_chest_02: [[30],[31],[32],[32],[33],[34],[35],[36],[37],[37],[38],[39],[39],[39],[39],[39],[39],[39],[38],[38],[38],[38],[38],[37],[37],[37],[37],[36],[36],[36],[36],[36],[35],[35],[35],[35],[35],[35],[34],[34],[33],[33]],
  content_mimic_06: [[], [], [21], [22], [23], [24], [25], [26], [26], [27], [27], [27], [27], [26], [26], [26], [26], [26], [26], [26], [25], [25], [26], [26], [26], [26], [26], [26], [26], [25], [24]],
  content_mimic_06_f00: [[], [], [22], [23], [24], [25], [26], [27], [27], [28], [28], [28], [28], [27], [27], [27], [27], [27], [27], [27], [26], [26], [27], [27], [27], [27], [27], [27], [27], [26], [25]],
  content_chest_04: [[30],[31],[31],[32],[33],[33],[34],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35],[35]],
};
/** Contact-shadow depth below each edge, and its spread past the outermost columns. */
const CONTOUR_DEPTH = 2, CONTOUR_SPREAD = 2;
function contourShadow(p: Rect, cols: readonly (readonly number[])[]): Rect[] {
  const rows: Rect[] = [];
  const at = (x: number, y: number) => rows.push({ x: p.x + x, y: p.y + y + 1, w: 1, h: CONTOUR_DEPTH });
  cols.forEach((edges, x) => edges.forEach((y) => at(x, y)));
  const first = cols.findIndex((e) => e.length), last = cols.length - 1 - [...cols].reverse().findIndex((e) => e.length);
  for (let d = 1; d <= CONTOUR_SPREAD; d++) { at(first - d, Math.max(...cols[first]!)); at(last + d, Math.max(...cols[last]!)); }
  return rows;
}
export function groundShadow(p: Rect & { name?: string }): Rect[] {
  const edges = p.name && SHADOW_EDGES[p.name];
  if (edges) return contourShadow(p, edges);
  const feet = (p.name && SHADOW_FOOT[p.name]) || { x: 0, w: p.w };
  return Array.isArray(feet) ? feet.flatMap((f: ShadowFoot) => ovalShadow(p, f)) : ovalShadow(p, feet as ShadowFoot);
}
function ovalShadow(p: Rect, foot: ShadowFoot): Rect[] {
  // `ry`: a deeper oval centred `lift` rows up, for a creature whose feet stand at different depths (Hydra: its back foot
  // ends 11 rows above its front foot)
  const rx = foot.w / 2 + 2, ry = foot.ry ?? 3, up = foot.ry ?? 2, cx = p.x + foot.x + foot.w / 2, cy = p.y + p.h - 1 - (foot.lift ?? 0);
  const rows: Rect[] = [];
  for (let dy = -up; dy <= ry; dy++) {
    const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half > 0) rows.push({ x: Math.round(cx - half), y: cy + dy, w: 2 * half, h: 1 });
  }
  return rows;
}

/** room-types-17: special-room sprites that are standing FIGURES, not objects — drawn on the enemy slot (40 × 48, on the floor), like a monster. */
export const SPECIAL_FIGURES: ReadonlySet<string> = new Set(['content_joker_f00', 'content_joker_01']); // the sinister jester (owner 2026-10-17)

/**
 * board-hd-05 ambience A (owner 2026-10-23: rooms should feel "more cohesive or alive"; sconce + flame approved 2026-10-24): a pair
 * of RD wall sconces in the top wall band of one room in SCONCE_SHARE, each centred in a plain brick gap of `wall_top_01` (x 40–69
 * and 90–110, either side of the ankh panel), their flames out of step. A north doorway (x 56–103) takes most of both gaps, so
 * those rooms get none. Each throws a small warm glow (`sconceGlow`).
 */
export const SCONCE_FRAMES = Array.from({ length: 8 }, (_, f) => `ambience_sconce_f${String(f).padStart(2, '0')}`);
export const SCONCE_FPS = 8;
export const SCONCE = { w: 8, h: 23 } as const;
export const SCONCE_X = [50, 96] as const;
/** The plain brick gaps of the top band (cell x, inclusive) the sconces stand in. */
export const SCONCE_GAPS = [[40, 69], [90, 110]] as const;
export const SCONCE_SHARE = 3;
export function sconceParts(key: string, available: readonly string[], doors: Doors = ALL_DOORS): Part[] {
  if (doors.north || !SCONCE_FRAMES.every((n) => available.includes(n)) || hash(key + ':sconce') % SCONCE_SHARE !== 0) return [];
  return SCONCE_X.map((x, i) => ({ name: SCONCE_FRAMES[0]!, x, y: 0, ...SCONCE, layer: 'overlay', frames: SCONCE_FRAMES, fps: SCONCE_FPS, phase: i * 3 }));
}
/** The sconce's glow: stepped warm rings round its flame (pixel art, no gradient), over the wall and the floor's top edge. */
export const SCONCE_GLOW = { color: 0xffa040, cy: 6, rings: [{ r: 7, alpha: 0.26 }, { r: 13, alpha: 0.16 }, { r: 20, alpha: 0.09 }, { r: 28, alpha: 0.04 }] } as const;
/** board-ambience-per-theme (owner 2026-11-16: cobwebs "in all corners", then "it should vary per room, semi random"): a ToB
 *  room's corner cobwebs. Each floor corner decides for itself from the room's key: nothing (9 in 20), the big web (6 in 20) or
 *  the small one (5 in 20) — so rooms have none to four, in any mix. Drawn in their own pale colour, over the floor. */
export const COBWEB = { size: 32, none: 9, big: 6, of: 20 } as const; // RD's webs (PROMPTS 294) on 32-px corner cells: big = 32 px of it, small = 21
export const COBWEB_ART = (['a', 'b'] as const).flatMap((v) => (['tl', 'tr', 'bl', 'br'] as const).map((c) => `ambience_web_${v}_${c}`));
export function cobwebParts(key: string): Part[] {
  const F = FLOOR_RECT, S = COBWEB.size;
  return (['tl', 'tr', 'bl', 'br'] as const).flatMap((c, i): Part[] => {
    const h = hash(`${key}:web:${i}`) % COBWEB.of;
    if (h < COBWEB.none) return [];
    return [{ name: `ambience_web_${h < COBWEB.none + COBWEB.big ? 'a' : 'b'}_${c}`, x: c[1] === 'l' ? F.x : F.x + F.w - S, y: c[0] === 't' ? F.y : F.y + F.h - S, w: S, h: S, layer: 'overlay', untinted: true }];
  });
}
/** board-ambience-per-theme (owner 2026-11-16: the CoX crystals "need to be more clusters and they need something to hold on
 *  to, if it fits on the floor flat it looks weird"): crystal clusters growing out of a rock base, as in the Olm's cave, standing
 *  in a room's corners against the walls. Each corner decides for itself (6 in 20), at most two per room; the right-hand ones
 *  are mirrored. Drawn in their own colours, over the floor. */
export const CRYSTAL = { w: 22, h: 31, chance: 6, of: 20, max: 2, topDrop: 34 } as const;
export const CRYSTAL_ART = ['ambience_crystal_1', 'ambience_crystal_1_r', 'ambience_crystal_2', 'ambience_crystal_2_r'] as const;
export function crystalParts(key: string): Part[] {
  const F = FLOOR_RECT, C = CRYSTAL;
  return (['tl', 'tr', 'bl', 'br'] as const).flatMap((c, i): Part[] => {
    const h = hash(`${key}:crystal:${i}`);
    if (h % C.of >= C.chance) return [];
    const left = c[1] === 'l', bottom = c[0] === 't' ? F.y + C.topDrop : F.y + F.h; // the top ones stand a little down the side wall, clear of the carved band
    return [{ name: `ambience_crystal_${1 + ((h >>> 8) % 2)}${left ? '' : '_r'}`, x: left ? F.x : F.x + F.w - C.w, y: bottom - C.h, w: C.w, h: C.h, layer: 'overlay', untinted: true }];
  }).slice(0, C.max);
}
/** board-ambience-per-theme: the wall light per board — ToA the torch (tinted with the wall), ToB a purple flame, CoX a green
 *  crystal; the last two carry the board's stone tint in their pixels and are drawn untinted, with their own glow colour. */
const sconceOf = (t: string) => Array.from({ length: 8 }, (_, i) => `ambience_sconce_${t}_f0${i}`);
export const SCONCE_ART: Record<'toa' | 'tob' | 'cox', { frames: readonly string[]; glow: number; own: boolean }> = {
  toa: { frames: SCONCE_FRAMES, glow: SCONCE_GLOW.color, own: false },
  tob: { frames: sconceOf('tob'), glow: 0xa860ff, own: true },
  cox: { frames: sconceOf('cox'), glow: 0x60f090, own: true },
};
export function sconceGlow(p: Rect): LightRect[] {
  const cx = p.x + p.w / 2, cy = p.y + SCONCE_GLOW.cy, R = SCONCE_GLOW.rings.at(-1)!.r;
  const runs: LightRect[] = [];
  for (let y = Math.max(0, Math.floor(cy - R)); y < Math.min(CELL, Math.ceil(cy + R)); y++) {
    let start = 0, cur: number | undefined;
    for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(CELL, Math.ceil(cx + R)); x++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
      const a = x < Math.min(CELL, Math.ceil(cx + R)) ? SCONCE_GLOW.rings.find((r) => d < r.r)?.alpha : undefined;
      if (a === cur) continue;
      if (cur !== undefined) runs.push({ x: start, y, w: x - start, h: 1, color: SCONCE_GLOW.color, alpha: cur });
      start = x; cur = a;
    }
  }
  return runs;
}
/** room-types-07: how far the bait mimic and the enemy step apart from the centre (mimic 36–68, enemy 76–116 on a 160 cell). */
export const BAIT_PAIR_SHIFT = 16;

/** Resolve a room's content config: first available sprite per role, enemies only in task rooms. */
export function resolveContent(content: RoomContent, available: readonly string[], label = '', marker?: 'unknown'): RoomContentConfig {
  const role = content.kind === 'start' ? 'entrance' : content.kind === 'chest' ? (content.chestEmptied ? 'chestOpen' : content.chestMimic ? 'chestMimic' : 'chestClosed') : undefined;
  const special = SPECIAL_CONTENT[content.kind]?.find((n) => available.includes(n)); // room-types-17: a special room's own sprite, once it exists
  const byRole = role ? (CONTENT_BY_ROLE[role].find((n) => available.includes(n)) ?? (role === 'chestMimic' ? CONTENT_BY_ROLE.chestClosed.find((n) => available.includes(n)) : undefined)) : undefined;
  const sprite = special ?? byRole;
  const group = multiRoomBosses(content.enemy); // a multi-boss room: every boss's art must exist
  const has = (n: string) => available.includes(n) && !!CONTENT[n];
  const enemy = content.kind === 'task' && content.enemy && (group ? group.every((key) => has(roomBossFrames(key)[0]!)) : has(content.enemy)) ? content.enemy : undefined;
  // special rooms (room-types-01) have no content art yet (room-types-17): an empty room, never a Monster Room
  const type: RoomContentConfig['type'] = content.kind === 'start' ? 'entrance' : content.kind === 'chest' ? 'chest' : content.kind === 'boss' ? 'boss' : content.kind !== 'task' ? 'empty' : enemy || label ? 'task' : 'empty';
  const mimic = content.kind === 'task' && content.baitMimic ? CONTENT_BY_ROLE.chestMimic.find((n) => available.includes(n)) : undefined;
  const decor = SPECIAL_DECOR[content.kind]?.filter((d) => available.includes(d.name));
  return { type, sprite, enemy, label, marker, ...(mimic ? { mimic } : {}), ...(decor?.length ? { decor } : {}) };
}

/** The sprite parts of a content config, each standing on its slot's contact point (placement rules, ticket 4). */
export function configParts(config: RoomContentConfig): Part[] {
  const parts: Part[] = [];
  if (config.sprite === ENTRANCE_ROPE) parts.push({ name: ENTRANCE_ROPE, ...ROPE_AT, layer: 'content', shaft: true }); // its own spot: hangs from the top edge
  const put = (name: string | undefined, slot: ContentSlot) => {
    const size = name ? CONTENT[name] : undefined;
    const under = name && size ? ROOM_BOSS_BASE[name] : undefined; // task-pool-04: the boss's prop (Zulrah's puddle) goes first, under it
    if (under) { const r = slotRect(slot, size!.w, size!.h), b = under.base, frames = roomBossBaseFrames(under.key); parts.push({ name: frames[0]!, x: r.x + b.x, y: slot.cy + b.y, w: b.w, h: b.h, layer: 'content', frames, fps: b.fps, phase: 0 }); }
    if (name && size) parts.push({ name, ...slotRect(slot, size.w, size.h), layer: 'content', ...(CONTENT_LOOPS[name] ? { ...CONTENT_LOOPS[name], phase: 0 } : {}), ...(GROUND_SHADOW.has(name) ? { shadow: true } : {}), ...(ROOM_LIGHT[name] ? { light: true } : {}), ...(ROOM_BOSS_ALPHA[name] !== undefined ? { alpha: ROOM_BOSS_ALPHA[name] } : {}) });
  };
  if (config.sprite !== ENTRANCE_ROPE) put(config.sprite, config.sprite && SPECIAL_FIGURES.has(config.sprite) ? CONTENT_SLOTS.enemy : CONTENT_SLOTS.primary);
  // room-types-07: with a bait mimic the pair shares the centre lane — the mimic left, the enemy right, one baseline
  const pair = config.mimic && config.enemy ? BAIT_PAIR_SHIFT : 0;
  put(config.mimic, pair ? { ...CONTENT_SLOTS.enemy, cx: CONTENT_SLOTS.enemy.cx - pair } : CONTENT_SLOTS.primary);
  const group = multiRoomBosses(config.enemy), enemySlot = pair ? { ...CONTENT_SLOTS.enemy, cx: CONTENT_SLOTS.enemy.cx + pair } : CONTENT_SLOTS.enemy;
  // task-pool-04: a multi-boss room's bosses all stand on the enemy spot like a single room's boss; the board shows one at a time
  if (group) group.forEach((key, i) => { const from = parts.length; put(roomBossFrames(key)[0], enemySlot); for (let j = from; j < parts.length; j++) parts[j] = { ...parts[j]!, turn: { i, n: group.length } }; });
  else put(config.enemy, pair ? { ...CONTENT_SLOTS.enemy, cx: CONTENT_SLOTS.enemy.cx + pair } : CONTENT_SLOTS.enemy);
  for (const d of config.decor ?? []) put(d.name, DECOR_SLOTS[d.slot]);
  return parts;
}

/** The content-layer parts of a room by kind (entrance, closed / opened chest, a task room's enemy). */
export function contentParts(content: RoomContent, available: readonly string[]): Part[] {
  return configParts(resolveContent(content, available));
}
