import { describe, expect, it } from 'vitest';
import { BURST, riseOffset, sparkAt, sparkSpray } from './chestBurst';

describe('chest burst (anim-01-chest-open)', () => {
  it('the icon starts inside the chest and settles just above its mouth, in whole pixels', () => {
    expect(riseOffset(0, 48)).toBe(-48);
    expect(riseOffset(BURST.riseMs, 48)).toBe(BURST.lift);
    expect(riseOffset(BURST.riseMs * 3, 48)).toBe(BURST.lift);
    const steps = Array.from({ length: 20 }, (_, i) => riseOffset((i * BURST.riseMs) / 19, 48));
    expect(steps.every((y, i) => Number.isInteger(y) && (i === 0 || y >= steps[i - 1]!))).toBe(true); // only ever up
  });
  it('sparks are the same for the same burst, stay in the palette, rise first and fade in three steps', () => {
    const palette = [[255, 220, 96], [222, 84, 44]] as const;
    const a = sparkSpray(7, 32, palette), b = sparkSpray(7, 32, palette);
    expect(a).toEqual(b);
    expect(a).toHaveLength(BURST.sparks);
    expect(a.every((s) => s.color === 0xffdc60 || s.color === 0xde542c)).toBe(true);
    const sp = a[0]!, early = sparkAt(sp, sp.born + 100)!;
    expect(early.y).toBeLessThan(0);
    expect(early.alpha).toBe(1);
    expect(early.x % 2 === 0 && early.y % 2 === 0).toBe(true); // on the room kit's 2-px art grid
    expect(sparkAt(sp, sp.born - 1)).toBeNull();
    expect(sparkAt(sp, sp.born + sp.life)).toBeNull();
    expect(new Set(Array.from({ length: 50 }, (_, i) => sparkAt(sp, sp.born + (i * sp.life) / 50)?.alpha))).toEqual(new Set([1, 0.66, 0.33]));
  });
});
