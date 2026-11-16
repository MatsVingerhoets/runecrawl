import { describe, expect, it } from 'vitest';
import { FLOOR_RECT } from './roomKit';
import { hasSpores, SPORES, sporesAt } from './spores';

describe('board-ambience-per-theme: glowing spores (CoX)', () => {
  it('about one room in two has them', () => {
    const n = Array.from({ length: 400 }, (_, i) => `cox:${i},${i * 7}`).filter(hasSpores).length;
    expect(n).toBeGreaterThan(150);
    expect(n).toBeLessThan(250);
  });
  it('stay on the floor, rise over time, and fade in and out', () => {
    const F = FLOOR_RECT; let maxA = 0, minA = 1;
    for (let t = 0; t < 30000; t += 250) for (const s of sporesAt('cox:3,4', t)) {
      expect(s.x).toBeGreaterThanOrEqual(F.x); expect(s.x).toBeLessThan(F.x + F.w);
      expect(s.y).toBeGreaterThanOrEqual(F.y); expect(s.y).toBeLessThan(F.y + F.h);
      expect(s.alpha).toBeGreaterThanOrEqual(0); expect(s.alpha).toBeLessThanOrEqual(SPORES.alpha + SPORES.twinkle);
      maxA = Math.max(maxA, s.alpha); minA = Math.min(minA, s.alpha);
    }
    expect(sporesAt('cox:3,4', 0)).toHaveLength(SPORES.count);
    expect(maxA).toBeGreaterThan(0.5); expect(minA).toBeLessThan(0.1);
    const a = sporesAt('cox:3,4', 1000)[0]!, b = sporesAt('cox:3,4', 2000)[0]!;
    expect(b.y).toBeLessThanOrEqual(a.y); // upwards (unless it just wrapped: this pair does not)
    expect(sporesAt('cox:3,4', 5000)).toEqual(sporesAt('cox:3,4', 5000)); // pure
  });
});
