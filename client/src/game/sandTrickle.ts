/**
 * board-hd-05 ambience C — sand trickling down a room's top wall (owner 2026-10-24: "periodically small streams of sand, not
 * these big things"; prototype /art/trickle-live.html v1–v5, then the critique's fixes: judge it on the real board, steady
 * steps, a crumble at the source, a heap that lingers).
 *
 * A sandy room has one or two streams on their own timers, so two pours sometimes overlap (owner 2026-10-24: more spots,
 * not more streams — then "i would like for multiple poors to still be possible"). Every few seconds a stream picks one of
 * the room's spots — a mortar groove from the top of the wall or a point on a brick's centre seam, never its last one nor
 * the other stream's — and pours for 2–8 s: first a few grains crumble loose, then a loose
 * band of grains falls at one steady speed (sand reaches its speed at once, and even pixel steps read better than an accelerating shimmer, SLYNYRD
 * Pixelblog 33) down the wall's groove and lands on the floor's first rows, right at the wall's foot. Landed grains stay
 * as a faint heap for HEAP_MS, then fade. Pure: the board draws `grainsOf` each frame.
 */
import { CORRIDOR_H, hash, type Doors } from './roomKit';

/** Art px in the 160 cell; `wall_top_01` sits at x 16 with its vertical mortar grooves at cell x 39 / 70 / 89 / 111 / 137
 *  (the edges of the lotus, ankh and eye panels; sand runs down them from the top of the band) and the horizontal centre
 *  seam at y 12 of the plain bricks (x 40–69 and 90–110). */
export interface TrickleSource { x: number; y: number; /** the row it lands on, when not the room's TRICKLE.floor */ floor?: number }
export const TRICKLE_GROOVES: readonly TrickleSource[] = [39, 70, 89, 111, 137].map((x) => ({ x, y: 2 }));
export const TRICKLE_SEAMS: readonly TrickleSource[] = [44, 52, 62, 94, 104].map((x) => ({ x, y: 12 }));
/** A north doorway covers x 56–103 of the band. */
const DOOR_SPAN = [56, 103] as const;
/** One room in TRICKLE_SHARE gets sand (never one with sconces: one ambience per room). */
export const TRICKLE_SHARE = 4;

/** The spots a sandy room pours from (every groove and seam point a north doorway leaves free); none in most rooms. */
export function trickleSources(key: string, doors: Doors, hasSconces: boolean): TrickleSource[] {
  if (hasSconces || hash(key + ':trickle') % TRICKLE_SHARE !== 0) return [];
  return [...TRICKLE_GROOVES, ...TRICKLE_SEAMS].filter((s) => !doors.north || s.x < DOOR_SPAN[0] || s.x > DOOR_SPAN[1]);
}

/** Horizontal corridors too (owner 2026-10-24: "make it so this works in the hallways"): `corridor_horizontal_01`'s wall face
 *  (corridor rows 0–16, floor from row 20) has a full-height mortar groove where it meets each end block (corridor x 15 / 32).
 *  Relative to the west room's origin, like the corridor's parts. Vertical corridors have only side walls — nothing to fall down. */
export const CORRIDOR_TRICKLE: readonly TrickleSource[] = [15, 32].map((x) => ({ x: CORRIDOR_H.x + x, y: CORRIDOR_H.y + 2, floor: CORRIDOR_H.y + 20 }));

/** A corridor's spots: one horizontal corridor in TRICKLE_SHARE (by its key), none in vertical ones. */
export function corridorTrickleSources(key: string, dir: 'h' | 'v'): TrickleSource[] {
  return dir === 'h' && hash(key + ':trickle') % TRICKLE_SHARE === 0 ? [...CORRIDOR_TRICKLE] : [];
}

/** How many streams a sandy room has: one or two, picked by the room's key. */
export function trickleStreams(key: string): number {
  return 1 + ((hash(key + ':trickle') >>> 12) % 2);
}

export const TRICKLE = {
  /** the floor row the grains land on (the band ends at y 23), and how many rows the heap spreads over */
  floor: 24,
  heapRows: 2,
  /** steady fall, art px per ms (≈ 1 px every 33 ms) */
  speed: 0.03,
  /** while pouring: one grain every `everyMs` (closer than one row apart, so the stream reads as a line even zoomed out —
   *  owner 2026-10-24: "a bit too invisible … zoomed out its hardly visible"); it starts up to `spread` px either side of the source */
  everyMs: 25,
  spread: 1,
  /** the crumble that starts a pour: this many grains at once, up to 1 px either side, slower */
  crumble: 3,
  crumbleSpeed: 0.018,
  /** how long a pour lasts, [min, max], picked evenly per pour (owner 2026-10-24: "make the poors last longer" (was 1–2 s),
   *  then "somewhat random between a min and a max" — 3–5 s read as one length, so the range is wide) */
  pourMs: [2000, 8000],
  /** the quiet between pours */
  gapMs: [7000, 12000],
  /** a landed grain stays this long, fading over the last `heapFadeMs`; at most `heapMax` per source */
  heapMs: 10000,
  heapFadeMs: 3000,
  heapMax: 20,
  /** the wall's own colours, lighter than its gaps (owner 2026-10-24: "a bit more like the gaps … so it looks like the trickle
   *  was a part of it … just a bit lighter so it stays visible", then "too invisible now. make it lighter"): the wall stone and
   *  its highlight (#8c6444, #966b49, from wall_top_01) + the two darkest sand tones (#af825a, #c19971). The gaps are
   *  #2c2016 / #3d2c1e; the mortar ramp between them and the stone (#5b432e…#77553a) vanished into the grooves. */
  tones: [0x8c6444, 0x966b49, 0xaf825a, 0xc19971],
  alpha: [0.75, 1],
} as const;

/** board-ambience-per-theme (owner 2026-11-15: the other boards get the same detail "but in their own theme"): what falls down
 *  the top wall differs per board. Sand pours as a loose band of grains; a drip is single drops, `len` px long, far apart,
 *  that leave a small stain / puddle. Colours are final (the board does not tint them with the theme). */
export interface TrickleLook { floor: number; heapRows: number; speed: number; everyMs: number; spread: number; crumble: number; crumbleSpeed: number; pourMs: readonly number[]; gapMs: readonly number[]; heapMs: number; heapFadeMs: number; heapMax: number; tones: readonly number[]; alpha: readonly number[]; /** px a falling grain / drop is long */ len: number; /** a liquid: each drop first hangs at the source for `hang` ms, swelling, then falls under `gravity` (px / ms²), stretching as it speeds up, and splashes */ hang?: number; gravity?: number; /** what the landed drops leave, when not the falling tones (blood dries dark) */ stain?: readonly number[]; /** a ring spreads from each landing for this many ms (water) */ rippleMs?: number }
export const SAND: TrickleLook = { ...TRICKLE, len: 1 };
/** Theatre of Blood: blood beads out of a seam and falls drop by drop; the stain lingers. */
export const BLOOD_DRIP: TrickleLook = { ...TRICKLE, len: 2, hang: 800, gravity: 0.00016, speed: 0, everyMs: 1500, spread: 0, crumble: 0, crumbleSpeed: 0, pourMs: [4000, 10000], gapMs: [6000, 12000], heapRows: 1, heapMs: 40000, heapFadeMs: 10000, heapMax: 12, tones: [0xc81e2c, 0xe02c38, 0xf04a4e], stain: [0x5e0d16, 0x6e1019, 0x4c0a12], alpha: [0.95, 1] }; // owner 2026-11-16: "blood stains … are good" — the stain stays long and dries dark // brighter than real blood: the ToB stone is itself red-brown, darker reds vanished into it; thick, so it hangs long and falls a little slower than water
/** Chambers of Xeric: cave water, a pale drop now and then and a short-lived wet spot. */
export const WATER_DRIP: TrickleLook = { ...TRICKLE, len: 2, hang: 500, gravity: 0.00024, speed: 0, everyMs: 1200, spread: 0, crumble: 0, crumbleSpeed: 0, pourMs: [4000, 10000], gapMs: [5000, 11000], heapRows: 1, heapMs: 5000, heapFadeMs: 3000, heapMax: 7, tones: [0x8fc4d8, 0xb4dcea, 0xd8f0f6], rippleMs: 700, alpha: [0.7, 0.95] }; // owner 2026-11-16: "water ripple [is] good"
export const TRICKLE_LOOK: Record<'toa' | 'tob' | 'cox', TrickleLook> = { toa: SAND, tob: BLOOD_DRIP, cox: WATER_DRIP };

interface Grain { x: number; y0: number; floor: number; born: number; speed: number; tone: number; alpha: number }
interface Landed { x: number; y: number; tone: number; alpha: number; at: number; /** a splash droplet: gone after this many ms */ life?: number }
/** Where a grain is at `now`: sand at one steady speed from the start; a liquid drop hangs, then accelerates. */
const yOf = (g: Grain, now: number, L: TrickleLook): number => { const age = now - g.born; if (!L.hang) return g.y0 + age * g.speed; const t = age - L.hang; return t <= 0 ? g.y0 : g.y0 + 0.5 * (L.gravity ?? 0) * t * t; };
export interface TrickleState { spots: readonly TrickleSource[]; src: TrickleSource; next: number; end: number; lastGrain: number; falling: Grain[]; heap: Landed[]; look: TrickleLook; ripples: { x: number; y: number; at: number }[] }

const between = (r: () => number, [a, b]: readonly number[]) => a! + r() * (b! - a!);

/** One stream of a room: its spots, and its first pour within one gap from `now` (streams never pour in step). */
export function trickleState(spots: readonly TrickleSource[], now: number, r: () => number = Math.random, look: TrickleLook = SAND): TrickleState {
  return { spots, src: spots[Math.floor(r() * spots.length)]!, next: now + r() * look.gapMs[1]!, end: 0, lastGrain: 0, falling: [], heap: [], look, ripples: [] };
}

/** Advance a stream to `now`: start / stop pours (each from a fresh spot, not one in `taken` by the room's other streams),
 *  drop grains, land them, age the heap. */
export function stepTrickle(s: TrickleState, now: number, r: () => number = Math.random, taken: readonly TrickleSource[] = []): void {
  const L = s.look;
  const grain = (dx: number, speed: number, born = now): Grain => ({ x: s.src.x + dx, y0: s.src.y, floor: s.src.floor ?? L.floor, born, speed, tone: L.tones[Math.floor(r() * L.tones.length)]!, alpha: between(r, L.alpha) });
  if (now >= s.next && now >= s.end) { // a pour starts with a crumble, at a spot other than the last one or another stream's
    const free = s.spots.filter((p) => p !== s.src && !taken.includes(p));
    if (free.length) s.src = free[Math.floor(r() * free.length)]!;
    s.end = now + between(r, L.pourMs);
    s.next = s.end + between(r, L.gapMs);
    s.lastGrain = now;
    for (let i = 0; i < L.crumble; i++) s.falling.push(grain(Math.round(r() * 2 - 1), L.crumbleSpeed));
  }
  if (now < s.end) {
    const left = s.end - now, fade = Math.min(1, left / 300); // it thins out at the end
    for (; now - s.lastGrain >= L.everyMs; s.lastGrain += L.everyMs) { // each grain at its own time, so a slow frame never drops a clump
      if (r() < fade) s.falling.push(grain(Math.round((r() + r() - 1) * L.spread * 2) / 2, L.speed, s.lastGrain + L.everyMs));
    }
  }
  for (const g of s.falling.filter((g) => yOf(g, now, L) >= g.floor)) {
    s.heap.push({ x: g.x + Math.round(r() * (L.hang ? 4 : 2) - (L.hang ? 2 : 1)), y: g.floor + Math.floor(r() * L.heapRows), tone: L.stain ? L.stain[Math.floor(r() * L.stain.length)]! : g.tone, alpha: g.alpha, at: now }); // a liquid spreads into a flat puddle
    if (L.rippleMs) s.ripples.push({ x: g.x, y: g.floor, at: now });
    if (L.hang) for (const dx of [-2, 2]) s.heap.push({ x: g.x + dx, y: g.floor - 1 - Math.floor(r() * 2), tone: g.tone, alpha: g.alpha, at: now, life: 160 }); // the splash: two droplets jump up either side
  }
  s.falling = s.falling.filter((g) => yOf(g, now, L) < g.floor);
  s.heap = s.heap.filter((l) => now - l.at < (l.life ?? L.heapMs));
  s.ripples = s.ripples.filter((p) => now - p.at < (L.rippleMs ?? 0));
  const stay = s.heap.filter((l) => !l.life);
  if (stay.length > L.heapMax) { const drop = new Set(stay.slice(0, stay.length - L.heapMax)); s.heap = s.heap.filter((l) => !drop.has(l)); }
}

/** The grains to draw at `now` (cell px, whole rows: the fall moves in even 1-px steps). */
export function grainsOf(s: TrickleState, now: number): { x: number; y: number; tone: number; alpha: number; len: number }[] {
  const L = s.look;
  const fall = s.falling.map((g) => {
    if (!L.hang) return { x: g.x, y: Math.floor(yOf(g, now, L)), tone: g.tone, alpha: g.alpha, len: L.len };
    const t = now - g.born - L.hang; // a bead swells from 1 to 2 px while it hangs, then stretches up to 4 px as it speeds up
    const len = t <= 0 ? 1 + Math.floor(((now - g.born) / L.hang) * 2) : Math.min(4, L.len + Math.floor((L.gravity ?? 0) * t * 25));
    return { x: g.x, y: Math.floor(yOf(g, now, L)), tone: g.tone, alpha: g.alpha, len };
  });
  const heap = s.heap.map((l) => ({ x: l.x, y: l.y, tone: l.tone, alpha: l.life ? l.alpha : l.alpha * Math.min(1, (L.heapMs - (now - l.at)) / L.heapFadeMs), len: 1 }));
  const rings = s.ripples.flatMap((p) => { // a flat ring, 1 → 4 px either side, fading as it spreads
    const k = (now - p.at) / (L.rippleMs ?? 1), rad = 1 + Math.floor(k * 4), alpha = (1 - k) * 0.8, tone = L.tones.at(-1)!;
    const out = [{ x: p.x - rad, y: p.y, tone, alpha, len: 1 }, { x: p.x + rad, y: p.y, tone, alpha, len: 1 }];
    for (let dx = 1 - rad; dx <= rad - 1; dx++) out.push({ x: p.x + dx, y: p.y - 1, tone, alpha: alpha * 0.7, len: 1 }, { x: p.x + dx, y: p.y + 1, tone, alpha: alpha * 0.7, len: 1 });
    return out;
  });
  return [...heap, ...rings, ...fall];
}
