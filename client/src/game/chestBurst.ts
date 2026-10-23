/**
 * anim-01-chest-open (owner 2026-09-29: "the lid opens → the item comes up out of the chest with pixel-art particles → it
 * moves to the centre of the screen and grows big"): the board half of a chest opening. The chest shows open; the item's
 * icon rises out of its inside (only its rows above the inside's bottom line show, no mask) while sparks in the item's
 * rarity palette fly. At the style's `handoffMs` the found-item modal takes the icon over and flies it to the screen centre.
 * In world px; sparks, shakes and the beam sit on the room kit's 2-px art grid (`PX`).
 *
 * Owner 2026-10-22 ("not sure if im a fan of the animation, can you give me some options?"): four styles to compare live
 * on the walk preview (`&burst=rise|pop|beam|flash`).
 *
 * Owner 2026-10-23 ("i like this one"): the HD chest opens with its RD lid frames (`content_chest_open_f00…f05`) after the
 * style's rattle; everything else starts once the lid is up (`openAt`). The rattle steps 1 px: the HD chest is drawn 1:1.
 */
export const PX = 2;
/** The lid: frames 1…7 of the RD golden-rays opening (`content_chest_rays_f00…f07`), LID_FRAME_MS each (frame 0 = the
 * closed chest, 7 = open with the rays fading; owner 2026-10-23: "take 3 is definatly the best one"). */
export const LID_FRAMES = 8;
export const LID_FRAME_MS = 110;
export const LID_MS = (LID_FRAMES - 1) * LID_FRAME_MS;
const SHAKE = 1;

export type BurstStyle = 'rays' | 'rise' | 'pop' | 'beam' | 'flash';
export const BURST_STYLES: BurstStyle[] = ['rays', 'rise', 'pop', 'beam', 'flash'];

export interface BurstStyleDef {
  label: string;
  /** the closed chest rattles first (anticipation), then shows open */
  shakeMs: number;
  /** the icon comes out of the chest (false: it stays inside, the modal's sprite grows from the chest) */
  item: boolean;
  riseMs: number;
  /** px the icon's bottom ends above the chest's inside line; `overshoot` px more at the peak of a jump */
  lift: number;
  overshoot: number;
  /** a column of light out of the chest while the item rises */
  beam: boolean;
  /** a stepped ring of light from the mouth as it opens */
  flash: boolean;
  sparks: number;
  spawnMs: number;
  /** spark launch speed (px/s up) and spread (px/s sideways); gravity px/s² (negative: they drift up like motes) */
  vy: [number, number];
  spread: number;
  gravity: number;
  life: [number, number];
  /** when the modal takes over (ms from the tap) */
  handoffMs: number;
}

export const BURST_STYLE: Record<BurstStyle, BurstStyleDef> = {
  // the owner's pick (2026-10-23): RD's golden rays do all of it — no drawn sparks, beam or flash, no rising icon; the card
  // grows out of the chest's mouth once the rays have faded
  rays: { label: 'Golden rays (RD)', shakeMs: 0, item: false, riseMs: 0, lift: 0, overshoot: 0, beam: false, flash: false, sparks: 0, spawnMs: 0, vy: [0, 0], spread: 0, gravity: 0, life: [0, 0], handoffMs: 150 + LID_MS },
  rise: { label: 'A · Rise', shakeMs: 0, item: true, riseMs: 560, lift: 6, overshoot: 0, beam: false, flash: false, sparks: 24, spawnMs: 300, vy: [60, 130], spread: 140, gravity: 140, life: [500, 900], handoffMs: 760 + LID_MS },
  pop: { label: 'B · Rattle and pop', shakeMs: 360, item: true, riseMs: 380, lift: 8, overshoot: 12, beam: false, flash: true, sparks: 30, spawnMs: 120, vy: [110, 190], spread: 220, gravity: 320, life: [450, 750], handoffMs: 1120 + LID_MS },
  beam: { label: 'C · Light beam', shakeMs: 360, item: true, riseMs: 900, lift: 14, overshoot: 0, beam: true, flash: false, sparks: 20, spawnMs: 900, vy: [20, 45], spread: 30, gravity: -10, life: [700, 1100], handoffMs: 1500 + LID_MS },
  flash: { label: 'D · Flash, straight to the card', shakeMs: 360, item: false, riseMs: 0, lift: 0, overshoot: 0, beam: false, flash: true, sparks: 26, spawnMs: 100, vy: [90, 170], spread: 200, gravity: 260, life: [400, 700], handoffMs: 620 + LID_MS },
};

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const easeOut = (t: number) => 1 - (1 - clamp01(t)) ** 3;
const grid = (v: number) => Math.round(v / PX) * PX;

/** The rattle: the closed chest steps ±1 px every 60 ms while `shakeMs` lasts, else 0. */
export const shakeX = (s: BurstStyleDef, t: number): number => (t >= 0 && t < s.shakeMs ? (Math.floor(t / 60) % 2 ? SHAKE : -SHAKE) : 0);

/** When the lid is all the way up (ms from the tap): the rise, sparks, beam and flash start here. */
export const openAt = (s: BurstStyleDef): number => s.shakeMs + LID_MS;

/** Is the chest still drawn by the burst's own sprite (the rattle, then the lid frames) rather than the board's open chest? */
export const stillClosed = (s: BurstStyleDef, t: number): boolean => t < openAt(s);

/** The lid frame at `t`: 0 (closed) through the rattle, then 1…5, LID_FRAME_MS each; 5 once open. */
export const lidFrame = (s: BurstStyleDef, t: number): number => (t < s.shakeMs ? 0 : Math.min(LID_FRAMES - 1, 1 + Math.floor((t - s.shakeMs) / LID_FRAME_MS)));

/**
 * How far the icon's bottom edge stands above the chest's inside line, `t` ms from the tap: `-size` (all inside) until
 * the lid is up, then up to `lift` (a jump overshoots by `overshoot` at its peak and drops back), whole pixels.
 */
export function riseOffset(s: BurstStyleDef, t: number, size: number): number {
  const u = (t - openAt(s)) / Math.max(1, s.riseMs);
  if (!s.item || u <= 0) return -size;
  if (!s.overshoot) return Math.round(-size + (size + s.lift) * easeOut(u));
  const up = clamp01(u / 0.6), down = clamp01((u - 0.6) / 0.4); // up past the end, then settle back
  return Math.round(-size + (size + s.lift + s.overshoot) * easeOut(up) - s.overshoot * easeOut(down));
}

/** The beam's height above the mouth (px, on the grid) and its alpha step, or null. */
export function beamAt(s: BurstStyleDef, t: number): { h: number; alpha: number } | null {
  const u = t - openAt(s);
  if (!s.beam || u <= 0 || t >= s.handoffMs + 200) return null;
  const fade = t > s.handoffMs ? 0.25 : 0.5;
  return { h: grid(48 * easeOut(u / 300)), alpha: fade };
}

/** The opening flash: a ring's radius (px, on the grid) for its first 240 ms after the lid is up, or null. */
export function flashAt(s: BurstStyleDef, t: number): { r: number; alpha: number } | null {
  const u = t - openAt(s);
  if (!s.flash || u < 0 || u >= 240) return null;
  return { r: grid(6 + 20 * easeOut(u / 240)), alpha: u < 120 ? 0.9 : 0.45 };
}

export interface Spark { born: number; life: number; x: number; vx: number; vy: number; color: number }

/** A deterministic spray for one burst (`seed` = its id): sparks along the mouth, `width` px wide, born once the chest opens. */
export function sparkSpray(s: BurstStyleDef, seed: number, width: number, palette: readonly (readonly [number, number, number])[]): Spark[] {
  let st = (seed * 2654435761) >>> 0 || 1;
  const rnd = () => { st ^= st << 13; st >>>= 0; st ^= st >> 17; st ^= st << 5; st >>>= 0; return st / 4294967296; };
  return Array.from({ length: s.sparks }, (_, i) => {
    const [r, g, b] = palette[i % palette.length]!;
    return { born: openAt(s) + rnd() * s.spawnMs, life: s.life[0] + rnd() * (s.life[1] - s.life[0]), x: Math.round(rnd() * (width - 1)), vx: (rnd() - 0.5) * s.spread, vy: -(s.vy[0] + rnd() * (s.vy[1] - s.vy[0])), color: (r << 16) | (g << 8) | b };
  });
}

/** Where a spark is (px from its start on the mouth line, on the 2-px grid) and its alpha in three steps, or null when gone. */
export function sparkAt(s: BurstStyleDef, sp: Spark, t: number): { x: number; y: number; alpha: number } | null {
  const age = t - sp.born;
  if (age < 0 || age >= sp.life) return null;
  const sec = age / 1000, f = age / sp.life;
  return { x: grid(sp.x + sp.vx * sec), y: grid(sp.vy * sec + (s.gravity * sec * sec) / 2), alpha: f < 0.5 ? 1 : f < 0.8 ? 0.66 : 0.33 };
}
