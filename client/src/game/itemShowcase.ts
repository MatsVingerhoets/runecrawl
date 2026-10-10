import type { Rarity } from '@runecrawl/shared';

/**
 * The Item Showcase (item-anim-01, owner 2026-10-09): the modal presents an important item instead of animating it.
 * The sprite never moves; a calm loop plays around it on the sprite's own pixel grid (one cell = one sprite pixel):
 * a stepped light disc behind it, a faint aura in the item's colour hugging the silhouette, a few sparkles just outside
 * it, a rare glint on its brightest edge pixels, a slow light sweep across its lit pixels and a few motes drifting up.
 * Rarity scales it (common: the light disc only). The stage is light parchment, so light reads as lighter-than-page
 * and sparkles use deep, saturated colours (a pale gold vanished on it, first capture 2026-10-09).
 * Owner 2026-10-10: premium and restrained, never flashy — one thing at a time, small sparkles that fade in and out
 * slowly, single-pixel glints, a faint sweep; every effect has quiet moments around it. Then "a bit too quiet, especially
 * the higher rarities" → rare / legendary raised again; then "make it more, go with your gut … no need to be restrained,
 * let's find a good one first" → v3: slowly turning light rays behind rare / legendary, a breathing aura, bigger star
 * sparkles that may overlap, a stream of rising motes, a brighter sweep; steep rarity scaling. Then "the rays look too
 * much alike, colour alone is not enough" + "all items should bob up and down a bit like the portal" → v4: each rarity
 * has its own MOTION in the game's rarity colours (history list: rare blue, legendary gold) — legendary a gold
 * sunburst (long rays one way, short rays the other), rare blue rings pulsing outwards, no rays; uncommon green-tinted
 * motes; every item bobs 0–2 cells (0–6 px, like the board portal) over a floor shadow that shrinks as it rises.
 * Pure: `analyseSprite` reads the icon once, `showcaseFrame` turns a time into pixels; ItemShowcase.tsx paints them.
 */

export type Rgb = readonly [number, number, number];
export interface Cell { x: number; y: number; rgb: Rgb; a: number }
export interface SpriteInfo {
  size: number;
  /** Opaque cells (the silhouette) as y * size + x. */
  solid: ReadonlySet<number>;
  /** Transparent cells touching the silhouette: where sparkles sit. */
  rim: readonly (readonly [number, number])[];
  /** Luminance of every cell (0–255; 0 where transparent): the sweep skips dark pixels (outline, hood shadow). */
  lum: Float32Array;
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
  /** Gold rays turning slowly behind the item (legendary): how many, and their peak alpha; a short set turns back. */
  rays: number;
  rayAlpha: number;
  /** Rings pulsing outwards from the item per loop (rare), and their peak alpha. */
  ripples: number;
  rippleAlpha: number;
  /** The tier's own colour: rings, motes and the sparkles' second colour (the game's rarity colours, deepened). */
  accent: Rgb;
  sparkles: number;
  /** A sparkle's arm length at its peak, in cells. */
  sparkleSize: number;
  /** Peak alpha of the light sweep (0 = none). */
  sweep: number;
  glints: number;
  motes: number;
  /** Eight-point sparkles at their peak instead of plus signs. */
  refined: boolean;
}

/** Rarity → effect strength (owner: common minimal, uncommon motes, rare glow + shimmer, legendary a bit more). */
export const SHOWCASE_TIERS: Record<Rarity, Tier> = {
  common: { glow: 0.32, aura: 0, rays: 0, rayAlpha: 0, ripples: 0, rippleAlpha: 0, accent: [196, 140, 52], sparkles: 0, sparkleSize: 1, sweep: 0, glints: 1, motes: 0, refined: false },
  uncommon: { glow: 0.38, aura: 0.2, rays: 0, rayAlpha: 0, ripples: 0, rippleAlpha: 0, accent: [120, 150, 50], sparkles: 1, sparkleSize: 1, sweep: 0.25, glints: 1, motes: 5, refined: false },
  rare: { glow: 0.45, aura: 0.32, rays: 0, rayAlpha: 0, ripples: 2, rippleAlpha: 0.75, accent: [58, 120, 196], sparkles: 3, sparkleSize: 2, sweep: 0.38, glints: 2, motes: 7, refined: false },
  legendary: { glow: 0.55, aura: 0.42, rays: 8, rayAlpha: 0.55, ripples: 0, rippleAlpha: 0, accent: [228, 150, 30], sparkles: 5, sparkleSize: 3, sweep: 0.5, glints: 2, motes: 11, refined: true },
};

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

/** One loop (owner: calm, 2–4 s; the slow end of it); the picture steps at 10 fps like hand-made frames. */
export const LOOP_MS = 4000;
export const STEP_MS = 100;

const WHITE: Rgb = [255, 250, 232];
const GOLD: Rgb = [226, 160, 40];
const BRASS: Rgb = [196, 140, 52];
/** Rays: warm gold — a pale sunlight vanished into the light disc on the parchment, the item's purple went mauve-grey. */
const RAY_GOLD: Rgb = [228, 166, 50];
const SHADOW: Rgb = [92, 64, 30];
/** The bob (owner: like the board portal, which floats 0–6 px over a shadow): 0–2 cells, one rise and fall per 2 s. */
export const BOB_CELLS = 2;
export const BOB_MS = LOOP_MS / 2;
/** The rays turn once in this time (slow, so they drift rather than spin). */
const RAY_TURN_MS = 24000;

/** A small deterministic hash → [0, 1). */
const rand = (...n: number[]): number => {
  let h = 2166136261;
  for (const v of n) { h ^= v + 0x9e3779b9; h = Math.imul(h, 16777619); h ^= h >>> 13; }
  return ((h >>> 0) % 100000) / 100000;
};

/** Reads an RGBA icon (size × size) once: silhouette, rim, bright edge pixels and its tint. */
export function analyseSprite(rgba: Uint8ClampedArray | Uint8Array, size: number): SpriteInfo {
  const at = (x: number, y: number) => (y * size + x) * 4;
  const opaque = (x: number, y: number) => x >= 0 && y >= 0 && x < size && y < size && rgba[at(x, y) + 3]! > 128;
  const lum = (x: number, y: number) => { const i = at(x, y); return 0.3 * rgba[i]! + 0.59 * rgba[i + 1]! + 0.11 * rgba[i + 2]!; };
  const solid = new Set<number>(), lums = new Float32Array(size * size), rim: [number, number][] = [], lit: [number, number, number][] = [];
  let r = 0, g = 0, b = 0, n = 0;
  const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    if (!opaque(x, y)) {
      if (N4.some(([dx, dy]) => opaque(x + dx, y + dy))) rim.push([x, y]);
      continue;
    }
    solid.add(y * size + x);
    lums[y * size + x] = lum(x, y);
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
  return { size, solid, lum: lums, dist, rim, bright, tint };
}

/** How many steps a sparkle lives (1 s). */
const SPARKLE_STEPS = 10;

/**
 * One four-point star by its age step: a dot fades in, the arms grow to `size` cells and shrink back, the tips fainter
 * than the white heart. Refined (legendary): short diagonal rays at the peak.
 */
function sparkle(cx: number, cy: number, step: number, rgb: Rgb, size: number, refined: boolean, out: Cell[]) {
  const put = (x: number, y: number, a: number, c: Rgb = rgb) => out.push({ x: cx + x, y: cy + y, rgb: c, a });
  const arm = Math.min(size, [0, 0, 1, 2, 3, 3, 2, 1, 0, 0][step] ?? 0);
  put(0, 0, [0.4, 0.7, 1, 1, 1, 1, 1, 1, 0.7, 0.4][step] ?? 0, arm ? WHITE : rgb);
  for (let k = 1; k <= arm; k++) {
    const a = 1 - (k - 1) * 0.3;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(dx * k, dy * k, a);
  }
  if (refined && arm >= 2) for (const [dx, dy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) put(dx, dy, 0.55);
}

/**
 * The pixels of one moment. `w` × `h` is the canvas in cells, the sprite sits at (`ox`, `oy`). `back` goes under the
 * sprite (glow, motes), `front` over it (sweep, glints, sparkles). `seed` varies the spots per item.
 */
/** How many cells the item floats above its rest position at this moment: an eased rise and fall in whole cells. */
export function bobLift(ms: number): number {
  const t = Math.floor(ms / STEP_MS) * STEP_MS;
  return Math.round(((1 - Math.cos(((t % BOB_MS) / BOB_MS) * Math.PI * 2)) / 2) * BOB_CELLS);
}

export function showcaseFrame(ms: number, tier: Tier, s: SpriteInfo, colors: ShowcaseColors, w: number, h: number, ox: number, restY: number, seed = 0): { back: Cell[]; front: Cell[]; lift: number } {
  const back: Cell[] = [], front: Cell[] = [];
  const t = Math.floor(ms / STEP_MS) * STEP_MS;
  const phase = (t % LOOP_MS) / LOOP_MS, cycle = Math.floor(t / LOOP_MS);
  // the sprite and everything that hugs it (aura, sweep, glints, sparkles) ride the bob; light, rays, rings, motes and
  // the shadow stay put at the rest position
  const lift = bobLift(ms), oy = restY - lift;
  const cx = ox + s.size / 2 - 0.5, cy = restY + s.size / 2 - 0.5;

  const local = (x: number, y: number) => (x >= ox && y >= oy && x < ox + s.size && y < oy + s.size ? (y - oy) * s.size + (x - ox) : -1);
  // light disc: stepped bands of warm light with checker dither between them, breathing one cell over the loop;
  // the aura: the item's colour in three bands hugging the silhouette, pulsing softly with the same breath
  const breath = Math.sin(phase * Math.PI * 2);
  // shadow: a flat dark ellipse on the floor under the item's lowest row, narrower and fainter as it rises
  {
    let bottom = 0, left = s.size, right = 0;
    for (const k of s.solid) { const x = k % s.size, y = Math.floor(k / s.size); bottom = Math.max(bottom, y); left = Math.min(left, x); right = Math.max(right, x); }
    const sy = restY + bottom + 2, half = ((right - left) / 2) * (0.6 - lift * 0.08), mid = ox + (left + right) / 2;
    for (let x = Math.floor(mid - half); x <= Math.ceil(mid + half); x++) {
      const e = Math.abs(x - mid) / half;
      if (e <= 1) back.push({ x, y: sy, rgb: SHADOW, a: (e < 0.7 ? 0.32 : 0.16) * (1 - lift * 0.15) });
      if (e <= 0.6) back.push({ x, y: sy + 1, rgb: SHADOW, a: 0.12 * (1 - lift * 0.15) });
    }
  }

  // legendary sunburst: long gold rays turning slowly one way, a short set between them turning the other way
  if (tier.rays > 0) {
    const rot = (t / RAY_TURN_MS) * Math.PI * 2, reach = s.size * 0.72;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = local(x, y);
      if (k >= 0 && s.solid.has(k)) continue;
      const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy) / reach, ang = Math.atan2(dy, dx);
      if (d > 1 || d < 0.2) continue;
      const f = (Math.cos(tier.rays * (ang - rot)) + 1) / 2;
      const g = (Math.cos(tier.rays * (ang + rot * 1.5) + Math.PI) + 1) / 2;
      const beam = f > 0.9 ? 1 : f > 0.78 ? ((x + y) % 2 ? 0.5 : 0) : d < 0.7 && g > 0.92 ? 0.6 : 0;
      const fall = d < 0.6 ? 1 : d < 0.8 ? 0.65 : (x + y) % 2 ? 0.35 : 0;
      if (beam && fall) back.push({ x, y, rgb: RAY_GOLD, a: tier.rayAlpha * beam * fall });
    }
  }

  // rare rings: a one-cell ring leaves the light disc and grows outwards, thinning to a dither as it fades
  for (let i = 0; i < tier.ripples; i++) {
    const p = ((phase + i / tier.ripples) % 1), r = s.size * (0.42 + p * 0.34), a = tier.rippleAlpha * (1 - p);
    if (a < 0.05) continue;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = local(x, y);
      if (k >= 0 && s.solid.has(k)) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.1);
      if (Math.abs(d - r) < 0.55 && (p < 0.5 || (x + y) % 2)) back.push({ x, y, rgb: tier.accent, a });
    }
  }
  if (tier.glow > 0 || tier.aura > 0) {
    const R = s.size * 0.5 + 2 + Math.round(breath);
    const pulse = breath > 0.5 ? 1 : breath < -0.5 ? 0.6 : 0.8;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = local(x, y);
      if (k >= 0 && s.solid.has(k)) continue;
      const ring = k >= 0 ? s.dist[k]! : 0;
      if (tier.aura > 0 && ring) {
        const band = ring === 1 ? 1 : ring === 2 ? ((x + y) % 2 ? 0.6 : 0.35) : (x + y) % 2 ? 0.3 : 0;
        if (band) { back.push({ x, y, rgb: colors.aura, a: tier.aura * band * pulse }); continue; }
      }
      if (tier.glow <= 0) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.1) / R;
      const band = d < 0.6 ? 1 : d < 0.72 ? ((x + y) % 2 ? 1 : 0.55) : d < 0.84 ? 0.55 : d < 0.94 ? ((x + y) % 2 ? 0.55 : 0.25) : d < 1.02 ? ((x % 2) + (y % 2) === 0 ? 0.25 : 0) : 0;
      if (band) back.push({ x, y, rgb: WHITE, a: tier.glow * band });
    }
  }

  // motes: cells rising through the glow, fading in and out in steps
  for (let i = 0; i < tier.motes; i++) {
    const life = 3200, off = rand(seed, i, 7) * life, age = (t + off) % life, gen = Math.floor((t + off) / life);
    const x0 = cx + (rand(seed, i, gen, 1) - 0.5) * (s.size + 8), y0 = cy + rand(seed, i, gen, 2) * s.size * 0.45;
    const p = age / life, x = Math.round(x0 + Math.sin(p * Math.PI * 2 + i) * 1.5), y = Math.round(y0 - p * 16);
    const a = p < 0.12 || p > 0.88 ? 0.3 : p < 0.25 || p > 0.75 ? 0.6 : 0.9;
    if (x >= 0 && y >= 0 && x < w && y < h) back.push({ x, y, rgb: i % 2 ? tier.accent : colors.spark, a });
  }

  // sweep: a soft diagonal band of light crossing the silhouette once per loop, only over its lit pixels (white on the
  // outline or a black hood turns grey: skipped)
  if (tier.sweep > 0 && phase >= 0.3 && phase < 0.8) {
    const p = (phase - 0.3) / 0.5, pos = -6 + p * (s.size * 2 + 12);
    for (const k of s.solid) {
      if (s.lum[k]! < 70) continue;
      const sx = k % s.size, sy = Math.floor(k / s.size), d = Math.abs(sx + sy - pos);
      if (d < 2) front.push({ x: ox + sx, y: oy + sy, rgb: WHITE, a: tier.sweep * (d < 1 ? 1 : 0.35) });
    }
  }

  // glints: one bright edge pixel brightens and fades over half a second, once per loop each, away from the sweep;
  // its peak step shows a cross
  for (let i = 0; i < tier.glints && s.bright.length; i++) {
    const at = 0.05 + 0.82 * i + rand(seed, i, 3) * 0.05, step = Math.floor((phase - at) * LOOP_MS / STEP_MS);
    const a = [0.35, 0.7, 1, 0.7, 0.35][step];
    if (a === undefined) continue;
    const [bx, by] = s.bright[Math.floor(rand(seed, i, cycle, 4) * s.bright.length)]!;
    front.push({ x: ox + bx, y: oy + by, rgb: WHITE, a });
    if (step >= 1 && step <= 3) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) front.push({ x: ox + bx + dx, y: oy + by + dy, rgb: WHITE, a: step === 2 ? 0.6 : 0.3 });
  }

  // sparkles: just outside the silhouette, one per slot per loop, spread evenly so two never overlap; a new spot each loop
  for (let i = 0; i < tier.sparkles && s.rim.length; i++) {
    const period = LOOP_MS, off = (i / tier.sparkles) * period + rand(seed, i, 5) * 400;
    const age = Math.floor(((t + off) % period) / STEP_MS), gen = Math.floor((t + off) / period);
    if (age >= SPARKLE_STEPS) continue;
    const [rx, ry] = s.rim[Math.floor(rand(seed, i, gen, 6) * s.rim.length)]!;
    sparkle(ox + rx, oy + ry, age, i % 2 ? colors.spark2 : colors.spark, tier.sparkleSize, tier.refined, front);
  }

  const inside = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < w && c.y < h;
  return { back: back.filter(inside), front: front.filter(inside), lift };
}

/** The colours for an item: the per-item brief, else its own tint for the aura with gold (legendary) or brass sparkles. */
export function showcaseColors(item: string, s: SpriteInfo, rarity: Rarity): ShowcaseColors {
  const o = SHOWCASE_COLORS[item] ?? {};
  const spark = o.spark ?? (rarity === 'legendary' ? GOLD : BRASS);
  return { aura: o.aura ?? s.tint, spark, spark2: o.spark2 ?? SHOWCASE_TIERS[rarity].accent };
}
