import type { Rarity } from '@runecrawl/shared';

/**
 * The Item Showcase (item-anim-01, owner 2026-10-09): the modal presents an important item instead of animating it.
 * The sprite never moves; a calm loop plays around it on the sprite's own pixel grid (one cell = one sprite pixel):
 * a stepped light disc behind it, a faint aura in the item's colour hugging the silhouette, a few sparkles just outside
 * it, a rare glint on its brightest edge pixels, a slow light sweep across its lit pixels and a few motes drifting up.
 * Rarity scales it (common: the light disc only). The stage is light parchment, so light reads as lighter-than-page
 * and sparkles use deep, saturated colours (a pale gold vanished on it, first capture 2026-10-09).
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
  sparkles: number;
  /** Peak alpha of the light sweep (0 = none). */
  sweep: number;
  glints: number;
  motes: number;
  /** Eight-point sparkles at their peak instead of plus signs. */
  refined: boolean;
  /** Arm length of a sparkle at its peak (cells). */
  arm: number;
  /** The light disc's colour: the rarity reads at a glance (warm white → cool silver → pale gold). */
  light: Rgb;
}

const WARM: Rgb = [255, 250, 232];
const SILVER: Rgb = [214, 232, 255];
const PALE_GOLD: Rgb = [255, 228, 140];

/**
 * Rarity → effect strength (owner: common minimal, uncommon motes, rare glow + shimmer, legendary a bit more). The
 * first pass read "too quiet, especially the higher rarities": a steep step, and the light's colour tells rare from
 * legendary at a glance (the owner turned down rays and rings, 2026-10-10).
 */
export const SHOWCASE_TIERS: Record<Rarity, Tier> = {
  common: { glow: 0.3, aura: 0, sparkles: 0, sweep: 0, glints: 0, motes: 0, refined: false, arm: 1, light: WARM },
  uncommon: { glow: 0.36, aura: 0.14, sparkles: 0, sweep: 0, glints: 0, motes: 3, refined: false, arm: 1, light: WARM },
  rare: { glow: 0.5, aura: 0.26, sparkles: 2, sweep: 0.3, glints: 1, motes: 4, refined: false, arm: 2, light: SILVER },
  legendary: { glow: 0.6, aura: 0.34, sparkles: 4, sweep: 0.4, glints: 2, motes: 6, refined: true, arm: 3, light: PALE_GOLD },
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

/** One loop (owner: calm, 2–4 s); the picture steps at 10 fps like hand-made frames. */
export const LOOP_MS = 3600;
export const STEP_MS = 100;

const WHITE: Rgb = [255, 250, 232];
const GOLD: Rgb = [226, 160, 40];
const BRASS: Rgb = [196, 140, 52];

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
 * The pixels of one moment. `w` × `h` is the canvas in cells, the sprite sits at (`ox`, `oy`). `back` goes under the
 * sprite (glow, motes), `front` over it (sweep, glints, sparkles). `seed` varies the spots per item.
 */
export function showcaseFrame(ms: number, tier: Tier, s: SpriteInfo, colors: ShowcaseColors, w: number, h: number, ox: number, oy: number, seed = 0): { back: Cell[]; front: Cell[] } {
  const back: Cell[] = [], front: Cell[] = [];
  const t = Math.floor(ms / STEP_MS) * STEP_MS;
  const phase = (t % LOOP_MS) / LOOP_MS, cycle = Math.floor(t / LOOP_MS);
  const cx = ox + s.size / 2 - 0.5, cy = oy + s.size / 2 - 0.5;

  const local = (x: number, y: number) => (x >= ox && y >= oy && x < ox + s.size && y < oy + s.size ? (y - oy) * s.size + (x - ox) : -1);
  // light disc: stepped bands of warm light with checker dither between them, breathing one cell over the loop;
  // the aura: the item's colour in three bands hugging the silhouette, pulsing softly with the same breath
  const breath = Math.sin(phase * Math.PI * 2);
  if (tier.glow > 0 || tier.aura > 0) {
    const R = s.size * 0.5 + 2 + Math.round(breath);
    const pulse = breath > 0.5 ? 1 : breath < -0.5 ? 0.7 : 0.85;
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
      if (band) back.push({ x, y, rgb: tier.light, a: tier.glow * band });
    }
  }

  // motes: single cells rising slowly through the glow, fading in and out in steps
  for (let i = 0; i < tier.motes; i++) {
    const life = 3000, off = rand(seed, i, 7) * life, age = (t + off) % life, gen = Math.floor((t + off) / life);
    const x0 = cx + (rand(seed, i, gen, 1) - 0.5) * (s.size + 8), y0 = cy + rand(seed, i, gen, 2) * s.size * 0.45;
    const p = age / life, x = Math.round(x0 + Math.sin(p * Math.PI * 2 + i) * 1), y = Math.round(y0 - p * 10);
    const a = p < 0.15 || p > 0.85 ? 0.25 : p < 0.3 || p > 0.7 ? 0.45 : 0.65;
    if (x >= 0 && y >= 0 && x < w && y < h) back.push({ x, y, rgb: i % 2 ? colors.spark2 : colors.spark, a });
  }

  // sweep: a soft diagonal band of light crossing the silhouette once per loop, only over its lit pixels (white on the
  // outline or a black hood turns grey: skipped)
  if (tier.sweep > 0 && phase >= 0.35 && phase < 0.75) {
    const p = (phase - 0.35) / 0.4, pos = -6 + p * (s.size * 2 + 12);
    for (const k of s.solid) {
      if (s.lum[k]! < 70) continue;
      const sx = k % s.size, sy = Math.floor(k / s.size), d = Math.abs(sx + sy - pos);
      if (d < 2.5) front.push({ x: ox + sx, y: oy + sy, rgb: WHITE, a: tier.sweep * (d < 1 ? 1 : 0.4) });
    }
  }

  // glints: a bright edge pixel flashes for a few steps, once per loop each, at its own moment
  for (let i = 0; i < tier.glints && s.bright.length; i++) {
    const at = (0.1 + 0.45 * i + rand(seed, i, 3) * 0.1) % 1, step = Math.floor((phase - at) * LOOP_MS / STEP_MS);
    if (step < 0 || step > 3) continue;
    const [bx, by] = s.bright[Math.floor(rand(seed, i, cycle, 4) * s.bright.length)]!;
    front.push({ x: ox + bx, y: oy + by, rgb: WHITE, a: step === 1 || step === 2 ? 1 : 0.55 });
    if (step === 1 || step === 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) front.push({ x: ox + bx + dx, y: oy + by + dy, rgb: WHITE, a: 0.4 });
  }

  // sparkles: just outside the silhouette, each slot on its own rhythm, a new spot every cycle
  for (let i = 0; i < tier.sparkles && s.rim.length; i++) {
    const period = LOOP_MS / 2, off = (i / tier.sparkles) * period + rand(seed, i, 5) * 300;
    const age = Math.floor(((t + off) % period) / STEP_MS), gen = Math.floor((t + off) / period);
    if (age > 4) continue;
    const [rx, ry] = s.rim[Math.floor(rand(seed, i, gen, 6) * s.rim.length)]!;
    sparkle(ox + rx, oy + ry, age, i % 2 ? colors.spark2 : colors.spark, tier.refined, tier.arm, front);
  }

  const inside = (c: Cell) => c.x >= 0 && c.y >= 0 && c.x < w && c.y < h;
  return { back: back.filter(inside), front: front.filter(inside) };
}

/** The colours for an item: the per-item brief, else its own tint for the aura with gold (legendary) or brass sparkles. */
export function showcaseColors(item: string, s: SpriteInfo, rarity: Rarity): ShowcaseColors {
  const o = SHOWCASE_COLORS[item] ?? {};
  const spark = o.spark ?? (rarity === 'legendary' ? GOLD : BRASS);
  return { aura: o.aura ?? s.tint, spark, spark2: o.spark2 ?? spark };
}
