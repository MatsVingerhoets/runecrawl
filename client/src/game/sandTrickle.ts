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

interface Grain { x: number; y0: number; floor: number; born: number; speed: number; tone: number; alpha: number }
interface Landed { x: number; y: number; tone: number; alpha: number; at: number }
export interface TrickleState { spots: readonly TrickleSource[]; src: TrickleSource; next: number; end: number; lastGrain: number; falling: Grain[]; heap: Landed[] }

const between = (r: () => number, [a, b]: readonly [number, number]) => a + r() * (b - a);

/** One stream of a room: its spots, and its first pour within one gap from `now` (streams never pour in step). */
export function trickleState(spots: readonly TrickleSource[], now: number, r: () => number = Math.random): TrickleState {
  return { spots, src: spots[Math.floor(r() * spots.length)]!, next: now + r() * TRICKLE.gapMs[1], end: 0, lastGrain: 0, falling: [], heap: [] };
}

/** Advance a stream to `now`: start / stop pours (each from a fresh spot, not one in `taken` by the room's other streams),
 *  drop grains, land them, age the heap. */
export function stepTrickle(s: TrickleState, now: number, r: () => number = Math.random, taken: readonly TrickleSource[] = []): void {
  const grain = (dx: number, speed: number, born = now): Grain => ({ x: s.src.x + dx, y0: s.src.y, floor: s.src.floor ?? TRICKLE.floor, born, speed, tone: TRICKLE.tones[Math.floor(r() * TRICKLE.tones.length)]!, alpha: between(r, TRICKLE.alpha) });
  if (now >= s.next && now >= s.end) { // a pour starts with a crumble, at a spot other than the last one or another stream's
    const free = s.spots.filter((p) => p !== s.src && !taken.includes(p));
    if (free.length) s.src = free[Math.floor(r() * free.length)]!;
    s.end = now + between(r, TRICKLE.pourMs);
    s.next = s.end + between(r, TRICKLE.gapMs);
    s.lastGrain = now;
    for (let i = 0; i < TRICKLE.crumble; i++) s.falling.push(grain(Math.round(r() * 2 - 1), TRICKLE.crumbleSpeed));
  }
  if (now < s.end) {
    const left = s.end - now, fade = Math.min(1, left / 300); // it thins out at the end
    for (; now - s.lastGrain >= TRICKLE.everyMs; s.lastGrain += TRICKLE.everyMs) { // each grain at its own time, so a slow frame never drops a clump
      if (r() < fade) s.falling.push(grain(Math.round((r() + r() - 1) * TRICKLE.spread * 2) / 2, TRICKLE.speed, s.lastGrain + TRICKLE.everyMs));
    }
  }
  for (const g of s.falling.filter((g) => g.y0 + (now - g.born) * g.speed >= g.floor)) {
    s.heap.push({ x: g.x + Math.round(r() * 2 - 1), y: g.floor + Math.floor(r() * TRICKLE.heapRows), tone: g.tone, alpha: g.alpha, at: now });
  }
  s.falling = s.falling.filter((g) => g.y0 + (now - g.born) * g.speed < g.floor);
  s.heap = s.heap.filter((l) => now - l.at < TRICKLE.heapMs).slice(-TRICKLE.heapMax);
}

/** The grains to draw at `now` (cell px, whole rows: the fall moves in even 1-px steps). */
export function grainsOf(s: TrickleState, now: number): { x: number; y: number; tone: number; alpha: number }[] {
  const fall = s.falling.map((g) => ({ x: g.x, y: Math.floor(g.y0 + (now - g.born) * g.speed), tone: g.tone, alpha: g.alpha }));
  const heap = s.heap.map((l) => ({ x: l.x, y: l.y, tone: l.tone, alpha: l.alpha * Math.min(1, (TRICKLE.heapMs - (now - l.at)) / TRICKLE.heapFadeMs) }));
  return [...heap, ...fall];
}
