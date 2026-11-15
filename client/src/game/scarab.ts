/**
 * board-hd-05 ambience D — a scarab scurrying across a cleared room (owner 2026-10-25: "a small scarab scurry from one wall
 * to another quickly to dissapear again after. only in cleared rooms. they dont have to run in a straight line"; then
 * "50% smaller and the head needs to look the way its walking … it should mimic the movement of a real scarab").
 *
 * A run comes out from under one wall, wanders over the floor on a smooth curve through a few random points and goes back
 * under another wall; the board clips it to the floor so the walls hide both ends. It moves like a beetle: short bursts that
 * speed up and slow down, with brief stops in between (legs still); the legs step with the distance walked. The sprite is
 * hand-drawn (scripts/scarab-frames.mjs): a head-up pose (7 × 8) and a head-up-right pose (8 × 8), two leg frames each, on
 * 9 × 9 cells, turned in 90° steps for the eight headings — it faces the nearest one, switching once the path is past it.
 * Pure: the board asks `scarabAt` each frame.
 */
import { CELL, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT } from './roomKit';

/** [head up: legs a, b; head up-right: legs a, b] */
export const SCARAB_FRAMES = ['ambience_scarab_n0', 'ambience_scarab_n1', 'ambience_scarab_d0', 'ambience_scarab_d1'] as const;
/** board-ambience-per-theme (owner 2026-11-15: the other boards get the same detail "in their own theme"): each board's own
 *  critter, same four poses and the same runs — ToA the scarab, ToB a spider, CoX a pale newt. */
const critter = (who: string) => (['n0', 'n1', 'd0', 'd1'] as const).map((p) => `ambience_${who}_${p}`);
export const CRITTER_FRAMES: Record<'toa' | 'tob' | 'cox', readonly string[]> = { toa: SCARAB_FRAMES, tob: critter('spider'), cox: critter('newt') };
export const SCARAB = {
  /** the frame (odd: turns about its centre pixel) */
  size: 9,
  /** a burst: how long, and its top speed in art px per ms (it eases up to that and back down) */
  burstMs: [260, 700],
  peak: [0.04, 0.075],
  /** the stop after a burst (sometimes none: then the next burst follows straight on) */
  stopMs: [90, 450],
  noStop: 0.25,
  /** the legs switch tripods once per this many px walked */
  stride: 1.6,
  loop: [0, 1],
  /** how far past the floor edge a run starts / ends (under the wall: hidden by the floor clip) */
  under: 5,
  /** random points the path wanders through, how far they stray and how far from the walls they stay */
  waypoints: [1, 3],
  stray: 24,
  inset: 16,
  /** a new heading only once the path is this far (degrees) from the current one (eight headings, 45° apart) */
  turnDeg: 30,
  /** the quiet between runs in one room */
  gapMs: [15000, 40000],
} as const;

export type Side = 'top' | 'right' | 'bottom' | 'left';
export interface Point { x: number; y: number }
/** A burst from `t0` (ms after the start) lasting `ms` at top speed `peak`, starting `d0` px along the path; then a stop. */
interface Burst { t0: number; ms: number; peak: number; d0: number }
export interface ScarabRun { start: number; pts: Point[]; cum: number[]; len: number; bursts: Burst[] }
/** 0 up, then clockwise in 45° steps: 1 up-right, 2 right … 7 up-left */
export type Heading = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const F = FLOOR_RECT;
const between = (r: () => number, [a, b]: readonly [number, number]) => a + r() * (b - a);

/** A point on a wall's foot, just under the wall, never in its doorway span. */
export function wallPoint(side: Side, r: () => number): Point {
  const along = (lo: number, hi: number, doorLo: number) => { // a spot in [lo, hi] outside the door span [doorLo, doorLo + DOOR]
    const a = between(r, [lo, hi - DOOR - 8]);
    return a < doorLo - 4 ? a : a + DOOR + 8;
  };
  const m = SCARAB.under, pad = 10;
  if (side === 'top') return { x: along(F.x + pad, F.x + F.w - pad, DOOR_X), y: F.y - m };
  if (side === 'bottom') return { x: along(F.x + pad, F.x + F.w - pad, DOOR_X), y: F.y + F.h + m };
  if (side === 'left') return { x: F.x - m, y: along(F.y + pad, F.y + F.h - pad, DOOR_Y) };
  return { x: F.x + F.w + m, y: along(F.y + pad, F.y + F.h - pad, DOOR_Y) };
}

/** Catmull-Rom through `pts`, sampled every ~1 px. */
function smooth(pts: Point[]): Point[] {
  const out: Point[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!, p1 = pts[i]!, p2 = pts[i + 1]!, p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const n = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.y - p1.y)));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const c = (a: number, b: number, d: number, e: number) => 0.5 * (2 * b + (-a + d) * t + (2 * a - 5 * b + 4 * d - e) * t2 + (-a + 3 * b - 3 * d + e) * t3);
      out.push({ x: c(p0.x, p1.x, p2.x, p3.x), y: c(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
}

/** Distance covered `t` ms into a burst: the speed rises and falls as a half sine, peak·sin(π·t/ms). */
const burstDist = (b: Burst, t: number) => ((b.peak * b.ms) / Math.PI) * (1 - Math.cos((Math.PI * Math.min(t, b.ms)) / b.ms));

/** One run starting at `now`: from under one wall, through 1–3 floor points, to under another wall, in bursts and stops. */
export function planRun(now: number, r: () => number = Math.random): ScarabRun {
  const from = SIDES[Math.floor(r() * 4)]!;
  const others = SIDES.filter((s) => s !== from);
  const to = others[Math.floor(r() * others.length)]!;
  const a = wallPoint(from, r), b = wallPoint(to, r);
  const n = SCARAB.waypoints[0] + Math.floor(r() * (SCARAB.waypoints[1] - SCARAB.waypoints[0] + 1));
  const mid: Point[] = [];
  const ab = Math.hypot(b.x - a.x, b.y - a.y) || 1, ux = (b.x - a.x) / ab, uy = (b.y - a.y) / ab; // along a → b, and across it
  for (let i = 1; i <= n; i++) { // spread along the way from a to b, pushed sideways at random (never back: no hairpins), kept off the walls
    const t = i / (n + 1), side = between(r, [-SCARAB.stray, SCARAB.stray]), on = between(r, [-0.25, 0.25]) * (ab / (n + 1));
    mid.push({
      x: Math.max(F.x + SCARAB.inset, Math.min(F.x + F.w - SCARAB.inset, a.x + (b.x - a.x) * t + ux * on - uy * side)),
      y: Math.max(F.y + SCARAB.inset, Math.min(F.y + F.h - SCARAB.inset, a.y + (b.y - a.y) * t + uy * on + ux * side)),
    });
  }
  const pts = smooth([a, ...mid, b]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  const len = cum[cum.length - 1]!;
  const bursts: Burst[] = [];
  for (let t = 0, d = 0; d < len;) { // bursts and stops until the path is walked
    const burst = { t0: t, ms: between(r, SCARAB.burstMs), peak: between(r, SCARAB.peak), d0: d };
    bursts.push(burst);
    d += burstDist(burst, burst.ms);
    t += burst.ms + (r() < SCARAB.noStop ? 0 : between(r, SCARAB.stopMs));
  }
  return { start: now, pts, cum, len, bursts };
}

/** How far along its path the run is `t` ms after it started, and whether it is walking (not stopped) right then. */
export function distanceAt(run: ScarabRun, t: number): { d: number; walking: boolean } {
  let b = run.bursts[0]!;
  for (const x of run.bursts) if (x.t0 <= t) b = x;
  const into = t - b.t0;
  return { d: Math.min(run.len, b.d0 + burstDist(b, into)), walking: into < b.ms };
}

/** The heading for a direction of travel (radians, screen axes), kept as `prev` until the travel is `turnDeg` away from it. */
export function headingFor(angle: number, prev: Heading | null): Heading {
  const deg = ((angle * 180) / Math.PI + 90 + 360) % 360; // 0 = up, clockwise
  const nearest = (Math.round(deg / 45) % 8) as Heading;
  if (prev === null) return nearest;
  const off = Math.abs(((deg - prev * 45 + 540) % 360) - 180);
  return off > SCARAB.turnDeg ? nearest : prev;
}

/** The sprite for a heading and leg frame: which of SCARAB_FRAMES, turned clockwise by `quarter` × 90°. */
export function scarabSprite(heading: Heading, leg: number): { frame: number; quarter: number } {
  return { frame: (heading % 2) * 2 + leg, quarter: Math.floor(heading / 2) };
}

/** Where the run is at `now` (whole pixels, the sprite's centre), its heading and leg frame; `done` once under the far wall. */
export function scarabAt(run: ScarabRun, now: number, prev: Heading | null): { x: number; y: number; heading: Heading; leg: number; done: boolean } {
  const { d, walking } = distanceAt(run, now - run.start);
  const end = run.pts[run.pts.length - 1]!;
  if (d >= run.len - 0.01) return { x: Math.round(end.x), y: Math.round(end.y), heading: prev ?? 0, leg: 0, done: true };
  let i = 1;
  while (i < run.cum.length - 1 && run.cum[i]! < d) i++;
  const p = run.pts[i - 1]!, q = run.pts[i]!, seg = run.cum[i]! - run.cum[i - 1]! || 1, t = (d - run.cum[i - 1]!) / seg;
  const ahead = run.pts[Math.min(run.pts.length - 1, i + 2)]!; // the way it is going over the next px: steadier than one segment
  const heading = headingFor(Math.atan2(ahead.y - p.y, ahead.x - p.x), prev);
  const leg = walking ? SCARAB.loop[Math.floor(d / SCARAB.stride) % SCARAB.loop.length]! : 0; // legs step with distance, still when stopped
  return { x: Math.round(p.x + (q.x - p.x) * t), y: Math.round(p.y + (q.y - p.y) * t), heading, leg, done: false };
}

/** The floor rect a run is clipped to (cell px). */
export const SCARAB_CLIP = { x: F.x, y: F.y, w: F.w, h: F.h, cell: CELL } as const;
