import { describe, expect, it } from 'vitest';
import { CELL, configParts, CONTENT_SLOTS, resolveContent } from './roomKit';
import { ENTRANCE_ROPE, motesAt, MOTES, ROPE_AT, SHAFT, shaftLight } from './entranceShaft';

describe('the entrance: a rope in a sunlight shaft (board-hd-06)', () => {
  it('replaces the stairwell once its art exists, hanging from the cell top at its own spot', () => {
    const parts = configParts(resolveContent({ kind: 'start' }, [ENTRANCE_ROPE, 'content_entrance_01']));
    expect(parts).toEqual([{ name: ENTRANCE_ROPE, ...ROPE_AT, layer: 'content', shaft: true }]);
    expect(configParts(resolveContent({ kind: 'start' }, ['content_entrance_01'])).map((p) => p.name)).toEqual(['content_entrance_01']);
  });

  it('lays the rope inside the cell, its curve where the mobs stand', () => {
    expect(ROPE_AT.y).toBe(0);
    expect(ROPE_AT.x).toBeGreaterThanOrEqual(0);
    expect(ROPE_AT.x + ROPE_AT.w).toBeLessThanOrEqual(CELL);
    expect(ROPE_AT.y + ROPE_AT.h).toBeLessThanOrEqual(CONTENT_SLOTS.enemy.cy + 8); // the curve lies in the enemy lane, above the heroes
    expect(Math.abs(SHAFT.patch.cy - (ROPE_AT.h - 21))).toBeLessThanOrEqual(4); // the patch under the curve
    expect(SHAFT.patch.cx).toBeGreaterThan(ROPE_AT.x);
    expect(SHAFT.patch.cx).toBeLessThan(ROPE_AT.x + ROPE_AT.w);
  });

  it('lights a cone widening from the top edge onto an oval patch, never past the patch or out of the cell', () => {
    const { cone, patch } = shaftLight();
    const P = SHAFT.patch;
    for (const r of [...cone, ...patch]) {
      expect(r.x).toBeGreaterThanOrEqual(P.cx - P.rx);
      expect(r.x + r.w).toBeLessThanOrEqual(P.cx + P.rx + 1);
      expect(r.y).toBeGreaterThanOrEqual(0);
      expect(r.y).toBeLessThanOrEqual(P.cy + P.ry);
      expect(r.alpha).toBeGreaterThan(0);
      expect(r.alpha).toBeLessThanOrEqual(SHAFT.strength);
    }
    const width = (y: number) => cone.filter((r) => r.y === y).reduce((n, r) => n + r.w, 0);
    expect(width(0)).toBeLessThan(width(40));
    expect(cone.every((r) => r.y < P.cy)).toBe(true);
    const lit = (runs: typeof cone) => runs.flatMap((r) => Array.from({ length: r.w }, (_, i) => `${r.x + i},${r.y}`));
    const inCone = new Set(lit(cone)); // the cone ends where the patch begins: no doubly lit band over the rope (owner 2026-10-26)
    expect(lit(patch).some((k) => inCone.has(k))).toBe(false);
    const cover = new Set<string>(); // each layer covers a pixel at most once
    for (const r of patch) for (let x = r.x; x < r.x + r.w; x++) { expect(cover.has(`${x},${r.y}`)).toBe(false); cover.add(`${x},${r.y}`); }
  });

  it('lets a few dust motes drift down through the beam, on whole pixels, fading at both ends', () => {
    const a = motesAt(1000), b = motesAt(9000);
    expect(a).toHaveLength(MOTES.count);
    expect(motesAt(1000)).toEqual(a); // stable
    expect(b).not.toEqual(a); // drifting
    for (const t of [0, 1234, 5678, 20000, 61000]) for (const m of motesAt(t)) {
      expect(Number.isInteger(m.x) && Number.isInteger(m.y)).toBe(true);
      expect(m.y).toBeGreaterThanOrEqual(0);
      expect(m.y).toBeLessThan(SHAFT.patch.cy);
      expect(Math.abs(m.x - SHAFT.patch.cx)).toBeLessThanOrEqual(SHAFT.patch.rx);
      expect(m.alpha).toBeGreaterThanOrEqual(0);
      expect(m.alpha).toBeLessThanOrEqual(MOTES.alpha);
    }
  });
});
