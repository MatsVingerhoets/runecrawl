import { describe, expect, it } from 'vitest';
import { CORRIDOR_TRICKLE, corridorTrickleSources, grainsOf, stepTrickle, TRICKLE, TRICKLE_GROOVES, TRICKLE_SEAMS, TRICKLE_SHARE, trickleSources, trickleState, trickleStreams } from './sandTrickle';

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

  it('one or two streams a room; they may overlap, never on one spot, and each moves to a new spot every pour', () => {
    expect(new Set(keys.map(trickleStreams))).toEqual(new Set([1, 2]));
    const spots = trickleSources(keys.find((k) => trickleSources(k, open, false).length)!, open, false);
    const r = seeded(11), streams = [trickleState(spots, 0, r), trickleState(spots, 0, r)], used: number[][] = [[], []];
    let overlaps = 0;
    for (let t = 0; t < 300000; t += 50) {
      streams.forEach((s, i) => {
        const before = s.end;
        stepTrickle(s, t, r, streams.filter((o) => o !== s).map((o) => o.src));
        if (s.end !== before) used[i]!.push(spots.indexOf(s.src));
      });
      if (streams.every((s) => t < s.end)) { overlaps++; expect(streams[0]!.src).not.toBe(streams[1]!.src); }
    }
    expect(overlaps).toBeGreaterThan(0); // two pours at once still happen now and then
    for (const u of used) {
      expect(u.length).toBeGreaterThan(10);
      u.slice(1).forEach((x, i) => expect(x).not.toBe(u[i]));
      expect(new Set(u).size).toBeGreaterThan(5); // the spots get spread around
    }
  });

  it('horizontal corridors: about one in TRICKLE_SHARE, down their two grooves, landing at their own wall foot; never vertical ones', () => {
    const sandy = keys.filter((k) => corridorTrickleSources(k, 'h').length);
    expect(sandy.length / keys.length).toBeGreaterThan(0.75 / TRICKLE_SHARE);
    expect(sandy.length / keys.length).toBeLessThan(1.25 / TRICKLE_SHARE);
    expect(keys.filter((k) => corridorTrickleSources(k, 'v').length)).toEqual([]);
    const r = seeded(5), s = trickleState(CORRIDOR_TRICKLE, 0, () => 0);
    for (let t = 0; t <= TRICKLE.pourMs[1] + 1500; t += 16) stepTrickle(s, t, r);
    const floor = CORRIDOR_TRICKLE[0]!.floor!;
    expect(s.heap.length).toBeGreaterThan(0);
    expect(s.heap.every((l) => l.y >= floor && l.y < floor + TRICKLE.heapRows)).toBe(true);
  });

  it('pour lengths spread over the whole [min, max] range', () => {
    const r = seeded(9), s = trickleState([{ x: 39, y: 2 }], 0, () => 0), lengths: number[] = [];
    for (let t = 0; t < 600000; t += 50) { const before = s.end; stepTrickle(s, t, r); if (s.end !== before) lengths.push(s.end - t); }
    expect(lengths.every((l) => l >= TRICKLE.pourMs[0] && l <= TRICKLE.pourMs[1])).toBe(true);
    const span = TRICKLE.pourMs[1] - TRICKLE.pourMs[0];
    expect(Math.min(...lengths)).toBeLessThan(TRICKLE.pourMs[0] + span / 4); // short ones…
    expect(Math.max(...lengths)).toBeGreaterThan(TRICKLE.pourMs[1] - span / 4); // …and long ones
  });

  it('stops after its pour, and the heap lingers, then fades out', () => {
    const r = seeded(3), s = trickleState([{ x: 48, y: 12 }], 0, () => 0);
    const over = TRICKLE.pourMs[1] + 600; // the longest pour, plus the fall
    for (let t = 0; t <= over; t += 16) stepTrickle(s, t, r);
    expect(s.falling).toEqual([]); // the longest pour is over and every grain has landed
    const heap = s.heap.length;
    expect(heap).toBeGreaterThan(0);
    expect(heap).toBeLessThanOrEqual(TRICKLE.heapMax);
    s.next = Infinity; // no new pour
    stepTrickle(s, over + 5000, r);
    expect(grainsOf(s, over + 5000).every((g) => g.alpha > 0)).toBe(true); // still there 5 s later
    stepTrickle(s, over + TRICKLE.heapMs, r);
    expect(s.heap).toEqual([]); // gone once HEAP_MS has passed
  });
});

describe('board-ambience-per-theme: what falls down the wall differs per board', () => {
  it('ToA keeps the sand; ToB drips blood and CoX drips water, as single long drops far apart', async () => {
    const { TRICKLE_LOOK, SAND, BLOOD_DRIP, WATER_DRIP, TRICKLE } = await import('./sandTrickle');
    expect(TRICKLE_LOOK).toEqual({ toa: SAND, tob: BLOOD_DRIP, cox: WATER_DRIP });
    expect(SAND).toMatchObject({ ...TRICKLE, len: 1 });
    for (const drip of [BLOOD_DRIP, WATER_DRIP]) { expect(drip.hang).toBeGreaterThan(0); expect(drip.gravity).toBeGreaterThan(0); expect(drip.everyMs).toBeGreaterThanOrEqual(10 * SAND.everyMs); expect(drip.tones).not.toEqual(SAND.tones); }
  });
  it('a liquid moves unlike sand: the drop hangs and swells, then speeds up and stretches, splashes, and leaves a flat puddle', async () => {
    const { BLOOD_DRIP: L, trickleState, stepTrickle, grainsOf } = await import('./sandTrickle');
    let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const s = trickleState([{ x: 40, y: 2 }, { x: 70, y: 2 }], 0, r, L); s.next = 0;
    const ys: number[] = []; let most = 0, splash = 0, longest = 0;
    for (let t = 0; t <= 12000; t += 16) {
      stepTrickle(s, t, r);
      const g = grainsOf(s, t), air = g.filter((p) => p.y < L.floor - 2);
      most = Math.max(most, air.length); longest = Math.max(longest, ...g.map((p) => p.len));
      splash = Math.max(splash, s.heap.filter((l) => l.life).length);
      if (s.falling.length === 1 && ys.length < 400 && (ys.length || s.falling[0]!.born >= 0)) ys.push(g.at(-1)!.y);
      for (const p of g) expect([...L.tones, ...L.stain!]).toContain(p.tone);
    }
    expect(most).toBeGreaterThan(0);
    expect(most).toBeLessThanOrEqual(2); // drops, not a stream
    expect(longest).toBeGreaterThanOrEqual(3); // stretched in flight
    expect(splash).toBe(2);
    const first = ys.slice(0, Math.floor(L.hang! / 16) - 2);
    expect(new Set(first).size).toBe(1); // it hangs at the source first
    expect(s.heap.filter((l) => !l.life).length).toBeGreaterThan(0);
    expect(s.heap.filter((l) => !l.life).length).toBeLessThanOrEqual(L.heapMax);
    expect(new Set(s.heap.filter((l) => !l.life).map((l) => l.y)).size).toBe(1); // one flat row
    for (const l of s.heap.filter((l) => !l.life)) expect(L.stain).toContain(l.tone); // the stain dries dark
  });
  it('water lands with a ring that spreads and fades; blood leaves none', async () => {
    const { WATER_DRIP, BLOOD_DRIP, trickleState, stepTrickle, grainsOf } = await import('./sandTrickle');
    let seed = 11; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const w = trickleState([{ x: 40, y: 2 }, { x: 70, y: 2 }], 0, r, WATER_DRIP), b = trickleState([{ x: 40, y: 2 }, { x: 70, y: 2 }], 0, r, BLOOD_DRIP); w.next = 0; b.next = 0;
    let widest = 0, rings = 0;
    for (let t = 0; t <= 12000; t += 16) { stepTrickle(w, t, r); stepTrickle(b, t, r); rings = Math.max(rings, w.ripples.length); expect(b.ripples).toHaveLength(0);
      for (const p of w.ripples) widest = Math.max(widest, ...grainsOf(w, t).filter((g) => g.y === p.y).map((g) => Math.abs(g.x - p.x))); }
    expect(rings).toBeGreaterThan(0);
    expect(widest).toBeGreaterThanOrEqual(4);
    for (const p of w.ripples) expect(12000 - p.at).toBeLessThan(WATER_DRIP.rippleMs!);
  });
});
