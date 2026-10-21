import { CELL, DOOR, DOOR_Y, PITCH, WALL, WALL_TOP } from './roomKit';

/**
 * anim-03-hero-run (owner 2026-10-01: "it would be really cool if you can see him run"): a team's character walks from its
 * spot in the old room through the doorway and the corridor to its spot in the new room, instead of jumping there.
 * Owner-tuned numbers: `speed` in world px per second, the walk loop's `fps` while running (the 8-frame walk was drawn
 * for a calm 24 px/s at 8 fps, so the loop speeds up with the run to keep the feet on the floor), `easeMs` of
 * speeding up / slowing down at either end, and `maxMs` so a long path never drags.
 */
export const RUN = { speed: 150, fps: 16, easeMs: 180, maxMs: 1600 } as const;

export interface Point { x: number; y: number }
export interface Rect { x: number; y: number; w: number; h: number }
export type RunDir = 'east' | 'west' | 'north' | 'south';

/** Feet height in a doorway on a side wall: near the opening's bottom, so the body fills the doorway. */
const SIDE_DOOR_FEET = DOOR_Y + DOOR - 6;

/** Which way `to` lies from `from` when they are neighbouring grid cells (one pitch apart on one axis), else null. */
export function runDir(from: Rect, to: Rect): RunDir | null {
  if (from.w !== CELL || from.h !== CELL || to.w !== CELL || to.h !== CELL) return null; // the boss room is never run into
  const dx = to.x - from.x, dy = to.y - from.y;
  if (dy === 0 && Math.abs(dx) === PITCH) return dx > 0 ? 'east' : 'west';
  if (dx === 0 && Math.abs(dy) === PITCH) return dy > 0 ? 'south' : 'north';
  return null;
}

/**
 * The run's polyline (world px, feet positions): the old spot → this room's doorway → the next room's doorway → the new
 * spot. Side doors sit at mid-wall, top / bottom doors at mid-width; the corridor between them is straight.
 */
export function runPath(from: Rect, start: Point, to: Rect, end: Point, dir: RunDir): Point[] {
  const mid = (r: Rect) => r.x + CELL / 2;
  switch (dir) {
    case 'east': return [start, { x: from.x + CELL - WALL, y: from.y + SIDE_DOOR_FEET }, { x: to.x + WALL, y: to.y + SIDE_DOOR_FEET }, end];
    case 'west': return [start, { x: from.x + WALL, y: from.y + SIDE_DOOR_FEET }, { x: to.x + CELL - WALL, y: to.y + SIDE_DOOR_FEET }, end];
    case 'north': return [start, { x: mid(from), y: from.y + WALL_TOP }, { x: mid(to), y: to.y + CELL - WALL }, end];
    case 'south': return [start, { x: mid(from), y: from.y + CELL - WALL }, { x: mid(to), y: to.y + WALL_TOP }, end];
  }
}

export const pathLength = (path: readonly Point[]): number => path.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - path[i]!.x, p.y - path[i]!.y), 0);

/** How long a run takes: its length at `RUN.speed` plus the eased ends, never longer than `RUN.maxMs`. */
export const runMs = (path: readonly Point[]): number => Math.min(RUN.maxMs, (pathLength(path) / RUN.speed) * 1000 + RUN.easeMs);

/** The point at distance fraction `f` (0…1) along the path. */
export function pointAt(path: readonly Point[], f: number): Point {
  const total = pathLength(path);
  let left = Math.max(0, Math.min(1, f)) * total;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]!, b = path[i]!, seg = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= seg || i === path.length - 1) {
      const k = seg === 0 ? 1 : Math.min(1, left / seg);
      return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    left -= seg;
  }
  return path[path.length - 1]!;
}

/**
 * Distance fraction after `t` ms of a `ms`-long run: constant speed in the middle, eased over `RUN.easeMs` at either end
 * (a trapezoid speed profile), so it starts and stops without a jolt but never crawls.
 */
export function runProgress(t: number, ms: number): number {
  if (t <= 0) return 0;
  if (t >= ms) return 1;
  const e = Math.min(RUN.easeMs, ms / 2);
  const v = 1 / (ms - e); // peak speed in fraction per ms (area under the trapezoid = 1)
  if (t < e) return (v * t * t) / (2 * e);
  if (t > ms - e) { const r = ms - t; return 1 - (v * r * r) / (2 * e); }
  return v * (t - e / 2);
}

/** Which way the character faces while running: right for east, left for west; north / south keep the last facing. */
export const runFacing = (dir: RunDir, last: 'left' | 'right'): 'left' | 'right' => (dir === 'east' ? 'right' : dir === 'west' ? 'left' : last);
