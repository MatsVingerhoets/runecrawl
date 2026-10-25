import { describe, expect, it } from 'vitest';
import { DOOR, DOOR_X, DOOR_Y, FLOOR_RECT as F } from './roomKit';
import { facingFor, planRun, SCARAB, scarabAt, wallPoint, type Facing } from './scarab';

/** A seeded random, so a run is repeatable. */
const seeded = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const under = (p: { x: number; y: number }) => p.x < F.x || p.x > F.x + F.w || p.y < F.y || p.y > F.y + F.h;

describe('scarab runs (board-hd-05 ambience D)', () => {
  it('starts and ends under a wall, never in a doorway', () => {
    const r = seeded(1);
    for (const side of ['top', 'right', 'bottom', 'left'] as const) for (let i = 0; i < 200; i++) {
      const p = wallPoint(side, r);
      expect(under(p)).toBe(true);
      if (side === 'top' || side === 'bottom') expect(p.x < DOOR_X - 2 || p.x > DOOR_X + DOOR + 2).toBe(true);
      else expect(p.y < DOOR_Y - 2 || p.y > DOOR_Y + DOOR + 2).toBe(true);
    }
  });

  it('runs from one wall to another, wandering over the floor, quickly', () => {
    const r = seeded(2);
    for (let i = 0; i < 100; i++) {
      const run = planRun(0, r), a = run.pts[0]!, b = run.pts[run.pts.length - 1]!;
      expect(under(a) && under(b)).toBe(true);
      const side = (p: { x: number; y: number }) => (p.y < F.y ? 't' : p.y > F.y + F.h ? 'b' : p.x < F.x ? 'l' : 'r');
      expect(side(a)).not.toBe(side(b)); // another wall
      expect(run.pts.every((p) => p.x > F.x - SCARAB.under - 12 && p.x < F.x + F.w + SCARAB.under + 12 && p.y > F.y - SCARAB.under - 12 && p.y < F.y + F.h + SCARAB.under + 12)).toBe(true);
      expect(run.len / SCARAB.speed).toBeLessThan(3500); // gone again within a few seconds
    }
  });

  it('moves in whole pixels, keeps its facing through a wobble, and is done at the far wall', () => {
    const run = planRun(0, seeded(3));
    let facing: Facing | null = null, turns = 0, last = null as null | { x: number; y: number };
    for (let t = 0; ; t += 16) {
      const at = scarabAt(run, t, facing);
      if (at.done) break;
      expect(Number.isInteger(at.x) && Number.isInteger(at.y)).toBe(true);
      if (last) expect(Math.max(Math.abs(at.x - last.x), Math.abs(at.y - last.y))).toBeLessThanOrEqual(3); // no jumps at 60 fps
      if (facing !== null && at.facing !== facing) turns++;
      facing = at.facing;
      last = at;
    }
    expect(turns).toBeLessThanOrEqual(3);
  });

  it('turns only once the path has clearly turned', () => {
    const deg = (d: number) => ((d - 90) * Math.PI) / 180; // 0 = up, clockwise
    expect(facingFor(deg(0), null)).toBe(0);
    expect(facingFor(deg(50), 0)).toBe(0); // a wobble: stays
    expect(facingFor(deg(60), 0)).toBe(1); // a real turn: right
    expect(facingFor(deg(180), 1)).toBe(2);
    expect(facingFor(deg(-80), 2)).toBe(3);
  });
});
