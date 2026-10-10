import type { Rarity } from '@runecrawl/shared';

/**
 * The Item Showcase (item-anim-01, owner 2026-10-09): the modal presents an important item instead of animating it.
 * The sprite never moves; a calm loop plays around it on the sprite's own pixel grid (one cell = one sprite pixel):
 * a stepped light disc behind it, a faint aura in the item's colour hugging the silhouette, a few sparkles just outside
 * it, a rare glint on its brightest edge pixels and a few motes drifting up (the light sweep over the item was
 * dropped, owner 2026-10-10).
 * Rarity scales it (common: the light disc only). The stage is light parchment, so light reads as lighter-than-page
 * and sparkles use deep, saturated colours (a pale gold vanished on it, first capture 2026-10-09).
 * Pure: `analyseSprite` reads the icon once, `showcaseFrame` turns a time into pixels; ItemShowcase.tsx paints them.
 */

export type Rgb = readonly [number, number, number];
/**
 * A cell to paint; motes sit on a finer grid (thirds of a cell, `SUB`) so they rise one screen pixel at a time, and
 * are `w` × `h` screen pixels instead of a whole cell.
 */
export interface Cell { x: number; y: number; rgb: Rgb; a: number; w?: number; h?: number }
/** Sub-steps per cell for mote positions: one per screen pixel at 3 px per cell. */
export const SUB = 3;
export interface SpriteInfo {
  size: number;
  /** Opaque cells (the silhouette) as y * size + x. */
  solid: ReadonlySet<number>;
  /** Transparent cells touching the silhouette: where sparkles sit. */
  rim: readonly (readonly [number, number])[];
  /** Cells by steps away from the silhouette (1–3; 0 = on it or further): the aura's bands. */
  dist: Uint8Array;
  /** The brightest opaque cells next to the outline or a dark pixel: where glints flash. */
  bright: readonly (readonly [number, number])[];
  /** The item's own colour (mean of its saturated pixels): the aura's default. */
  tint: Rgb;
}

export interface Tier {
  /** Peak alpha of the light disc's inner band (0 = none). */
  glow: number;
  /** Peak alpha of the coloured aura around the silhouette (0 = none). */
  aura: number;
  sparkles: number;
  glints: number;
  /** Motes alive at any moment (each respawns as soon as it fades, so this is also the density). */
  motes: number;
  /** How the motes move: each rarity has its own character, not just more of the same. */
  motion: MoteMotion;
  /** Share of sparks drawn bigger (2 × 2 px, thinning as they rise); most are a single pixel. */
  embers: number;
  /** Mote colours instead of the item's spark colours, mixed per mote; the first is the highlight (ember tops,
   * twinkle arms). Null = the item's own spark colours. */
  palette: readonly Rgb[] | null;
  /** Chance per step that a mote flashes as a small star (0 = never). */
  twinkle: number;
  /** Eight-point sparkles at their peak instead of plus signs. */
  refined: boolean;
  /** Arm length of a sparkle at its peak (cells). */
  arm: number;
  /** The light disc's colour: the rarity reads at a glance (warm white → cool silver → pale gold). */
  light: Rgb;
  /** The disc's outer bands in a second colour (checker-blended where they meet): a two-tone light. */
  rim?: Rgb;
}

/**
 * Mote movement per rarity. Every mote is one of three characters, fixed for that mote: a DRIFTER floats up slowly
 * along a wide gentle arc, a RISER starts slow and speeds up, a DART shoots up fast and eases off at the end with a
 * trail behind it. Shares of drifters and darts; the rest are risers.
 */
export interface MoteMotion {
  /** Lifetime range (ms) of a riser; drifters live longer, darts shorter. Shorter = faster. */
  life: readonly [number, number];
  /** How far a riser climbs over its life (cells), range; drifters climb less, darts more. */
  rise: readonly [number, number];
  drift: number;
  dart: number;
  /** Side movement (cells): the largest sideways arc a mote makes. */
  sway: number;
  /** A mote's strength before it starts fading. */
  alpha: number;
  /** How far a spark's bright head pixel is lifted towards white (0–1): higher rarities burn brighter. */
  lift: number;
  /** Share of sparks that get a brief kick upwards somewhere along the way. */
  kick: number;
  /** Share of sparks that flicker (dip for a beat now and then). */
  flicker: number;
}

const WARM: Rgb = [255, 250, 232];
const SILVER: Rgb = [214, 232, 255];
const PALE_GOLD: Rgb = [255, 228, 140];

/**
 * Legendary's premium motes: rich gold with a bright gold top (pale gold alone vanishes on parchment). An amber base
 * read as embers (owner: "more like embers, not so much sparkling"), so the darker tone is plain gold and motes
 * twinkle into small white-and-gold stars.
 */
const RICH_GOLD: Rgb = [226, 160, 30];
const BRIGHT_GOLD: Rgb = [255, 220, 96];
const PREMIUM_GOLD: readonly Rgb[] = [BRIGHT_GOLD, RICH_GOLD, RICH_GOLD];

/**
 * Rarity → effect strength (owner: common minimal, uncommon motes, rare glow + shimmer, legendary a bit more). The
 * first pass read "too quiet, especially the higher rarities": a steep step, and the light's colour tells rare from
 * legendary at a glance (the owner turned down rays and rings, 2026-10-10).
 */
export const SHOWCASE_TIERS: Record<Rarity, Tier> = {
  // common: almost nothing — a few faint specks drifting up slowly, close to the item
  common: { glow: 0.3, aura: 0, sparkles: 0, glints: 0, motes: 6, embers: 0, palette: null, twinkle: 0, refined: false, arm: 1, light: WARM,
    motion: { life: [2600, 3400], rise: [7, 11], drift: 1, dart: 0, sway: 0.8, alpha: 0.6, lift: 0.15, kick: 0, flicker: 0.1 } },
  // uncommon: gentle but clearly there — calm drifters and risers, no darts
  uncommon: { glow: 0.36, aura: 0.14, sparkles: 0, glints: 0, motes: 30, embers: 0.08, palette: null, twinkle: 0, refined: false, arm: 1, light: WARM,
    motion: { life: [1700, 2600], rise: [12, 18], drift: 0.45, dart: 0, sway: 1, alpha: 0.8, lift: 0.3, kick: 0.1, flicker: 0.15 } },
  // rare: energetic — faster risers, the first darts, the odd twinkle
  rare: { glow: 0.5, aura: 0.26, sparkles: 3, glints: 1, motes: 72, embers: 0.1, palette: null, twinkle: 0.015, refined: false, arm: 2, light: SILVER,
    motion: { life: [1050, 1900], rise: [16, 25], drift: 0.25, dart: 0.2, sway: 1.2, alpha: 0.88, lift: 0.55, kick: 0.25, flicker: 0.25 } },
  // legendary: powerful — dense, fast, many darts streaking up between slow drifters, twinkling into stars
  legendary: { glow: 0.6, aura: 0.34, sparkles: 6, glints: 2, motes: 180, embers: 0.12, palette: PREMIUM_GOLD, twinkle: 0.05, refined: true, arm: 3, light: PALE_GOLD,
    motion: { life: [700, 1500], rise: [20, 32], drift: 0.15, dart: 0.35, sway: 1.5, alpha: 0.95, lift: 0.6, kick: 0.4, flicker: 0.35 } },
};

/** A look override for experiments (dev preview): tier fields and the aura's colour on top of the rarity's own. */
export interface ShowcaseLook { tier?: Partial<Tier>; aura?: Rgb }

/** Per-item colours where the derived tint is not the brief (owner: the cloak gets a purple aura with gold sparkles). */
export const SHOWCASE_COLORS: Record<string, Partial<ShowcaseColors>> = {
  cloak: { aura: [138, 92, 214], spark: [226, 160, 40], spark2: [132, 84, 212] },
};

export interface ShowcaseColors {
  /** The aura's colour (the item's own by default). */
  aura: Rgb;
  /** Sparkle arms and motes; `spark2` alternates with it (the cloak: gold and purple). */
  spark: Rgb;
  spark2: Rgb;
}

/**
 * One loop (owner: calm, 2–4 s). The picture steps at 60 fps and motes move in thirds of a cell (10 fps looked
 * "botched", and at 30 fps whole-cell steps still read as chunky, owner); short flashes (sparkles, glints, twinkles) keep their own 100-ms beat (`BEAT_MS`) so they last as long as
 * before.
 */
export const LOOP_MS = 3600;
export const STEP_MS = 1000 / 60;
const BEAT_MS = 100;

const WHITE: Rgb = [255, 250, 232];
/**
 * A spark's pixel in screen pixels: finer than the item's own 3-px pixels so sparks read as tiny and sharp, not as
 * objects (1 px vanished at full size, 3 px read as blobs again).
 */
const SPARK_PX = 2;
/** Share of motes that drift in front of the item instead of behind it. */
const OVER = 0.25;
/** `c` moved towards `to` by `k` (0–1). */
const mix = (c: Rgb, to: Rgb, k: number): Rgb => [Math.round(c[0] + (to[0] - c[0]) * k), Math.round(c[1] + (to[1] - c[1]) * k), Math.round(c[2] + (to[2] - c[2]) * k)];
const GOLD: Rgb = [226, 160, 40];
const BRASS: Rgb = [196, 140, 52];

/** A small deterministic hash → [0, 1). */
const rand = (...n: number[]): number => {
  let h = 2166136261;
  for (const v of n) { h ^= v + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return ((h >>> 0) % 100000) / 100000;
};

/** Reads an RGBA icon (size × size) once: silhouette, rim, bright edge pixels and its tint. */
/** The four direct neighbours. */
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export function analyseSprite(rgba: Uint8ClampedArray | Uint8Array, size: number): SpriteInfo {
  const at = (x: number, y: number) => (y * size + x) * 4;
  const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && rgba[at(x, y) + 3]! > 128;
  const lum = (x: number, y: number) => { const i = at(x, y); return 0.3 * rgba[i]! + 0.59 * rgba[i + 1]! + 0.11 * rgba[i + 2]!; };
  const solid = new Set<number>(), rim: [number, number][] = [], lit: [number, number, number][] = [];
  let r = 0, g = 0, b = 0, n = 0;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!opaque(x, y)) {
      if (N4.some(([dx, dy]) => opaque(x + dx, y + dy))) rim.push([x, y]);
      continue;
    }
    solid.add(y * size + x);
    const i = at(x, y), max = Math.max(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!), min = Math.min(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!);
    if (max - min > 40) { r += rgba[i]!; g += rgba[i + 1]!; b += rgba[i + 2]!; n++; }
    // a glint sits on a light pixel with a dark or empty neighbour: an edge highlight, not the middle of a flat face
    const l = lum(x, y);
    if (N4.some(([dx, dy]) => !opaque(x + dx, y + dy) || lum(x + dx, y + dy) < l - 70)) lit.push([x, y, l]);
  }
  lit.sort((p, q) => q[2] - p[2]);
  const bright = lit.slice(0, Math.max(4, Math.ceil(lit.length * 0.12))).map(([x, y]) => [x, y] as const);
  const tint: Rgb = n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : BRASS;
  // steps from the silhouette, 1–3, by breadth-first growth (4-neighbour)
  const dist = new Uint8Array(size * size);
  let ring = rim.slice();
  for (let d = 1; d <= 3 && ring.length; d++) {
    for (const [x, y] of ring) dist[y * size + x] = d;
    const next: [number, number][] = [];
    for (const [x, y] of ring) for (const [dx, dy] of N4) {
      const nx = x + dx, ny = y + dy, k = ny * size + nx;
      if (nx >= 0 && ny >= 0 && nx < size && ny < size && !dist[k] && !solid.has(k)) { dist[k] = d + 1; next.push([nx, ny]); }
    }
    ring = d < 3 ? next : [];
  }
  for (let k = 0; k < dist.length; k++) if (dist[k]! > 3) dist[k] = 0;
  return { size, solid, dist, rim, bright, tint };
}

/** One sparkle's look by its age step: dot → plus (→ eight-point star when refined) → dot. */
function sparkle(cx: number, cy: number, step: number, rgb: Rgb, refined: boolean, peakArm: number, out: Cell[]) {
  const put = (x: number, y: number, a: number, c: Rgb = rgb) => out.push({ x: cx + x, y: cy + y, rgb: c, a });
  if (step === 0 || step === 4) { put(0, 0, 0.6); return; }
  put(0, 0, 1, WHITE);
  const arm = step === 2 ? peakArm : 1;
  for (let k = 1; k <= arm; k++) { const a = k === 1 ? 0.9 : k === 2 ? 0.55 : 0.3; put(k, 0, a); put(-k, 0, a); put(0, k, a); put(0, -k, a); }
  if (refined && step === 2) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) put(dx, dy, 0.35);
}

/**
 * The pixels of one moment. `w` × `h` is the canvas in cells, the sprite sits at (`ox`, `oy`). `glow` (the light
 * disc and the aura, whole cells) and `back` (most motes) go under the sprite, `front` over it (glints, sparkles, some
 * motes). `seed` varies the spots per item.
 */
export function showcaseFrame(ms: number, tier: Tier, s: SpriteInfo, colors: ShowcaseColors, w: number, h: number, ox: number, oy: number, seed = 0): { glow: Cell[]; back: Cell[]; front: Cell[] } {
  const glow: Cell[] = [], back: Cell[] = [], front: Cell[] = [];
  const t = Math.floor(ms / STEP_MS) * STEP_MS;
  const phase = (t % LOOP_MS) / LOOP_MS, cycle = Math.floor(t / LOOP_MS);
  const cx = ox + s.size / 2 - 0.5, cy = oy + s.size / 2 - 0.5;

  const local = (x: number, y: number) => (x >= ox && y >= oy && x < ox + s.size && y < oy + s.size ? (y - oy) * s.size + (x - ox) : -1);
  // light disc: stepped bands of warm light with checker dither between them; the aura: the item's colour in three
  // bands hugging the silhouette. Both breathe in strength over the loop, smoothly (a disc that grew a whole cell and
  // a 3-step pulse popped at 30 fps)
  const breath = Math.sin(phase * Math.PI * 2);
  if (tier.glow > 0 || tier.aura > 0) {
    const R = s.size * 0.5 + 2;
    const pulse = 0.85 + 0.15 * breath;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = local(x, y);
      if (k >= 0 && s.solid.has(k)) continue;
      const ring = k >= 0 ? s.dist[k]! : 0;
      // the disc runs right up to the silhouette and the aura is laid OVER it (the aura used to replace the disc in
      // its three bands, leaving a pale gap round the item, owner)
      if (tier.glow > 0) {
        const d = Math.hypot(x - cx, (y - cy) * 1.1) / R;
        const band = d < 0.6 ? 1 : d < 0.72 ? ((x + y) % 2 ? 1 : 0.55) : d < 0.84 ? 0.55 : d < 0.94 ? ((x + y) % 2 ? 0.55 : 0.25) : d < 1.02 ? ((x % 2) + (y % 2) === 0 ? 0.25 : 0) : 0;
        const outer = tier.rim && (d >= 0.84 || (d >= 0.72 && (x + y) % 2 === 0));
        if (band) glow.push({ x, y, rgb: outer ? tier.rim! : tier.light, a: tier.glow * band * (0.92 + 0.08 * breath) });
      }
      if (tier.aura > 0 && ring) {
        const band = ring === 1 ? 1 : ring === 2 ? ((x + y) % 2 ? 0.6 : 0.35) : (x + y) % 2 ? 0.3 : 0;
        if (band) glow.push({ x, y, rgb: colors.aura, a: tier.aura * band * pulse });
      }
    }
  }

  // motes: tiny sparks rising from the item's lower half, each with its own character (`MoteMotion`), speed, arc and
  // start; every spark respawns somewhere new the moment it fades, at its own offset, so nothing syncs up or visibly
  // resets. Sparks are drawn in 2-screen-px spark pixels (`w`/`h` on the cell), not whole cells: a 3-px cell with a soft ring
  // round it read as a floating bubble (owner). A quarter cross in front of the item (owner: "go over the cloak a bit")
  // while at full strength; faint colour over dark cloth turned into smudges, so they fade in and out behind it.
  const m = tier.motion, PX = SPARK_PX / SUB;
  for (let i = 0; i < tier.motes; i++) {
    const pick = rand(seed, i, 14), kind = pick < m.drift ? 'drift' : pick < m.drift + m.dart ? 'dart' : 'rise';
    const speed = rand(seed, i, 12);
    const life = (m.life[0] + (1 - speed) * (m.life[1] - m.life[0])) * (kind === 'drift' ? 1.35 : kind === 'dart' ? 0.7 : 1);
    const rise = (m.rise[0] + speed * (m.rise[1] - m.rise[0])) * (kind === 'drift' ? 0.7 : kind === 'dart' ? 1.15 : 1);
    const off = rand(seed, i, 7) * life, age = (t + off) % life, gen = Math.floor((t + off) / life);
    // how far this spark gets: some burn out early, most travel (nearly) the full climb
    const reach = 0.45 + 0.55 * Math.sqrt(rand(seed, i, gen, 21)), p = age / life;
    if (p > reach) continue;
    // across: two random draws averaged, so the dust thins out towards the sides instead of reaching the stage's
    // edges (owner: "goes out too far")
    const x0 = cx + ((rand(seed, i, gen, 1) + rand(seed, i, gen, 11)) / 2 - 0.5) * s.size * 1.1, y0 = cy + (0.15 + rand(seed, i, gen, 2) * 0.4) * s.size;
    // the climb: drifters steady, risers speeding up, darts fast off the mark and easing out. Sideways: one slow arc
    // (under a full cycle per life, so it bends rather than wobbles like a bubble) plus a drift that grows with height.
    // Some sparks get a brief kick upwards at their own moment: energy let go, not an object floating
    const climb = (q: number) => (kind === 'drift' ? q : kind === 'dart' ? 1 - (1 - q) ** 1.6 : 0.35 * q + 0.65 * q * q);
    const arc = m.sway * (kind === 'dart' ? 0.4 : kind === 'drift' ? 1 : 0.7) * (0.5 + rand(seed, i, gen, 15) * 0.5);
    const cyc = 0.35 + rand(seed, i, gen, 16) * 0.55, ph = rand(seed, i, gen, 17) * Math.PI * 2, lean = (rand(seed, i, gen, 13) - 0.5) * 2 * m.sway;
    const kick = rand(seed, i, gen, 18) < m.kick ? 2 + rand(seed, i, gen, 20) * 3 : 0, k0 = 0.15 + rand(seed, i, gen, 19) * 0.45;
    const burst = (q: number) => { const u = Math.min(1, Math.max(0, (q - k0) / 0.1)); return kick * u * u * (3 - 2 * u); };
    const pos = (q: number) => [x0 + arc * (Math.sin(ph + q * cyc * Math.PI * 2) - Math.sin(ph)) + lean * q * q, y0 - rise * climb(q) - burst(q)] as const;
    const [fx, fy] = pos(p);
    const x = Math.round(fx * SUB) / SUB, y = Math.round(fy * SUB) / SUB;
    // the trail follows the spark's own direction, a pixel per ~5 cells/s of speed (darts streak, drifters have none)
    const dq = Math.min(p, 40 / life), [bx, by] = pos(p - dq), vx = (fx - bx) / (dq * life / 1000 || 1), vy = (fy - by) / (dq * life / 1000 || 1);
    const v = Math.hypot(vx, vy), trail = Math.min(5, Math.floor(v / 5)), ux = v ? vx / v : 0, uy = v ? vy / v : -1;
    // strength: its own (0.75–1 of the rarity's), fading out over the second half of its reach and gone at the end, a
    // short fade-in at birth; flickering sparks dip for a 50-ms beat now and then
    const pr = p / reach, flick = rand(seed, i, 22) < m.flicker && rand(seed, i, Math.floor(t / 50), 23) < 0.3 ? 0.3 : 1;
    const a = m.alpha * (0.75 + 0.25 * rand(seed, i, gen, 24)) * Math.min(1, age / 120) * (pr < 0.5 ? 1 : (1 - pr) / 0.5) * flick;
    const pal = tier.palette, rgb = pal ? pal[i % pal.length]! : i % 2 ? colors.spark2 : colors.spark, top = pal ? pal[0]! : rgb;
    // drifters stay behind: slow faint specks over dark cloth read as smudges
    const layer = kind !== 'drift' && rand(seed, i, gen, 10) < OVER && p >= 0.05 && p <= 0.6 ? front : back;
    // dx, dy, ww, hh in spark pixels
    const put = (dx: number, dy: number, c: Rgb, k: number, ww = 1, hh = 1, alpha = a) => {
      const px = x + dx * PX, py = y + dy * PX;
      if (px >= 0 && py >= 0 && px < w && py < h) layer.push({ x: px, y: py, rgb: c, a: Math.min(1, alpha * k), w: ww * SPARK_PX, h: hh * SPARK_PX });
    };
    // a spark = a bright head with a pixel of saturated colour behind it: on the pale light disc a lifted-to-white
    // pixel alone vanished, the colour pixel gives it its edge. Most are that 1 × 2; some just a coloured point, a few
    // bigger. The trail (single pixels stepping back along the way it came) starts behind the body
    const head = mix(top, WHITE, m.lift), shape = rand(seed, i, gen, 8), bk = (k: number) => [Math.round(-ux * k), Math.round(-uy * k)] as const;
    const big = shape < tier.embers && kind !== 'dart' && p < 0.5, dot = !big && shape > 0.7;
    const from = dot ? 1 : 2;
    for (let k = 0; k < trail; k++) put(...bk(from + k), rgb, [0.6, 0.4, 0.25, 0.15, 0.1][k]!);
    if (rand(seed, i, Math.floor(t / BEAT_MS), 9) < tier.twinkle) {
      // a twinkle: the spark flares white with a pixel above and below — a tiny vertical glint, no cross
      put(0, 0, WHITE, 1, 1, 1, 1);
      put(0, -1, head, 0.6, 1, 1, 1);
      put(0, 1, head, 0.6, 1, 1, 1);
    } else if (big) {
      // a few bigger sparks: 2 × 2 px of colour with the bright head in a corner, thinning to 1 × 2 as they rise
      put(0, 0, rgb, 1, p < 0.25 ? 2 : 1, 2);
      put(0, 0, head, 1);
    } else if (dot) {
      // a plain point of light in the spark's colour
      put(0, 0, mix(rgb, WHITE, m.lift * 0.5), 1);
    } else {
      put(...bk(1), rgb, 1);
      put(0, 0, head, 1);
    }
  }

  // glints: a bright edge pixel flashes for a few steps, once per loop each, at its own moment
  for (let i = 0; i < tier.glints && s.bright.length; i++) {
    const at = (0.1 + 0.45 * i + rand(seed, i, 3) * 0.1) % 1, step = Math.floor((phase - at) * LOOP_MS / BEAT_MS);
    if (step < 0 || step > 3) continue;
    const [bx, by] = s.bright[Math.floor(rand(seed, i, cycle, 4) * s.bright.length)]!;
    front.push({ x: ox + bx, y: oy + by, rgb: WHITE, a: step === 1 || step === 2 ? 1 : 0.55 });
    if (step === 1 || step === 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) front.push({ x: ox + bx + dx, y: oy + by + dy, rgb: WHITE, a: 0.4 });
  }

  // sparkles: just outside the silhouette, each slot on its own rhythm, a new spot every cycle
  for (let i = 0; i < tier.sparkles && s.rim.length; i++) {
    const period = LOOP_MS / 2, off = (i / tier.sparkles) * period + rand(seed, i, 5) * 300;
    const age = Math.floor(((t + off) % period) / BEAT_MS), gen = Math.floor((t + off) / period);
    if (age > 4) continue;
    const [rx, ry] = s.rim[Math.floor(rand(seed, i, gen, 6) * s.rim.length)]!;
    // in the tier's palette when it has one, so the sparkles match the motes (the item's own gold stood out, owner)
    const rgb = tier.palette ? tier.palette[i % tier.palette.length]! : i % 2 ? colors.spark2 : colors.spark;
    sparkle(ox + rx, oy + ry, age, rgb, tier.refined, tier.arm, front);
  }

  const inside = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < w && c.y < h;
  return { glow, back: back.filter(inside), front: front.filter(inside) };
}

/** The colours for an item: the per-item brief, else its own tint for the aura with gold (legendary) or brass sparkles. */
export function showcaseColors(item: string, s: SpriteInfo, rarity: Rarity): ShowcaseColors {
  const o = SHOWCASE_COLORS[item] ?? {};
  const spark = o.spark ?? (rarity === 'legendary' ? GOLD : BRASS);
  return { aura: o.aura ?? s.tint, spark, spark2: o.spark2 ?? spark };
}
