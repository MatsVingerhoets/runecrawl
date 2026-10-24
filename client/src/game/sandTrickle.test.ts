import { describe, expect, it } from 'vitest';
import { grainsOf, stepTrickle, TRICKLE, TRICKLE_GROOVES, TRICKLE_SEAMS, TRICKLE_SHARE, trickleSources, trickleState } from './sandTrickle';

const open = { north: false, east: true, south: true, west: true };
const keys = Array.from({ length: 400 }, (_, i) => `toa:room-${i}`);
/** A seeded random, so a run is repeatable. */
const seeded = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);

describe('sand trickle (board-hd-05 ambience C)', () => {
  it('sand in about one room in TRICKLE_SHARE, from every groove and seam spot, never with sconces or in a north doorway', () => {
    const sandy = keys.filter((k) => trickleSources(k, open, false).length);
    expect(sandy.length / keys.length).toBeGreaterThan(0.75 / TRICKLE_SHARE);
    expect(sandy.length / keys.length).toBeLessThan(1.25 / TRICKLE_SHARE);
    expect(trickleSources(sandy[0]!, open, false)).toHaveLength(TRICKLE_GROOVES.length + TRICKLE_SEAMS.length);
    expect(keys.filter((k) => trickleSources(k, open, true).length)).toEqual([]);
    for (const k of keys) for (const s of trickleSources(k, { ...open, north: true }, false)) expect(s.x < 56 || s.x > 103).toBe(true);
  });

  it('pours with a crumble, falls in steady whole-pixel steps, and lands at the foot of the wall', () => {
    const r = seeded(7), s = trickleState([{ x: 39, y: 2 }], 0, () => 0);
    stepTrickle(s, 0, r);
    expect(s.falling.length).toBe(TRICKLE.crumble); // the crumble comes first
    for (let t = 0; t <= 1500; t += 16) stepTrickle(s, t, r);
    const drawn = grainsOf(s, 1500);
    expect(drawn.every((g) => Number.isInteger(g.y))).toBe(true);
    expect(drawn.every((g) => Math.abs(g.x - 39) <= TRICKLE.spread + 1)).toBe(true); // a loose band round the groove
    expect(s.heap.length).toBeGreaterThan(0);
    expect(s.heap.every((l) => l.y >= TRICKLE.floor && l.y < TRICKLE.floor + TRICKLE.heapRows)).toBe(true); // hugs the wall
    const g = s.falling[0]!;
    expect(Math.floor(g.y0 + 330 * g.speed) - Math.floor(g.y0 + 297 * g.speed)).toBeLessThanOrEqual(1); // never skips a row
  });

  it('keeps its grains evenly spaced even when frames are slow (no clumps)', () => {
    const s = trickleState([{ x: 39, y: 2 }], 0, () => 0);
    stepTrickle(s, 0, () => 0.5);
    stepTrickle(s, 400, () => 0.5); // one slow frame: ten grains due at once
    const rows = grainsOf(s, 400).filter((g) => g.y >= 2).map((g) => g.y);
    expect(new Set(rows).size).toBeGreaterThan(5);
  });

  it('one pour at a time, each from a different spot than the last', () => {
    const spots = trickleSources(keys.find((k) => trickleSources(k, open, false).length)!, open, false);
    const r = seeded(11), s = trickleState(spots, 0, () => 0), used: number[] = [];
    let pouring = 0;
    for (let t = 0; t < 120000; t += 50) {
      const before = s.end;
      stepTrickle(s, t, r);
      if (s.end !== before) { used.push(spots.indexOf(s.src)); expect(t >= pouring).toBe(true); pouring = s.end; } // never while one pours
    }
    expect(used.length).toBeGreaterThan(6);
    used.slice(1).forEach((u, i) => expect(u).not.toBe(used[i]));
    expect(new Set(used).size).toBeGreaterThan(4); // the spots get spread around
  });

  it('stops after its pour, and the heap lingers, then fades out', () => {
    const r = seeded(3), s = trickleState([{ x: 48, y: 12 }], 0, () => 0);
    for (let t = 0; t <= 2600; t += 16) stepTrickle(s, t, r);
    expect(s.falling).toEqual([]); // the longest pour is over and every grain has landed
    const heap = s.heap.length;
    expect(heap).toBeGreaterThan(0);
    expect(heap).toBeLessThanOrEqual(TRICKLE.heapMax);
    stepTrickle(s, 2600 + 5000, r);
    expect(grainsOf(s, 7600).every((g) => g.alpha > 0)).toBe(true); // still there 5 s later
    s.next = Infinity; // no new pour
    stepTrickle(s, 2600 + TRICKLE.heapMs, r);
    expect(s.heap).toEqual([]); // gone once HEAP_MS has passed
  });
});
