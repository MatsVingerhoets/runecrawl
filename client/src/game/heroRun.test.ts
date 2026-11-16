import { describe, expect, it } from 'vitest';
import { pathLength, pointAt, RUN, runDir, runFacing, runMs, runPath, runProgress } from './heroRun';
import { CELL, GAP, PITCH, WALL, WALL_TOP } from './roomKit';

const room = (cx: number, cy: number) => ({ x: cx * PITCH, y: cy * PITCH, w: CELL, h: CELL });
const feet = (r: { x: number; y: number }) => ({ x: r.x + CELL / 2, y: r.y + 131 });

describe('hero run path (anim-03-hero-run)', () => {
  it('knows the direction between neighbouring cells only', () => {
    expect(runDir(room(1, 1), room(2, 1))).toBe('east');
    expect(runDir(room(1, 1), room(0, 1))).toBe('west');
    expect(runDir(room(1, 1), room(1, 0))).toBe('north');
    expect(runDir(room(1, 1), room(1, 2))).toBe('south');
    expect(runDir(room(1, 1), room(3, 1))).toBeNull(); // not a neighbour: a teleport-style jump
    expect(runDir(room(1, 1), room(2, 2))).toBeNull();
    expect(runDir(room(1, 1), { x: PITCH * 2, y: PITCH, w: 368, h: 368 })).toBeNull(); // the boss room
  });

  it('runs feet → own doorway → the neighbour\'s doorway → feet, horizontally and vertically', () => {
    const a = room(1, 1), b = room(2, 1);
    const east = runPath(a, feet(a), b, feet(b), 'east');
    expect(east[0]).toEqual(feet(a));
    expect(east[1]!.x).toBe(a.x + CELL - WALL);
    expect(east[2]!.x).toBe(b.x + WALL);
    expect(east[2]!.x - east[1]!.x).toBe(GAP + 2 * WALL); // straight through the corridor
    expect(east[1]!.y).toBe(east[2]!.y);
    expect(east[3]).toEqual(feet(b));
    const c = room(1, 0);
    const north = runPath(a, feet(a), c, feet(c), 'north');
    expect(north[1]).toEqual({ x: a.x + CELL / 2, y: a.y + WALL_TOP });
    expect(north[2]).toEqual({ x: c.x + CELL / 2, y: c.y + CELL - WALL });
    expect(runPath(c, feet(c), a, feet(a), 'south')[1]).toEqual({ x: c.x + CELL / 2, y: c.y + CELL - WALL });
  });

  it('walks the path at an eased, capped pace', () => {
    const path = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 50 }];
    expect(pathLength(path)).toBe(150);
    expect(pointAt(path, 0.5)).toEqual({ x: 75, y: 0 });
    expect(pointAt(path, 1)).toEqual({ x: 100, y: 50 });
    expect(runMs(path)).toBeCloseTo((150 / RUN.speed) * 1000 + RUN.easeMs);
    expect(runMs([{ x: 0, y: 0 }, { x: 10_000, y: 0 }])).toBe(RUN.maxMs);
    const ms = 1000;
    expect(runProgress(0, ms)).toBe(0);
    expect(runProgress(ms, ms)).toBe(1);
    expect(runProgress(ms / 2, ms)).toBeCloseTo(0.5);
    for (let t = 10; t <= ms; t += 10) expect(runProgress(t, ms)).toBeGreaterThan(runProgress(t - 10, ms)); // never stops or goes back
  });

  it('faces the way it runs; north and south keep the last facing', () => {
    expect(runFacing('east', 'left')).toBe('right');
    expect(runFacing('west', 'right')).toBe('left');
    expect(runFacing('north', 'left')).toBe('left');
    expect(runFacing('south', 'right')).toBe('right');
  });
});
