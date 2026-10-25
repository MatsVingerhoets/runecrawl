/**
 * board-hd-05 ambience D — a scarab scurrying across a cleared room (owner 2026-10-25: "a small scarab scurry from one wall
 * to another quickly to dissapear again after. only in cleared rooms. they dont have to run in a straight line").
 *
 * A run comes out from under one wall, wanders over the floor on a smooth curve through a few random points and goes back
 * under another wall; the board clips it to the floor so the walls hide both ends. The sprite is the hand-drawn scarab
 * (scripts/scarab-frames.mjs: three 21 × 21 head-up frames, legs on alternating tripods), turned in 90° steps only — it
 * faces the nearest of the four directions and switches only once the path has clearly turned (no flicker on a wobble).
 * Pure: the board asks `scarabAt` each frame.
 */
import { CELL, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT } from './roomKit';

export const SCARAB_FRAMES = ['ambience_scarab_f00', 'ambience_scarab_f01', 'ambience_scarab_f02'] as const;
export const SCARAB = {
  /** the frame cell (head up, centred) */
  size: 21,
  /** fast: art px per ms (≈ 90 px/s), whole-pixel positions */
  speed: 0.09,
  legFps: 20,
  loop: [0, 1, 0, 2],
  /** how far past the floor edge a run starts / ends (under the wall: hidden by the floor clip) */
  under: 9,
  /** random points the path wanders through, and how far from the walls they stay */
  waypoints: [1, 3],
  inset: 22,
  /** a new facing only once the path is this far (degrees) from the current one */
  turnDeg: 55,
  /** the quiet between runs in one room */
  gapMs: [15000, 40000],
} as const;

export type Side = 'top' | 'right' | 'bottom' | 'left';
export interface Point { x: number; y: number }
export interface ScarabRun { start: number; pts: Point[]; cum: number[]; len: number }
/** 0 up, 1 right, 2 down, 3 left — the sprite turned clockwise that many quarter turns */
export type Facing = 0 | 1 | 2 | 3;

const SIDES: readonly Side[] = ['top', 'right', 'bottom', 'left'];
const F = FLOOR_RECT;
const between = (r: () => number, a: number, b: number) => a + r() * (b - a);

/** A point on a wall's foot, just under the wall, never in its doorway span. */
export function wallPoint(side: Side, r: () => number): Point {
  const along = (lo: number, hi: number, doorLo: number) => { // a spot in [lo, hi] outside the door span [doorLo, doorLo + DOOR]
    const a = between(r, lo, hi - DOOR - 8);
    return a < doorLo - 4 ? a : a + DOOR + 8;
  };
  const m = SCARAB.under, pad = 12;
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

/** One run starting at `now`: from under one wall, through 1–3 floor points, to under another wall. */
export function planRun(now: number, r: () => number = Math.random): ScarabRun {
  const from = SIDES[Math.floor(r() * 4)]!;
  const others = SIDES.filter((s) => s !== from);
  const to = others[Math.floor(r() * others.length)]!;
  const a = wallPoint(from, r), b = wallPoint(to, r);
  const n = SCARAB.waypoints[0] + Math.floor(r() * (SCARAB.waypoints[1] - SCARAB.waypoints[0] + 1));
  const mid: Point[] = [];
  for (let i = 1; i <= n; i++) { // spread along the way from a to b, pushed sideways at random, kept off the walls
    const t = i / (n + 1), j = 26;
    mid.push({
      x: Math.max(F.x + SCARAB.inset, Math.min(F.x + F.w - SCARAB.inset, a.x + (b.x - a.x) * t + between(r, -j, j))),
      y: Math.max(F.y + SCARAB.inset, Math.min(F.y + F.h - SCARAB.inset, a.y + (b.y - a.y) * t + between(r, -j, j))),
    });
  }
  const pts = smooth([a, ...mid, b]);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
  return { start: now, pts, cum, len: cum[cum.length - 1]! };
}

/** The facing for a heading (radians, screen axes), kept as `prev` until the heading is `turnDeg` away from it. */
export function facingFor(angle: number, prev: Facing | null): Facing {
  const deg = ((angle * 180) / Math.PI + 90 + 360) % 360; // 0 = up, clockwise
  const nearest = (Math.round(deg / 90) % 4) as Facing;
  if (prev === null) return nearest;
  const off = Math.abs(((deg - prev * 90 + 540) % 360) - 180);
  return off > SCARAB.turnDeg ? nearest : prev;
}

/** Where the run is at `now` (whole pixels, the sprite's centre), its facing and leg frame; `done` once it is under the far wall. */
export function scarabAt(run: ScarabRun, now: number, prev: Facing | null): { x: number; y: number; facing: Facing; frame: number; done: boolean } {
  const d = (now - run.start) * SCARAB.speed;
  if (d >= run.len) return { x: Math.round(run.pts[run.pts.length - 1]!.x), y: Math.round(run.pts[run.pts.length - 1]!.y), facing: prev ?? 0, frame: 0, done: true };
  let i = 1;
  while (i < run.cum.length - 1 && run.cum[i]! < d) i++;
  const p = run.pts[i - 1]!, q = run.pts[i]!, seg = run.cum[i]! - run.cum[i - 1]! || 1, t = (d - run.cum[i - 1]!) / seg;
  const ahead = run.pts[Math.min(run.pts.length - 1, i + 3)]!; // heading over the next few px: steadier than one segment
  const facing = facingFor(Math.atan2(ahead.y - p.y, ahead.x - p.x), prev);
  const frame = SCARAB.loop[Math.floor((now - run.start) / (1000 / SCARAB.legFps)) % SCARAB.loop.length]!;
  return { x: Math.round(p.x + (q.x - p.x) * t), y: Math.round(p.y + (q.y - p.y) * t), facing, frame, done: false };
}

/** The floor rect a run is clipped to (cell px). */
export const SCARAB_CLIP = { x: F.x, y: F.y, w: F.w, h: F.h, cell: CELL } as const;
