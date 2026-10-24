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
import wearOverlays from './wearOverlays.json';
import wardenChunks from './wardenChunks.json';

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
  /** animated part: its frames in order (`name` is frame 0), played at `fps`, starting at frame `phase` */
  frames?: readonly string[];
  fps?: number;
  phase?: number;
  /** room-types-17: draw a pixel floor shadow under this part (`groundShadow`) */
  shadow?: boolean;
  /** crypt-06: this part lights its room (`ROOM_LIGHT`, drawn under the room's sprites by `roomLight`) */
  light?: boolean;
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
/** Target size of a boss sprite (≈ 2 × an enemy, boss-teleport 5): front-facing, standing on BOSS_CONTACT. */
export const BOSS_SPRITE = { w: 84, h: 100 } as const;
/** A boss's art: its sprite, the idle loop played while it waits / is fought, and the pieces it crumbles into. */
export interface BossArt {
  sprite: string;
  /** the same sprite with its light gone out (the death) */
  dead: string;
  idle: readonly string[];
  idleFps: number;
  /** 4 × 4 authored-px blocks × the death chunk that has pixels in them, [x, y, index into `names`] in authored px — the
   * sprite is split per pixel (scripts/warden-kit.mjs), each chunk's pixels in `<sprite|dead>_p_<chunk>` */
  pieces: { w: number; h: number; names: readonly string[]; chunks: readonly (readonly number[])[] };
}
/** Each labyrinth's boss by theme (boss-teleport 5); the board summary carries only the theme, so the silhouette
 * before arrival needs no room data. Themes without art simply show an empty dais. */
export const BOSS_ART: Partial<Record<LabyrinthTheme, BossArt>> = {
  toa: { sprite: 'boss_warden_01', dead: 'boss_warden_01_dead', idle: Array.from({ length: 12 }, (_, i) => `boss_warden_01_idle_f${String(i + 1).padStart(2, '0')}`), idleFps: 6, pieces: wardenChunks },
};

/**
 * The boss's death (boss-death-02, owner brief 2026-09-30: "an ancient stone guardian collapsing under its own weight,
 * not an enemy disintegrating"). The sprite is cut into 8-px blocks (4 × 4 authored px) and every block belongs to a
 * structural SECTION that moves as one rigid piece until the crumble, so the Warden stays whole and recognizable:
 *   stagger  — the killing blow: a hit-stop with a 2-px shake
 *   collapse — its weight gives: the upper body sinks (head deepest, into the shoulders), the knees buckle, the silhouette
 *              compresses downward, accelerating like a falling weight
 *   break    — the big sections separate: the chest cracks apart, the forearms slide off, the shoulder blocks drop
 *   crumble  — (owner, 2026-09-30: "a few larger heavy stone chunks rather than small debris"; then "let them roll across
 *              the floor") it breaks into four large rigid CHUNKS: the cracked torso crashes down over its buckled legs and
 *              stays as the central pile; the arms topple outward about their foot corners, hit the floor and skid on at
 *              different distances; the head drops onto the torso, bounces, rolls off onto its side and lands on the
 *              floor in front. A roll is always a quarter turn, so every chunk comes to rest exactly on the pixel grid
 *              (the in-between angles only show while it moves); heavy: gravity drops, ease-in topples, one or two small
 *              hops, short ease-out skids. The legs + feet stay as the base. A few chips and a little dust (renderer).
 * Pure and deterministic: the open room shows the same remains. Times in ms from the killing blow.
 */
export const DEATH = { staggerMs: 150, collapseMs: 450, breakMs: 350, crumbleMs: 850, gravity: 0.0012, piece: 8 } as const;
export const DEATH_AT = { collapse: DEATH.staggerMs, break: DEATH.staggerMs + DEATH.collapseMs, crumble: DEATH.staggerMs + DEATH.collapseMs + DEATH.breakMs } as const;
export type DeathSection = 'head' | 'chestL' | 'chestR' | 'armUpperL' | 'armUpperR' | 'armLowerL' | 'armLowerR' | 'hips' | 'legs' | 'feet';
/** How far each section has sunk when the collapse ends (screen px), and the order they are drawn in (back → front). */
const SINK: Record<DeathSection, number> = { head: 24, chestL: 20, chestR: 20, armUpperL: 20, armUpperR: 20, armLowerL: 8, armLowerR: 8, hips: 12, legs: 6, feet: 0 };
const Z: Record<DeathSection, number> = { head: 0, feet: 1, legs: 2, hips: 3, chestL: 4, chestR: 4, armLowerL: 5, armLowerR: 5, armUpperL: 6, armUpperR: 6 };
/** Which section an authored 4 × 4 block (top-left ax, ay) belongs to — the Warden's anatomy (scripts/warden-kit.mjs). */
export function deathSection(ax: number, ay: number): DeathSection {
  const cx = ax + 2;
  if (ay >= 36 && cx >= 9 && cx <= 33) return ay >= 44 ? 'feet' : 'legs';
  if (ay >= 12 && cx < 10) return ay < 28 ? 'armUpperL' : 'armLowerL';
  if (ay >= 12 && cx > 32) return ay < 28 ? 'armUpperR' : 'armLowerR';
  if (ay < 12) return 'head';
  if (ay < 28) return cx < 21 ? 'chestL' : 'chestR';
  return 'hips';
}
const snap2 = (v: number) => Math.round(v / 2) * 2;
/** Is the boss's inner light (red eye + core) still on at `t`? It gutters out with the killing blow: off, a last flicker, gone. */
export const deathLit = (t: number) => t < 60 || (t >= 110 && t < 150);
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** A section's rigid offset at `t` (stagger shake, collapse sink, break separation), before any block breaks loose. */
export function sectionOffset(sec: DeathSection, t: number): { x: number; y: number } {
  if (t < DEATH_AT.collapse) return { x: t <= 0 ? 0 : [2, -2, 2, -1, 1][Math.min(4, Math.floor(t / 30))]!, y: 0 };
  const u = clamp01((t - DEATH_AT.collapse) / DEATH.collapseMs);
  let x = 0, y = SINK[sec] * u * u; // accelerating: a weight giving way
  const v = clamp01((t - DEATH_AT.break) / 120); // the cracks open
  const side = sec.endsWith('L') ? -1 : 1;
  if (sec === 'chestL' || sec === 'chestR') { x += 2 * side * v; y += 2 * v; }
  else if (sec === 'head') y += 2 * v;
  else if (sec === 'armLowerL' || sec === 'armLowerR') { x += 4 * side * v; y += 2 * v; } // the forearms slide off the body
  else if (sec === 'armUpperL' || sec === 'armUpperR') { // the shoulder blocks break away and drop onto them
    const rel = DEATH_AT.break + (side < 0 ? 40 : 120), w = Math.max(0, t - rel);
    const drop = Math.min(16, 0.5 * DEATH.gravity * w * w);
    x += 3 * side * (drop / 16); y += drop;
  }
  return { x: snap2(x), y: snap2(y) };
}

export type DeathChunk = 'base' | 'torso' | 'armL' | 'armR' | 'head';
/** The image a death block is cut from: only its chunk's pixels, lit or with the light gone out. */
export const deathPartSprite = (art: BossArt, chunk: DeathChunk, lit: boolean) => `${lit ? art.sprite : art.dead}_p_${chunk}`;
/** The section a block of `chunk` moves with before the crumble (its own block's section when that belongs to the chunk). */
export function chunkSection(chunk: DeathChunk, ax: number, ay: number): DeathSection {
  const own = deathSection(ax, ay);
  if (deathChunk(own) === chunk) return own;
  switch (chunk) {
    case 'base': return ay >= 44 ? 'feet' : 'legs';
    case 'head': return 'head';
    case 'armL': return ay < 28 ? 'armUpperL' : 'armLowerL';
    case 'armR': return ay < 28 ? 'armUpperR' : 'armLowerR';
    default: return ay >= 28 ? 'hips' : ax + 2 < 21 ? 'chestL' : 'chestR';
  }
}
/** Which large chunk a section's block ends up in. */
export function deathChunk(section: DeathSection): DeathChunk {
  switch (section) {
    case 'legs': case 'feet': return 'base';
    case 'head': return 'head';
    case 'chestL': case 'chestR': case 'hips': return 'torso';
    case 'armUpperL': case 'armLowerL': return 'armL';
    default: return 'armR';
  }
}
/**
 * How each chunk breaks away (owner, 2026-09-30: "the large chunks must visibly roll / slide across the floor — 20–40 % of
 * the boss's width, different directions and distances, rotating, asymmetric"). Boss width = 84 px. In order: breaks
 * loose `delay` after the crumble starts → falls under gravity with sideways momentum (`fallX` px) while turning `tip`
 * quarter turns (±: clockwise / anticlockwise) → hits the floor `floor` px below the contact line (toward the front of the
 * dais) with a hop (`hop` px) and a rock (`rock` rad) → slides / tumbles on (`slide` px, turning `roll` more quarter turns;
 * a tumbling chunk rides up over its edge, never through the floor) and scrapes to a stop. Rotation is about the
 * chunk's centre; every rest is a whole number of quarter turns, so the remains are pixel-exact.
 */
interface ChunkFall { delay: number; fallX: number; tip: number; floor: number; hop: number; rock: number; slide: { x: number; y: number }; roll: number; slideMs: number;
  /** extra turn (rad) it picks up while it scrapes along, easing back square as it stops (0 = none) */
  twist?: number;
  /** 'dig': a heavy piece that bites into the floor and stops short with a small jolt, instead of gliding to a halt */
  stop?: 'dig' }
const CHUNK_FALL: Record<Exclude<DeathChunk, 'base'>, ChunkFall> = {
  torso: { delay: 0, fallX: 0, tip: 0, floor: 0, hop: 2, rock: 0.05, slide: { x: -6, y: 0 }, roll: 0, slideMs: 180 }, // the heavy core: slumps and stops — the pile
  armL: { delay: 40, fallX: -10, tip: -1, floor: 14, hop: 3, rock: 0.1, slide: { x: -20, y: 4 }, roll: 0, slideMs: 360, twist: -0.22 }, // tips over leftward, scrapes out, twisting, travels on ≈ 39 %
  armR: { delay: 110, fallX: 8, tip: 1, floor: 4, hop: 2, rock: 0.08, slide: { x: 12, y: 0 }, roll: 0, slideMs: 150, stop: 'dig' }, // the other way, later, bites in and stops dead ≈ 30 %
  head: { delay: 70, fallX: 10, tip: 0, floor: 30, hop: 3, rock: 0.12, slide: { x: 26, y: 2 }, roll: 2, slideMs: 360, twist: 0.18 }, // off the top, tumbles end over end, over-rolls a touch ≈ 43 %
};
const HOP_MS = 90;

/** A chunk's rigid motion: its centre and rotation `t` ms after the killing blow. */
export interface ChunkMotion {
  release: number; land: number; end: number;
  /** centre at release; its size then (for riding up over its edge while it turns) */
  cx: number; cy: number; w: number; h: number;
  floorY: number; fallX: number; tip: number; hop: number; rock: number; slide: { x: number; y: number }; roll: number; twist: number; dig: boolean;
}
/** The chunk's footprint where it hits the floor: centre x and half its width then (the renderer puffs dust along it). */
export const chunkFootprint = (m: ChunkMotion) => { const r = m.tip * (Math.PI / 2); return { x: m.cx + m.fallX, y: m.floorY, half: (Math.abs(Math.cos(r)) * m.w + Math.abs(Math.sin(r)) * m.h) / 2 }; };
const halfHeight = (m: ChunkMotion, rot: number) => (Math.abs(Math.cos(rot)) * m.h + Math.abs(Math.sin(rot)) * m.w) / 2;
export function chunkAt(m: ChunkMotion, t: number): { x: number; y: number; rot: number } {
  const Q = Math.PI / 2;
  if (t < m.land) { // falling: momentum sideways, turning faster as it goes
    const u = t - m.release, k = clamp01(u / (m.land - m.release)), rot = m.tip * Q * k * k;
    return { x: m.cx + m.fallX * k, y: Math.min(m.cy + 0.5 * DEATH.gravity * u * u, m.floorY - halfHeight(m, rot)), rot };
  }
  const u = clamp01((t - m.land) / (m.end - m.land));
  const e = m.dig ? 1 - (1 - u) ** 1.4 : 1 - (1 - u) ** 3; // the scrape: gliding to a halt — or, dug in, still moving when it stops dead
  const rot = (m.tip + m.roll * e) * Q + (u < 1 ? m.rock * Math.sin(u * Math.PI * 3) * (1 - u) + m.twist * Math.sin(Math.PI * u) * (1 - u * u) : 0);
  const jolt = m.dig ? hop(1, (t - m.end + 60) / 60) : 0; // the dead stop: its far end kicks up a pixel
  const hopY = hop(m.hop, (t - m.land) / HOP_MS) + jolt;
  return { x: m.cx + m.fallX + m.slide.x * e, y: m.floorY + m.slide.y * e - halfHeight(m, rot) + hopY, rot };
}
const hop = (h: number, u: number) => (u > 0 && u < 1 ? -h * Math.sin(Math.PI * u) : 0);

export interface CrumblePiece {
  /** source rect origin inside the sprite, screen px */
  sx: number; sy: number;
  section: DeathSection; chunk: DeathChunk; z: number;
  /** standing position, screen px inside the boss room */
  x0: number; y0: number;
  /** when its chunk breaks loose (Infinity: the base, which never moves) */
  release: number;
  /** its top-left relative to the chunk's centre once loose, and the chunk's motion (null: the base) */
  lx: number; ly: number; motion: ChunkMotion | null;
}
export function crumblePlan(art: BossArt): CrumblePiece[] {
  const { w, h, chunks } = art.pieces, W = w * 2, H = h * 2, P = DEATH.piece;
  const left = BOSS_CONTACT.x - W / 2, top = BOSS_CONTACT.y - H;
  const pieces: CrumblePiece[] = chunks.map(([ax, ay, ci]) => {
    const chunk = (art.pieces.names[ci!] as DeathChunk | undefined) ?? deathChunk(deathSection(ax!, ay!)), section = chunkSection(chunk, ax!, ay!);
    return { sx: ax! * 2, sy: ay! * 2, section, chunk, z: Z[section], x0: left + ax! * 2, y0: top + ay! * 2, release: Infinity, lx: 0, ly: 0, motion: null };
  });
  for (const [chunk, f] of Object.entries(CHUNK_FALL) as [Exclude<DeathChunk, 'base'>, ChunkFall][]) {
    const mine = pieces.filter((p) => p.chunk === chunk);
    if (!mine.length) continue;
    const release = DEATH_AT.crumble + f.delay;
    const at = mine.map((p) => { const o = sectionOffset(p.section, release); return { x: p.x0 + o.x, y: p.y0 + o.y }; });
    const x0 = Math.min(...at.map((q) => q.x)), x1 = Math.max(...at.map((q) => q.x + P)), y0 = Math.min(...at.map((q) => q.y)), y1 = Math.max(...at.map((q) => q.y + P));
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, floorY = BOSS_CONTACT.y + f.floor;
    const motion: ChunkMotion = { release, land: 0, end: 0, cx, cy, w: x1 - x0, h: y1 - y0, floorY, fallX: f.fallX, tip: f.tip, hop: f.hop, rock: f.rock, slide: f.slide, roll: f.roll, twist: f.twist ?? 0, dig: f.stop === 'dig' };
    const restHalf = halfHeight(motion, f.tip * (Math.PI / 2));
    motion.land = release + Math.sqrt((2 * Math.max(0, floorY - restHalf - cy)) / DEATH.gravity);
    motion.end = motion.land + f.slideMs;
    mine.forEach((p, i) => Object.assign(p, { release, lx: at[i]!.x - cx, ly: at[i]!.y - cy, motion }));
  }
  return pieces.sort((a, b) => a.z - b.z);
}
/** A block at `t` ms after the killing blow: its top-left and rotation (the chunk's; a multiple of 90° at rest). */
export function pieceAt(p: CrumblePiece, t: number): { x: number; y: number; rot: number; alpha: number; released: boolean; landed: boolean } {
  if (!p.motion || t < p.release) { const o = sectionOffset(p.section, t); return { x: p.x0 + o.x, y: p.y0 + o.y, rot: 0, alpha: 1, released: false, landed: false }; }
  const still = t >= p.motion.end, c = chunkAt(p.motion, still ? p.motion.end : t);
  const cos = Math.round(Math.cos(c.rot) * 1e9) / 1e9, sin = Math.round(Math.sin(c.rot) * 1e9) / 1e9;
  const snap = still ? snap2 : Math.round; // on the 2-px grid at rest, whole px while it moves
  return { x: snap(c.x + p.lx * cos - p.ly * sin), y: snap(c.y + p.lx * sin + p.ly * cos), rot: c.rot, alpha: 1, released: true, landed: t >= p.motion.land };
}
/** When the last chunk has come to rest. */
export const crumbleMs = (plan: readonly CrumblePiece[]) => plan.reduce((m, p) => (p.motion ? Math.max(m, p.motion.end) : m), 0);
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
/** The brazier's fire loop (owner: animate the braziers): four frames at a slow pixel-art pace. */
export const BRAZIER_FRAMES = ['boss_brazier_01', 'boss_brazier_01_f1', 'boss_brazier_01_f2', 'boss_brazier_01_f3'] as const;
export const BRAZIER_FPS = 5;
/** The sun disk's glow pulse over the back wall (owner: make the orb glow): levels 1→5→1, ≈ 2 s per breath. */
export const SUNGLOW_FRAMES = [1, 2, 3, 4, 5, 4, 3, 2].map((l) => `boss_sunglow_01_f${l}`);
export const SUNGLOW_FPS = 4;
/** Where the glow overlay sits: its authored box (x 74, y 3, 20 × 13 inside the 168 × 24 wall) on screen. */
export const SUNGLOW_RECT = { x: WALL + 74 * 2, y: 3 * 2, w: 40, h: 26 } as const;
/** The orb's big flare during the exit door's reveal (boss-exit-door): `boss_sunglow_01_flare`, authored (68, 0) of the wall. */
export const FLARE_NAME = 'boss_sunglow_01_flare';
export const FLARE_RECT = { x: WALL + 68 * 2, y: 0, w: 64, h: 40 } as const;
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

/** The hidden exit door (boss-exit-door): under the sun disk, over the back wall at authored (66, 13) of boss_wall_top_01. */
export const BOSS_DOOR = { x: WALL + 2 * 66, y: 2 * 13, w: 72, h: 22 } as const;
export type ExitDoorState = 'sealed' | 'opening' | 'open';
/** The slab's frames, sealed → open, 1 screen px apart (scripts/boss-kit.mjs `exitDoor(wall, lift)`, lift 0 … 16 px). */
export const EXIT_DOOR_LIFT = 16;
export const EXIT_DOOR_FRAMES = ['boss_door_01_sealed', ...Array.from({ length: EXIT_DOOR_LIFT - 1 }, (_, i) => `boss_door_01_s${String(i + 1).padStart(2, '0')}`), 'boss_door_01_open'];
/**
 * The reveal sequence (boss-exit-door-02, owner brief 2026-09-30: "defeating the boss activated an ancient hidden
 * mechanism"): the boss dies (DEATH: stagger → collapse → break → crumble) → a held breath → the orb wakes (flickers, flares) → the mechanism jolts → the heavy
 * slab grinds up (slow start, steady middle, easing into place) → it settles with a thud. ms, in order.
 */
export const EXIT_DOOR_TIMING = { deathMs: 1800, pauseMs: 400, orbMs: 450, joltMs: 200, moveMs: 1800, settleMs: 250 } as const;
const PHASES = ['death', 'pause', 'orb', 'jolt', 'move', 'settle'] as const;
export type ExitDoorPhase = (typeof PHASES)[number] | 'open';
/** When each phase starts, ms from the boss's defeat. */
export const EXIT_DOOR_AT = (() => {
  let t = 0;
  const at = {} as Record<(typeof PHASES)[number], number>;
  for (const p of PHASES) { at[p] = t; t += EXIT_DOOR_TIMING[`${p}Ms`]; }
  return at;
})();
export const EXIT_DOOR_MS = EXIT_DOOR_AT.settle + EXIT_DOOR_TIMING.settleMs; // 4900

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
  /** index into EXIT_DOOR_FRAMES = the slab's lift in screen px */
  frame: number;
  /** the orb's flare overlay (0–1) and a second flare layer on top of it (0–1) for the flicker's peaks */
  flare: number; flash: number;
  /** the seal's red eye on the slab lighting up in answer to the orb (0–1) */
  seal: number;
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
  else if (phase === 'move') { flare = m < 0.2 ? 1 : 1 - 0.6 * ((m - 0.2) / 0.8); flash = Math.max(0, 0.7 * (1 - m / 0.25)); } // the power holds while it starts, then steadies
  else if (phase === 'settle') flare = 0.4 * (1 - (t - AT.settle) / T.settleMs);
  const seal = phase === 'jolt' || phase === 'move' ? 1 : phase === 'orb' ? Math.max(0, ((t - AT.orb) / T.orbMs - 0.5) * 2) : 0;
  let x = 0, y = 0;
  const step = (ms: number) => Math.floor(t / ms);
  if (phase === 'jolt') x = [2, -2, 1, -1, 1][Math.min(4, Math.floor((t - AT.jolt) / 40))]!;
  else if (phase === 'move' && m < 0.95) { const h = hash(`rumble:${step(60)}`) % 100; if (h < 40 * (1 - 0.6 * m)) x = h % 2 ? 1 : -1; }
  else if (phase === 'settle' && t - AT.settle < 70) y = 1; // it drops into its housing
  return { phase, frame, flare, flash, seal, offset: { x, y }, dust: phase === 'move' && m < 0.9, open: phase === 'open' };
}

export function bossRoomParts(floorVariant: string, size = BOSS_SIZE, door: ExitDoorState = 'sealed'): Part[] {
  const FLOOR_TILE = 128, TOP_LEN = 128, SIDE_LEN = FLOOR_RECT.h; // the parts' native lengths (screen px)
  const inner = size - 2 * WALL, sideLen = size - BOSS_WALL_TOP - WALL;
  const parts: Part[] = [];
  // floor: the seamless tile over the whole floor (its last rows run under the bottom wall, like a cell's)
  // the floor tile is centred on the room's axis, so its seams fall symmetrically either side of the path
  const floorPhase = (((WALL - (size / 2 - FLOOR_TILE / 2)) % FLOOR_TILE) + FLOOR_TILE) % FLOOR_TILE;
  for (const row of tileRun(BOSS_WALL_TOP, sideLen + 8, FLOOR_TILE))
    for (const col of tileRun(WALL, inner, FLOOR_TILE, floorPhase))
      parts.push({ name: floorVariant, x: col.pos, y: row.pos, w: col.len, h: row.len, ox: col.src, oy: row.src, layer: 'floor' });
  // the processional path (boss kit 2), centred, from the back wall to the bottom wall; the dais will sit over its top end
  parts.push({ name: 'boss_path_01', x: (size - BOSS_PATH_W) / 2, y: BOSS_WALL_TOP, w: BOSS_PATH_W, h: sideLen, layer: 'overlay' });
  // the dais (boss kit 3), flush against the back wall under the sun disk, over the path's top end
  parts.push({ name: 'boss_dais_01', x: BOSS_DAIS.x, y: BOSS_DAIS.y, w: BOSS_DAIS.w, h: BOSS_DAIS.h, layer: 'overlay' });
  // four pillars flanking the path (boss kit 4), the lower right one a broken stump
  for (const p of BOSS_PILLARS) parts.push({ name: p.broken ? 'boss_pillar_broken_01' : 'boss_pillar_01', x: p.x, y: p.y, w: BOSS_PILLAR, h: BOSS_PILLAR, layer: 'overlay' });
  // two braziers flanking the dais (boss kit 5)
  // (a slow fire loop; the two start on different frames so they never flicker in step)
  BOSS_BRAZIERS.forEach((b, i) => parts.push({ name: 'boss_brazier_01', x: b.x, y: b.y, w: BOSS_BRAZIER, h: BOSS_BRAZIER, layer: 'overlay', frames: BRAZIER_FRAMES, fps: BRAZIER_FPS, phase: i * 2 }));
  parts.push({ name: 'boss_wall_top_01', x: WALL, y: 0, w: inner, h: BOSS_WALL_TOP, layer: 'wall' }); // one symmetric piece, never walked
  if (door !== 'opening') parts.push({ name: door === 'open' ? 'boss_door_01_open' : 'boss_door_01_sealed', ...BOSS_DOOR, layer: 'wall' }); // the hidden exit, under the disk (while opening, the renderer plays EXIT_DOOR_FRAMES)
  parts.push({ name: SUNGLOW_FRAMES[0]!, ...SUNGLOW_RECT, layer: 'wall', frames: SUNGLOW_FRAMES, fps: SUNGLOW_FPS, phase: 0 }); // the disk's glow pulse, over the wall
  for (const r of tileRun(BOSS_WALL_TOP, sideLen, SIDE_LEN)) {
    parts.push({ name: 'wall_left_01', x: 0, y: r.pos, w: WALL, h: r.len, ox: 0, oy: r.src, layer: 'wall' });
    parts.push({ name: 'wall_right_01', x: size - WALL, y: r.pos, w: WALL, h: r.len, ox: 0, oy: r.src, layer: 'wall' });
  }
  for (const r of tileRun(WALL, inner, TOP_LEN)) parts.push({ name: 'wall_bottom_01', x: r.pos, y: size - WALL, w: r.len, h: WALL, ox: r.src, oy: 0, layer: 'wall' });
  parts.push(
    { name: 'boss_corner_tl_01', x: 0, y: 0, w: WALL, h: BOSS_WALL_TOP, layer: 'corner' },
    { name: 'boss_corner_tr_01', x: size - WALL, y: 0, w: WALL, h: BOSS_WALL_TOP, layer: 'corner' },
    { name: 'corner_bl_01', x: 0, y: size - WALL, w: WALL, h: WALL, layer: 'corner' },
    { name: 'corner_br_01', x: size - WALL, y: size - WALL, w: WALL, h: WALL, layer: 'corner' },
  );
  return parts;
}

/**
 * Wear on the boss room (boss kit 6): the kit's own placement (`overlayParts`) run for each of the room's four
 * quarters (a quarter is a 160 cell at the grid pitch), keeping only the pieces that land where a cell's wall or floor
 * edge really is a wall or floor edge of the big room — outer side walls, the bottom strip, the two bottom corners, the
 * floor next to them — and never on the ceremonial back wall, the path, dais, pillars, braziers or the label band.
 */
export function bossWearParts(key: string, available: readonly string[]): Part[] {
  const byName = new Map(WEAR.map((d) => [d.name, d]));
  const pad = 8, near = 28;
  const features = bossRoomParts('floor_base_01').filter((p) => p.name.startsWith('boss_') && p.name !== 'boss_wall_top_01' && !p.name.startsWith('boss_corner'));
  const label = { x: BOSS_SIZE / 2 - 80, y: BOSS_SIZE - WALL - 2 * 18 - 8, w: 160, h: 2 * 18 + 8 };
  const hits = (a: Rect, b: Rect, m = 0) => a.x < b.x + b.w + m && b.x < a.x + a.w + m && a.y < b.y + b.h + m && b.y < a.y + a.h + m;
  const kept: Part[] = [];
  for (const [qx, qy] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
    for (const p0 of overlayParts(`${key}:q${qx}${qy}`, available)) {
      const def = byName.get(p0.name);
      const p = { ...p0, x: p0.x + qx * PITCH, y: p0.y + qy * PITCH };
      const outerSide = qx === 0 ? p0.x < CELL / 2 : p0.x > CELL / 2;
      const ok =
        def?.zone === 'sideWall' ? outerSide && p.y >= BOSS_WALL_TOP :
        def?.zone === 'bottomEdge' ? qy === 1 :
        def?.zone === 'corner' ? qy === 1 && outerSide :
        def?.zone === 'floor' ? p.y >= BOSS_WALL_TOP + pad && (p.x - WALL <= near || BOSS_SIZE - WALL - (p.x + p.w) <= near || BOSS_SIZE - WALL - (p.y + p.h) <= near) :
        false; // topWall pieces are sized for a room's 24-px band, not the ceremonial back wall
      if (!ok) continue;
      if (features.some((f) => hits(p, f, pad)) || hits(p, label) || kept.some((k) => hits(p, k, 2))) continue;
      kept.push(p);
    }
  }
  return kept;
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
export const PORTAL_FRAMES = Array.from({ length: 32 }, (_, f) => `portal_01_f${String(f).padStart(2, '0')}`);
export const PORTAL_FPS = 16;
/** room-types-16: the Ancient Portal — the same loop in grey stone, runes and swirl in its board's colour (owner 2026-10-16:
 * brownish ToA, green CoX, dark red ToB; `scripts/portal-kit.mjs ancient-<theme>`). */
export const ANCIENT_PORTAL_FRAMES: Record<LabyrinthTheme, string[]> = Object.fromEntries((['toa', 'cox', 'tob'] as const).map((t) => [t, Array.from({ length: 32 }, (_, f) => `portal_ancient_${t}_f${String(f).padStart(2, '0')}`)])) as Record<LabyrinthTheme, string[]>;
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
export const BARRIER_PREVIEW: { on: boolean; kinds: BarrierKind[] } = { on: false, kinds: ['shortcut', 'vault'] };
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
// Wear overlays (room-kit tickets 9–10). Owner's rules (2026-09-28): every room has a WEAR LEVEL —
// clean / slightly worn / more weathered — and five zones (topWall, sideWall, bottomEdge, floor,
// corner) that each take 0–1 small piece; the level decides how many zones are used, and only
// weathered rooms may take one 'big' piece. Never in the middle 60% of the floor, never over a
// doorway, never two pieces overlapping; small, sparse, mostly empty rooms. The set itself (names,
// zones, placement families, size classes, sizes) is generated into wearOverlays.json by
// scripts/wear-overlays.mjs; the slot families below turn a family + size into candidate rectangles.

/** The centre of the floor that always stays clear (60% of the floor rect). */
export interface Rect { x: number; y: number; w: number; h: number }
export const CLEAR_RECT = { x: FLOOR_RECT.x + Math.round(FLOOR_RECT.w * 0.2), y: FLOOR_RECT.y + Math.round(FLOOR_RECT.h * 0.2), w: Math.round(FLOOR_RECT.w * 0.6), h: Math.round(FLOOR_RECT.h * 0.6) } as const; // x 42–118, y 48–120

export type WearZone = 'topWall' | 'sideWall' | 'bottomEdge' | 'floor' | 'corner';
export const WEAR_ZONES: readonly WearZone[] = ['topWall', 'sideWall', 'bottomEdge', 'floor', 'corner'];
/** Slot families: the carved border / the ledge under it / the side columns / the bottom band / the floor's edge band / a floor corner (any, or a specific one for pieces drawn for that corner) / along the foot of a wall (horizontal / vertical strip). */
export type WearPlace = 'border' | 'ledge' | 'side' | 'bottom' | 'floorEdge' | 'corner' | 'corner_tl' | 'corner_tr' | 'corner_bl' | 'corner_br' | 'footH' | 'footV';
export type WearSize = 'small' | 'big';
export type WearKind = 'mark' | 'tint'; // solid pixels vs translucent
export interface WearDef { name: string; zone: WearZone; place: WearPlace; size: WearSize; kind: WearKind; w: number; h: number }

export const WEAR: readonly WearDef[] = wearOverlays as WearDef[];
/** The owner's three groupings. */
export const wallDamage = WEAR.filter((d) => d.zone === 'topWall' || d.zone === 'sideWall' || d.zone === 'bottomEdge');
export const floorDamage = WEAR.filter((d) => d.zone === 'floor');
export const cornerDamage = WEAR.filter((d) => d.zone === 'corner');

export type WearLevel = 'clean' | 'worn' | 'weathered';
/** Share of rooms per level (clean 15%, slightly worn 45%, more weathered 40% — owner 2026-09-28, twice: the board read too quiet at 30/45/25 and 20/45/35) and how many of the five zones each level decorates. */
export const WEAR_LEVELS: Record<WearLevel, { share: number; zones: [min: number, max: number] }> = {
  clean: { share: 0.15, zones: [0, 0] },
  worn: { share: 0.45, zones: [2, 3] },
  weathered: { share: 0.4, zones: [4, 5] },
};

/** A room's wear level from its key. */
export function wearLevelFor(key: string): WearLevel {
  const r = (hash(key + ':level') % 1000) / 1000;
  return r < WEAR_LEVELS.clean.share ? 'clean' : r < WEAR_LEVELS.clean.share + WEAR_LEVELS.worn.share ? 'worn' : 'weathered';
}

interface Slot { x: number; y: number }
const M = 2; // margin inside a band
const DOOR_TOP = DOOR_Y, DOOR_BOTTOM = DOOR_Y + DOOR; // the side columns' door band (y)
const DOOR_L = DOOR_X, DOOR_R = DOOR_X + DOOR; // the top/bottom strips' door band (x)
const range = (from: number, to: number, step: number) => { const out: number[] = []; for (let v = from; v <= to; v += step) out.push(v); return out; };
const bandXs = (w: number) => [...range(WALL + M, DOOR_L - M - w, 10), ...range(DOOR_R + M, CELL - WALL - M - w, 10)];

/** Candidate positions for an overlay of (w,h) in a placement family. Every slot avoids the doorways and the clear centre by construction. */
export function slotsFor(place: WearPlace, w: number, h: number): Slot[] {
  const out: Slot[] = [];
  const FL = FLOOR_RECT.x, FR = FLOOR_RECT.x + FLOOR_RECT.w, FT = FLOOR_RECT.y, FB = FLOOR_RECT.y + FLOOR_RECT.h;
  switch (place) {
    case 'border': // the carved border row of the top strip, beside the door
      return bandXs(w).map((x) => ({ x, y: 0 }));
    case 'ledge': // the block ledge under the border
      return bandXs(w).map((x) => ({ x, y: WALL_TOP - h }));
    case 'bottom': // the bottom band
      return bandXs(w).map((x) => ({ x, y: CELL - WALL + M }));
    case 'side': // side wall columns, above and below the door band
      for (const x of [M, CELL - M - w]) for (const y of [...range(WALL_TOP + M, DOOR_TOP - M - h, 8), ...range(DOOR_BOTTOM + M, CELL - WALL - M - h, 8)]) out.push({ x, y });
      return out;
    case 'floorEdge': { // the floor's edge band outside the clear centre
      const c = CLEAR_RECT;
      for (const x of range(FL + M, FR - M - w, 12)) { if (FT + M + h <= c.y) out.push({ x, y: FT + M }); if (FB - M - h >= c.y + c.h) out.push({ x, y: FB - M - h }); }
      for (const y of range(FT + M, FB - M - h, 12)) { if (FL + M + w <= c.x) out.push({ x: FL + M, y }); if (FR - M - w >= c.x + c.w) out.push({ x: FR - M - w, y }); }
      return out;
    }
    case 'corner': // the four floor corners, right against the walls' base lines
      return [{ x: FL, y: FB - h }, { x: FR - w, y: FB - h }, { x: FL, y: FT }, { x: FR - w, y: FT }];
    case 'corner_tl': return [{ x: FL, y: FT }];
    case 'corner_tr': return [{ x: FR - w, y: FT }];
    case 'corner_bl': return [{ x: FL, y: FB - h }];
    case 'corner_br': return [{ x: FR - w, y: FB - h }];
    case 'footH': // along the bottom / top wall inside the floor
      for (const x of range(FL + M, FR - M - w, 16)) { out.push({ x, y: FB - 1 - h }); out.push({ x, y: FT + 1 }); }
      return out;
    case 'footV': // along the left / right wall inside the floor
      for (const y of range(FT + M, FB - M - h, 16)) { out.push({ x: FL + 1, y }); out.push({ x: FR - 1 - w, y }); }
      return out;
  }
  return out;
}

type R = { x: number; y: number; w: number; h: number };
const overlaps = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export type Doors = Pick<RoomSpec, 'north' | 'east' | 'south' | 'west'>;
export const ALL_DOORS: Doors = { north: true, east: true, south: true, west: true };
/** Where wear may never sit in a room with these doors: its door pieces. */
export const wearKeepOut = (doors: Doors): R[] => [
  ...roomParts({ ...doors, floorVariant: '' }).filter((p) => p.layer === 'door').map((p) => ({ x: p.x, y: p.y, w: p.w, h: p.h })),
  ...(doors.north ? [{ ...DOORWAY_NORTH }] : []), // the doorway's pillars and lintel too
];
/** The keep-out of a room with all four doors — the most restrictive case. */
export const WEAR_KEEP_OUT: readonly R[] = wearKeepOut(ALL_DOORS);

/** One piece of a zone for a room: the def from the hash, then the first of its slots (from the hash) that hits nothing already placed, the centre or a door. */
function pickOne(defs: readonly WearDef[], available: readonly string[], h: number, placed: Part[], keepOut: readonly R[]): Part | undefined {
  const have = defs.filter((d) => available.includes(d.name));
  if (!have.length) return undefined;
  const def = have[h % have.length]!;
  const slots = slotsFor(def.place, def.w, def.h);
  for (let i = 0; i < slots.length; i++) {
    const s = slots[((h >>> 8) + i) % slots.length]!;
    const p: Part = { name: def.name, x: s.x, y: s.y, w: def.w, h: def.h, layer: 'overlay' };
    if (overlaps(p, CLEAR_RECT) || keepOut.some((d) => overlaps(p, d)) || placed.some((q) => overlaps(p, q))) continue;
    return p;
  }
  return undefined;
}

/**
 * The wear overlays of one room: its level picks how many of the five zones get a piece (clean 0,
 * slightly worn 2–3, more weathered 4–5); zones are chosen and ordered from the hash; each zone takes
 * one small piece, and a weathered room may swap ONE of them for a big piece. Centre clear, doors clear,
 * no overlaps. `available` = names that exist in the atlas. `doors` = the room's real doors: beside a side doorway's
 * housings the wall column has no room for wear, so side-wall pieces only sit on doorless sides; a zone that cannot
 * place anything is skipped for the next zone in the room's order, so the count still holds.
 */
export function overlayParts(key: string, available: readonly string[], doors: Doors = ALL_DOORS): Part[] {
  const level = wearLevelFor(key);
  const [min, max] = WEAR_LEVELS[level].zones;
  if (max === 0) return [];
  const h = hash(key + ':zones');
  const count = min + (h % (max - min + 1));
  const keepOut = wearKeepOut(doors);
  // a hash-ordered permutation of the zones; the first `count` that can place something
  const order = [...WEAR_ZONES].sort((a, b) => hash(`${key}:${a}`) - hash(`${key}:${b}`));
  const bigZone = level === 'weathered' && (h >>> 4) % 2 === 0 ? order[(h >>> 5) % count] : undefined;
  const parts: Part[] = [];
  for (const zone of order) {
    if (parts.length >= count) break;
    const size: WearSize = zone === bigZone ? 'big' : 'small';
    let defs = WEAR.filter((d) => d.zone === zone && d.size === size);
    if (!defs.length) defs = WEAR.filter((d) => d.zone === zone);
    // the room's first piece is a solid mark (crack, chip, rubble…): translucent tints alone do not read as wear at 1×
    let pool = defs;
    if (parts.length === 0) {
      const marks = defs.filter((d) => d.kind === 'mark');
      pool = marks.length ? marks : WEAR.filter((d) => d.zone === zone && d.kind === 'mark');
    }
    const p = pickOne(pool, available, hash(`${key}:${zone}:pick`), parts, keepOut);
    if (p) parts.push(p);
  }
  return parts;
}

// ---------------------------------------------------------------------------------------------
// Corridor wear (corridor-kit-05). No dedicated pieces: the small room pieces that fit a corridor's
// 18px wall bands or its floor's edge strip are reused. Per corridor 0–1 piece, half the corridors
// bare, never on the floor's centre line (the middle 22px of the 44px floor), never on the end blocks.

/** Small pieces that fit somewhere in a corridor of direction `dir`: on a wall band (ledge / bottom-band pieces) or on the floor edge strip (floor pieces). */
export function corridorWearFor(dir: 'h' | 'v'): WearDef[] {
  const bandIn = CORRIDOR_WALL - 4; // room for a piece inside a wall band (2px margins)
  const edgeIn = (CORRIDOR_FLOOR - 22) / 2; // the floor strip outside the centre line: 11px
  return WEAR.filter((d) => {
    if (d.size !== 'small') return false;
    const across = dir === 'h' ? d.h : d.w; // the piece's extent across the corridor
    const along = dir === 'h' ? d.w : d.h;
    if (along > GAP - 2 * WALL - 4) return false; // must fit between the transition end blocks
    if (d.zone === 'topWall' || d.zone === 'bottomEdge' || d.zone === 'sideWall') return across <= bandIn && d.place !== 'border';
    if (d.zone === 'floor') return across <= edgeIn;
    return false;
  });
}

/** The wear of one corridor (relative to the origin of the room on its west / north side), from the corridor key. */
export function corridorOverlayParts(key: string, dir: 'h' | 'v', available: readonly string[]): Part[] {
  const h = hash(key + ':corridor-wear');
  if (h & 1) return []; // half the corridors stay clean
  const pool = corridorWearFor(dir).filter((d) => available.includes(d.name));
  if (!pool.length) return [];
  const def = pool[(h >>> 1) % pool.length]!;
  const c = dir === 'h' ? CORRIDOR_H : CORRIDOR_V;
  const onFloor = def.zone === 'floor';
  const side = (h >>> 8) & 1; // which wall band / which floor edge
  const along = WALL + 2 + ((h >>> 9) % Math.max(1, GAP - 2 * WALL - 4 - (dir === 'h' ? def.w : def.h) + 1)); // between the end blocks
  let x: number, y: number;
  if (dir === 'h') {
    x = c.x + along;
    y = onFloor
      ? (side ? c.y + CORRIDOR_WALL + 1 : c.y + c.h - CORRIDOR_WALL - 1 - def.h) // floor edge strip, top or bottom
      : (side ? c.y + 2 : c.y + c.h - 2 - def.h); // wall band, top or bottom
  } else {
    y = c.y + along;
    x = onFloor ? (side ? c.x + CORRIDOR_WALL + 1 : c.x + c.w - CORRIDOR_WALL - 1 - def.w) : (side ? c.x + 2 : c.x + c.w - 2 - def.w);
  }
  return [{ name: def.name, x, y, w: def.w, h: def.h, layer: 'overlay' }];
}

// ---------------------------------------------------------------------------------------------
// Special-room content (room-kit ticket 12). Start, chest, boss, key and encounter rooms are shown
// through a CONTENT SLOT in the clear centre of the floor — a content layer drawn above the wear and
// below the label and tokens — never by changing the base parts. Encounter (task) art comes later
// (cell-task-illustrations) through the same slot; the boss lives in the alcove, keys are edge markers.

/** The content slot: a 32×32 spot in the clear centre, above the label band. */
/**
 * Content placement (content-kit ticket 4, art/CONTENT-KIT.md "Placement"). Everything that is placed inside a
 * room lives in CONTENT_AREA: the floor inset 18 px from the side walls, 20 px from the top wall, ending 4 px
 * above the label band. Inside it, three lanes: marker (left), primary subject (centre), reward (right).
 * Sizes are fractions of the floor rect (128 × 120): a primary object ≤ 3/8 × 1/3 of it, an enemy ≤ 5/16 × 2/5,
 * a reward ≤ 5/32 square, a marker 1/8 square. Sprites are anchored at the bottom centre of their footprint
 * (the floor-contact point); the primary object and an enemy share the centre lane (a room shows one subject).
 * No drop shadows: a sprite carries at most its own 1-px contact row.
 */
export const LABEL_BAND = { x: FLOOR_RECT.x, y: FLOOR_RECT.y + FLOOR_RECT.h - 8 - 2 * 18, w: FLOOR_RECT.w, h: 2 * 18 + 8 } as const; // two 16-px lines above the baseline at floor bottom − 8 → y 100–144
// lifted 16 px, as far as the 8-px wall margin allows (owner, 2026-10-01: the hero and the room content overlapped — content
// up, hero down into the bottom strip): a 48-px enemy now spans y 32–80 exactly
export const CONTENT_AREA = { x: FLOOR_RECT.x + 18, y: FLOOR_RECT.y + 8, w: FLOOR_RECT.w - 36, h: LABEL_BAND.y - 20 - (FLOOR_RECT.y + 8) } as const; // x 34–126, y 32–80
export type ContentSlotName = 'primary' | 'enemy' | 'reward' | 'marker';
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
  reward: { maxW: frac(FLOOR_RECT.w, 5 / 32), maxH: frac(FLOOR_RECT.w, 5 / 32), cx: CONTENT_AREA.x + CONTENT_AREA.w - 10, cy: CONTENT_AREA.y + CONTENT_AREA.h - 8, lane: 'right' }, // 20 × 20, contact (116, 72)
  marker: { maxW: frac(FLOOR_RECT.w, 1 / 8), maxH: frac(FLOOR_RECT.w, 1 / 8), cx: CONTENT_AREA.x + 10, cy: CONTENT_AREA.y + 18, lane: 'left' }, // 16 × 16, contact (44, 50)
};
/** Long, low floor objects may run wider than the primary slot (owner 2026-10-17: the anvil "should be lengthier"); they
 * stay low (≤ maxH) and well inside the content area (x 34–126). */
export const WIDE_OBJECTS: ReadonlySet<string> = new Set(['content_anvil_03', 'content_anvil_04']);
export const WIDE_MAX_W = 56;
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
  /** a reward shown in the right lane (content-kit 5; which rooms show one is content-kit-10's call) */
  reward?: RewardKind;
  /** the enemy sprite of a task room (`enemy_<kind>_01`, content-kit 6–7), drawn in the centre lane on the enemy slot */
  enemy?: string;
}

/**
 * Content-kit sprites (art/CONTENT-KIT.md) with their screen size; per role the first available name wins, so a
 * replacement is a manifest entry, never a renderer change (the pre-kit stand-ins were retired in content-kit-12).
 */
export const CONTENT: Record<string, { w: number; h: number }> = {
  content_entrance_01: { w: 40, h: 32 },
  content_chest_01: { w: 32, h: 24 },
  content_chest_02: { w: 42, h: 40 },
  content_chest_03: { w: 40, h: 36 },
  content_chest_04: { w: 40, h: 36 },
  content_chest_05: { w: 26, h: 20 },
  content_mimic_06: { w: 31, h: 28 }, // board-hd-06: the HD mimic (still; its RD breathing loop next)
  content_chest_open_06: { w: 24, h: 23 }, // its RD golden-rays opening's last frame (content_chest_rays_f00…f07 play in the burst)
  content_chest_open_01: { w: 32, h: 32 },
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
  content_key_01: { w: 20, h: 14 },
  enemy_skeleton_01: { w: 40, h: 48 },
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
/** Animated content: frame 0's name → its loop. */
const CONTENT_LOOPS: Record<string, { frames: readonly string[]; fps: number }> = {
  [MIMIC_FRAMES[0]!]: { frames: MIMIC_FRAMES, fps: MIMIC_FPS },
  [MIMIC_HD_FRAMES[0]!]: { frames: MIMIC_HD_FRAMES, fps: MIMIC_HD_FPS },
  [JESTER_FRAMES[0]!]: { frames: JESTER_FRAMES, fps: JESTER_FPS },
  [SHRINE_FRAMES[0]!]: { frames: SHRINE_FRAMES, fps: SHRINE_FPS },
};
const CONTENT_BY_ROLE: Record<'entrance' | 'chestClosed' | 'chestOpen' | 'chestMimic' | 'key', readonly string[]> = {
  entrance: ['content_entrance_01'],
  chestClosed: ['content_chest_05', 'content_chest_04', 'content_chest_03', 'content_chest_02', 'content_chest_01'], // board-hd-06: the approved HD chest (RD small prop + outline), earlier takes, else the kit chest
  chestOpen: ['content_chest_open_06', 'content_chest_open_01'], // board-hd-06: the HD chest after its golden rays, else the kit's
  chestMimic: ['content_mimic_06_f00', 'content_mimic_06', 'content_mimic_f00'], // board-hd-06: the HD mimic breathing, its still, else the kit's breathing one
  key: ['content_key_01'],
};
export type RewardKind = 'key';

/**
 * Room-content configuration (content-kit ticket 10): what a room shows, resolved from its kind + state + the
 * art that exists, before any Pixi object is made. `{ type: 'chest', sprite: 'content_chest_01', label: 'Chest' }`.
 */
export interface RoomContentConfig {
  type: 'entrance' | 'chest' | 'task' | 'boss' | 'empty';
  /** the primary sprite in the centre lane (entrance, chest) */
  sprite?: string;
  /** a task room's enemy in the centre lane */
  enemy?: string;
  /** room-types-17: a special room's props on their decor slots */
  decor?: readonly { name: string; slot: DecorSlotName }[];
  /** a reward in the right lane */
  reward?: string;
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
export const GROUND_SHADOW: ReadonlySet<string> = new Set(['content_mimic_06_f00', 'content_mimic_06', 'content_chest_05', 'content_chest_open_06', 'content_chest_04', 'content_chest_03', 'content_chest_02', 'content_shrine_01', 'content_shrine_f00', 'content_altar_01', 'content_vault_02', 'content_hall_01', 'content_crypt_01', 'content_crypt_02', 'content_anvil_02', 'content_anvil_03', 'content_anvil_04']);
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
  pulse?: { ms: number; grow: number; glow: number };
}
/** How far the dark reaches past the room's walls (half a corridor), and in how many steps it fades out there. */
export const LIGHT_FADE = GAP / 2;
export const LIGHT_FADE_BANDS = 6;
/** How many pool sizes a breath steps through (each one a cached ring set; the outer ring moves < 1 px per step). */
export const LIGHT_STEPS = 48;
/** The light's breath at `t` ms: a step 0…LIGHT_STEPS, eased in and out (0 = at rest, LIGHT_STEPS = fully grown). */
export function lightStep(light: RoomLight, t: number): number {
  if (!light.pulse) return 0;
  return Math.round(LIGHT_STEPS * (0.5 - 0.5 * Math.cos((2 * Math.PI * t) / light.pulse.ms)));
}
const CRYPT_LIGHT: RoomLight = { dark: 0x07080d, rings: [{ reach: 1, alpha: 0 }, { reach: 1.3, alpha: 0.1 }, { reach: 1.62, alpha: 0.2 }, { reach: 1.98, alpha: 0.3 }, { reach: 2.4, alpha: 0.4 }], outer: 0.5, pool: { color: 0xb8c0d0, alpha: 0.045 }, rx: 21, ry: 18, cy: 0.6, pulse: { ms: 3200, grow: 0.18, glow: 0.035 } };
export const ROOM_LIGHT: Readonly<Record<string, RoomLight>> = { content_crypt_01: CRYPT_LIGHT, content_crypt_02: CRYPT_LIGHT };
export interface LightRect extends Rect { color: number; alpha: number }
/** The light of a room whose subject stands at `p`, as one-row runs over the whole cell (the board fills each run); `step`
 *  = the breath (`lightStep`), 0 at rest. */
export function roomLight(light: RoomLight, p: Rect, step = 0, doors: Doors = ALL_DOORS): LightRect[] {
  const cx = p.x + p.w / 2, cy = p.y + p.h * light.cy;
  const k = step / LIGHT_STEPS, grow = 1 + (light.pulse?.grow ?? 0) * k, rx = light.rx * grow, ry = light.ry * grow;
  const pool = { color: light.pool.color, alpha: light.pool.alpha + (light.pulse?.glow ?? 0) * k };
  const at = (x: number, y: number): { color: number; alpha: number } => {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry);
    if (d < light.rings[0]!.reach) return pool;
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
export const SHADOW_FOOT: Readonly<Record<string, { x: number; w: number }>> = {
  content_anvil_04: { x: 15, w: 28 },
};
/**
 * The floor shadow under a part as crisp pixel rows (a flat ellipse, 2 px wider than its footprint on each side, 3 rows
 * down and 2 up from its bottom edge): drawn under the part, so only the rim beside and below it shows. The footprint is
 * the part's whole width unless SHADOW_FOOT names the columns that stand on the floor.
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
  const foot = (p.name && SHADOW_FOOT[p.name]) || { x: 0, w: p.w };
  const rx = foot.w / 2 + 2, ry = 3, cx = p.x + foot.x + foot.w / 2, cy = p.y + p.h - 1;
  const rows: Rect[] = [];
  for (let dy = -2; dy <= ry; dy++) {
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
  const enemy = content.kind === 'task' && content.enemy && available.includes(content.enemy) && CONTENT[content.enemy] ? content.enemy : undefined;
  const reward = content.reward ? CONTENT_BY_ROLE[content.reward].find((n) => available.includes(n)) : undefined;
  // special rooms (room-types-01) have no content art yet (room-types-17): an empty room, never a Monster Room
  const type: RoomContentConfig['type'] = content.kind === 'start' ? 'entrance' : content.kind === 'chest' ? 'chest' : content.kind === 'boss' ? 'boss' : content.kind !== 'task' ? 'empty' : enemy || label ? 'task' : 'empty';
  const mimic = content.kind === 'task' && content.baitMimic ? CONTENT_BY_ROLE.chestMimic.find((n) => available.includes(n)) : undefined;
  const decor = SPECIAL_DECOR[content.kind]?.filter((d) => available.includes(d.name));
  return { type, sprite, enemy, reward, label, marker, ...(mimic ? { mimic } : {}), ...(decor?.length ? { decor } : {}) };
}

/** The sprite parts of a content config, each standing on its slot's contact point (placement rules, ticket 4). */
export function configParts(config: RoomContentConfig): Part[] {
  const parts: Part[] = [];
  const put = (name: string | undefined, slot: ContentSlot) => { const size = name ? CONTENT[name] : undefined; if (name && size) parts.push({ name, ...slotRect(slot, size.w, size.h), layer: 'content', ...(CONTENT_LOOPS[name] ? { ...CONTENT_LOOPS[name], phase: 0 } : {}), ...(GROUND_SHADOW.has(name) ? { shadow: true } : {}), ...(ROOM_LIGHT[name] ? { light: true } : {}) }); };
  put(config.sprite, config.sprite && SPECIAL_FIGURES.has(config.sprite) ? CONTENT_SLOTS.enemy : CONTENT_SLOTS.primary);
  // room-types-07: with a bait mimic the pair shares the centre lane — the mimic left, the enemy right, one baseline
  const pair = config.mimic && config.enemy ? BAIT_PAIR_SHIFT : 0;
  put(config.mimic, pair ? { ...CONTENT_SLOTS.enemy, cx: CONTENT_SLOTS.enemy.cx - pair } : CONTENT_SLOTS.primary);
  put(config.enemy, pair ? { ...CONTENT_SLOTS.enemy, cx: CONTENT_SLOTS.enemy.cx + pair } : CONTENT_SLOTS.enemy);
  put(config.reward, CONTENT_SLOTS.reward);
  for (const d of config.decor ?? []) put(d.name, DECOR_SLOTS[d.slot]);
  return parts;
}

/** The content-layer parts of a room by kind (entrance, closed / opened chest, a task room's enemy, an optional reward). */
export function contentParts(content: RoomContent, available: readonly string[]): Part[] {
  return configParts(resolveContent(content, available));
}
