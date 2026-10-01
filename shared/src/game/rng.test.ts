import { describe, expect, it } from 'vitest';
import { seededRng } from './rng.js';

describe('seededRng', () => {
  it('repeats exactly for the same seed parts and differs for others', () => {
    const take = (r: () => number) => Array.from({ length: 5 }, r);
    expect(take(seededRng(42, 'use-1'))).toEqual(take(seededRng(42, 'use-1')));
    expect(take(seededRng(42, 'use-1'))).not.toEqual(take(seededRng(42, 'use-2')));
    expect(take(seededRng('ab', 'c'))).not.toEqual(take(seededRng('a', 'bc')));
  });

  it('stays in [0, 1) and spreads evenly', () => {
    const r = seededRng(7);
    const xs = Array.from({ length: 10_000 }, r);
    expect(xs.every((x) => x >= 0 && x < 1)).toBe(true);
    const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
  });
});
