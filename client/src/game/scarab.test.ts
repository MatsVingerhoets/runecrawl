import { describe, expect, it } from 'vitest';
import { DOOR, DOOR_X, DOOR_Y, FLOOR_RECT as F } from './roomKit';
import { distanceAt, headingFor, planRun, SCARAB, scarabAt, scarabSprite, wallPoint, type Heading } from './scarab';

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

  it('runs from one wall to another, wandering over the floor', () => {
    const r = seeded(2);
    for (let i = 0; i < 100; i++) {
      const run = planRun(0, r), a = run.pts[0]!, b = run.pts[run.pts.length - 1]!;
      expect(under(a) && under(b)).toBe(true);
      const side = (p: { x: number; y: number }) => (p.y < F.y ? 't' : p.y > F.y + F.h ? 'b' : p.x < F.x ? 'l' : 'r');
      expect(side(a)).not.toBe(side(b)); // another wall
      const last = run.bursts[run.bursts.length - 1]!;
      expect(last.t0 + last.ms).toBeLessThan(9000); // gone again within a few seconds
    }
  });

  it('moves like a beetle: bursts that speed up and slow down, brief stops, legs still while stopped', () => {
    const run = planRun(0, seeded(4));
    expect(run.bursts.length).toBeGreaterThan(1);
    const b = run.bursts[0]!, d = (t: number) => distanceAt(run, t).d;
    const early = d(b.ms * 0.15) - d(0), middle = d(b.ms * 0.575) - d(b.ms * 0.425), late = d(b.ms) - d(b.ms * 0.85);
    expect(middle).toBeGreaterThan(early); // eases up…
    expect(middle).toBeGreaterThan(late); // …and back down
    const stopped = run.bursts.find((x, i) => i > 0 && x.t0 > run.bursts[i - 1]!.t0 + run.bursts[i - 1]!.ms + 50); // a burst after a real stop
    if (stopped) {
      const prev = run.bursts[run.bursts.indexOf(stopped) - 1]!, mid = prev.t0 + prev.ms + 20;
      expect(distanceAt(run, mid).walking).toBe(false);
      expect(d(mid + 10)).toBe(d(mid)); // still
      expect(scarabAt(run, mid, 0).leg).toBe(0); // legs at rest
    }
  });

  it('moves in whole pixels, its head the way it walks, and is done at the far wall', () => {
    const r = seeded(3);
    for (let n = 0; n < 20; n++) {
      const run = planRun(0, r);
      let heading: Heading | null = null, last = null as null | { x: number; y: number };
      const trail: { x: number; y: number }[] = [];
      for (let t = 0; ; t += 16) {
        const at = scarabAt(run, t, heading);
        if (at.done) break;
        expect(Number.isInteger(at.x) && Number.isInteger(at.y)).toBe(true);
        if (last) {
          expect(Math.max(Math.abs(at.x - last.x), Math.abs(at.y - last.y))).toBeLessThanOrEqual(2); // no jumps at 60 fps
          if (at.x !== last.x || at.y !== last.y) trail.push(at);
          const back = trail[trail.length - 6];
          if (back && Math.hypot(at.x - back.x, at.y - back.y) >= 4) { // the way it walked over the last few px: its head never points sideways or back (a sharp corner turns it at once, so up to 90°)
            const moved = (Math.atan2(at.y - back.y, at.x - back.x) * 180) / Math.PI + 90;
            expect(Math.abs((((moved - at.heading * 45) % 360) + 540) % 360 - 180)).toBeLessThanOrEqual(90);
          }
        }
        heading = at.heading;
        last = at;
      }
    }
  });

  it('eight headings, from the straight and diagonal poses turned in quarter turns, switching past turnDeg', () => {
    const deg = (d: number) => ((d - 90) * Math.PI) / 180; // 0 = up, clockwise
    expect(headingFor(deg(0), null)).toBe(0);
    expect(headingFor(deg(25), 0)).toBe(0); // a wobble: stays
    expect(headingFor(deg(SCARAB.turnDeg + 5), 0)).toBe(1); // past it: up-right
    expect(headingFor(deg(180), 3)).toBe(4);
    expect(headingFor(deg(-45), null)).toBe(7);
    expect([0, 1, 2, 3, 4, 5, 6, 7].map((h) => scarabSprite(h as Heading, 1))).toEqual([
      { frame: 1, quarter: 0 }, { frame: 3, quarter: 0 }, { frame: 1, quarter: 1 }, { frame: 3, quarter: 1 },
      { frame: 1, quarter: 2 }, { frame: 3, quarter: 2 }, { frame: 1, quarter: 3 }, { frame: 3, quarter: 3 },
    ]);
  });
});

describe('board-ambience-per-theme: each board has its own critter', () => {
  it('ToA keeps the scarab; ToB gets a spider and CoX a newt, each with the same four poses', async () => {
    const { CRITTER_FRAMES, SCARAB_FRAMES } = await import('./scarab');
    expect(CRITTER_FRAMES.toa).toBe(SCARAB_FRAMES);
    expect(CRITTER_FRAMES.tob).toEqual(['n0', 'n1', 'd0', 'd1'].map((p) => `ambience_spider_${p}`));
    expect(CRITTER_FRAMES.cox).toEqual(['n0', 'n1', 'd0', 'd1'].map((p) => `ambience_newt_${p}`));
  });
});

