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
/** A cell to paint; motes sit on a finer grid (thirds of a cell, `SUB`) so they rise one screen pixel at a time. */
export interface Cell { x: number; y: number; rgb: Rgb; a: number }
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
  motes: number;
  /** Share of motes that rise as embers: 2 × 2 at the bottom, tapering to one cell at the top. */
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
  common: { glow: 0.3, aura: 0, sparkles: 0, glints: 0, motes: 0, embers: 0, palette: null, twinkle: 0, refined: false, arm: 1, light: WARM },
  uncommon: { glow: 0.36, aura: 0.14, sparkles: 0, glints: 0, motes: 30, embers: 0.2, palette: null, twinkle: 0, refined: false, arm: 1, light: WARM },
  rare: { glow: 0.5, aura: 0.26, sparkles: 3, glints: 1, motes: 72, embers: 0.3, palette: null, twinkle: 0, refined: false, arm: 2, light: SILVER },
  legendary: { glow: 0.6, aura: 0.34, sparkles: 6, glints: 2, motes: 180, embers: 0.4, palette: PREMIUM_GOLD, twinkle: 0.06, refined: true, arm: 3, light: PALE_GOLD },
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
/** The most births skipped at the bottom of the light's breath (0 = a steady stream). */
const PULSE = 0.35;
/** Share of motes born on the item's outline (the rest rise from behind it). */
const EDGE_BORN = 0.45;
/** Share of motes that drift in front of the item instead of behind it. */
const OVER = 0.25;
/** A mote's strength before it starts fading (owner: 80 %). */
const MOTE_ALPHA = 0.8;
/** A mote's halo strength relative to its core. */
const HALO = 0.25;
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

  // motes: cells rising off the item's outline, fading in and out in steps; embers start as a 2 × 2 block
  // and taper (a cell with a fainter one under it, then a single cell) as they rise. A quarter drift in front of the
  // item (owner: "go over the cloak a bit") while at full strength; faint gold over dark cloth turned into brown
  // smudges, so they fade in and out behind it.
  // where motes are born: some on the cells just outside the silhouette, below its top quarter (a mote born on top of
  // the item has nowhere to rise), so they visibly come off the item (owner); the rest from behind it as before (all
  // on the outline made a flame-like sheath down the item's sides)
  const emit = s.rim.filter(([, ry]) => ry > s.size * 0.25);
  // cooling: born hot (the palette's highlight lifted towards white), its own colour by a third of the way, then
  // sinking towards the palette's deepest tone as it fades — energy burning off rather than a bead of one colour
  const tones = tier.palette ?? [colors.spark, colors.spark2], luma = (c: Rgb) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  const hot = mix(tones[0]!, WHITE, 0.45), deep = tones.reduce((d, c) => (luma(c) < luma(d) ? c : d));
  const cool = (own: Rgb, p: number): Rgb => (p < 0.35 ? mix(hot, own, p / 0.35) : mix(own, deep, ((p - 0.35) / 0.65) * 0.75));
  for (let i = 0; i < tier.motes; i++) {
    // flowing, not bubbling (owner): each mote has its own speed, speeds up as it rises, follows a gentle curve
    // instead of a side-to-side wobble, and leaves a short fading trail once it moves fast
    // depth, fixed per mote: NEAR motes (the ones that cross in front of the item) are brighter and quicker, FAR ones
    // dimmer and slower, so the aura surrounds the item instead of sitting flat behind it
    const depth = rand(seed, i, 10), near = depth < OVER, far = depth >= 0.7;
    const pace = near ? 0.8 : far ? 1.2 : 1, reach = near ? 1.15 : far ? 0.85 : 1, strength = near ? 1.2 : far ? 0.6 : 1;
    const speed = rand(seed, i, 12), life = (2000 + (1 - speed) * 1600) * pace, rise = (14 + speed * 10) * reach;
    const off = rand(seed, i, 7) * life, age = (t + off) % life, gen = Math.floor((t + off) / life);
    // the pulse: births follow the light's breathing loosely — on the out-breath up to `PULSE` of new motes sit their
    // life out, so the aura swells and settles every loop without anything moving in step
    const born = Math.sin(((((t - age) % LOOP_MS) + LOOP_MS) % LOOP_MS / LOOP_MS) * Math.PI * 2);
    if (rand(seed, i, gen, 26) < PULSE * (1 - born) / 2) continue;
    // outline-born: a new outline cell every life, jittered within its cell so births don't line up on the grid, leaning
    // a little outwards as it rises. The rest: across two random draws averaged, so the dust thins out towards the
    // sides instead of reaching the stage's edges (owner: "goes out too far")
    const edge = emit.length > 0 && rand(seed, i, 25) < EDGE_BORN, [ex, ey] = edge ? emit[Math.floor(rand(seed, i, gen, 1) * emit.length)]! : [0, 0];
    const x0 = edge ? ox + ex + rand(seed, i, gen, 11) - 0.5 : cx + ((rand(seed, i, gen, 1) + rand(seed, i, gen, 11)) / 2 - 0.5) * s.size * 1.1;
    const y0 = edge ? oy + ey + rand(seed, i, gen, 2) - 0.5 : cy + (0.15 + rand(seed, i, gen, 2) * 0.4) * s.size;
    const p = age / life, curve = edge ? Math.sign(x0 - cx) * (1 + rand(seed, i, gen, 13) * 2) : (rand(seed, i, gen, 13) - 0.5) * 8;
    const x = Math.round((x0 + curve * p * p) * SUB) / SUB, y = Math.round((y0 - rise * (0.65 * p + 0.35 * p * p)) * SUB) / SUB;
    // cells per second right now → trail length (0–2 cells)
    const v = rise * (0.65 + 0.7 * p) / (life / 1000), trail = far ? 0 : v > 9 ? 2 : v > 5 ? 1 : 0;
    // owner: 80 % strength, fading out only over the second half of the rise, gone at the top (a 0.15-s fade-in at
    // birth keeps a new mote from popping in)
    const a = Math.min(1, MOTE_ALPHA * strength) * Math.min(1, age / 150) * (p < 0.5 ? 1 : (1 - p) / 0.5);
    // embers stay behind the item: a bright 2 × 2 block over the cloth read as a blob
    const ember = !near && rand(seed, i, gen, 8) < tier.embers;
    const pal = tier.palette, rgb = cool(pal ? pal[i % pal.length]! : i % 2 ? colors.spark2 : colors.spark, p), top = p < 0.35 ? rgb : mix(pal ? pal[0]! : rgb, rgb, 0.5);
    const layer = near && p >= 0.05 && p <= 0.6 ? front : back;
    const put = (dx: number, dy: number, c: Rgb, k: number, alpha = a) => {
      const px = x + dx, py = y + dy;
      if (px >= 0 && py >= 0 && px < w && py < h) layer.push({ x: px, y: py, rgb: c, a: Math.min(1, alpha * k) });
    };
    if (rand(seed, i, Math.floor(t / BEAT_MS), 9) < tier.twinkle) {
      // a twinkle: a white core at full strength with faint highlight arms (full arms made a thick plus, owner)
      put(0, 0, WHITE, 1, 1);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) put(dx, dy, top, 0.3, 1);
    } else {
      // a glowing mote (owner: "flat, not that glowy"): a core in its colour with its top cell lifted towards white;
      // single cells also get a faint halo of the same colour (drawn first, so the core sits on top). Embers: a 2 × 2
      // core, then 1 × 2, then a single cell as they rise.
      const core: (readonly [number, number, number])[] = ember && p < 0.4 ? [[0, 0, 1], [1, 0, 0.9], [0, 1, 0.75], [1, 1, 0.6]]
        : ember && p < 0.7 ? [[0, 0, 1], [0, 1, 0.6]] : [[0, 0, 1]];
      // no halo over the item (coloured haze on dark cloth turns mauve) and none round the bigger ember shapes (a ring
      // round a block with a light corner read as a bubble, owner): only single-cell motes get one
      if (layer === back && core.length === 1) for (const [hx, hy] of N4) put(hx, hy, rgb, HALO);
      // the trail: fading cells straight below the core
      const foot = Math.max(...core.map(([, dy]) => dy));
      for (let k = 1; k <= trail; k++) put(0, foot + k, rgb, k === 1 ? 0.55 : 0.25);
      // only the top cell is lifted towards white; the rest keep their full colour (lifting all of them washed reds to pink)
      core.forEach(([dx, dy, k], n) => put(dx, dy, n === 0 ? mix(top, WHITE, 0.35) : rgb, k));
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
