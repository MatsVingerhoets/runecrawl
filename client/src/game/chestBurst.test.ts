import { describe, expect, it } from 'vitest';
import { BURST_STYLE, BURST_STYLES, beamAt, flashAt, riseOffset, shakeX, sparkAt, sparkSpray, stillClosed } from './chestBurst';

describe('chest burst (anim-01-chest-open)', () => {
  it('the icon starts inside the chest and settles just above its inside line, in whole pixels', () => {
    for (const k of BURST_STYLES) {
      const s = BURST_STYLE[k];
      expect(riseOffset(s, 0, 32)).toBe(-32);
      expect(riseOffset(s, s.shakeMs + s.riseMs * 3, 32)).toBe(s.item ? s.lift : -32);
      const ys = Array.from({ length: 30 }, (_, i) => riseOffset(s, (i * (s.shakeMs + s.riseMs)) / 29, 32));
      expect(ys.every(Number.isInteger)).toBe(true);
    }
  });
  it('a pop jumps past its rest and drops back', () => {
    const s = BURST_STYLE.pop, peak = Math.max(...Array.from({ length: 60 }, (_, i) => riseOffset(s, s.shakeMs + (i * s.riseMs) / 59, 32)));
    expect(peak).toBeGreaterThan(s.lift);
  });
  it('the rattle keeps the chest closed and steps on the 2-px grid; the beam and flash belong to their styles', () => {
    expect(stillClosed(BURST_STYLE.pop, 100)).toBe(true);
    expect(stillClosed(BURST_STYLE.rise, 0)).toBe(false);
    expect(new Set(Array.from({ length: 6 }, (_, i) => shakeX(BURST_STYLE.pop, i * 60)))).toEqual(new Set([-2, 2]));
    expect(shakeX(BURST_STYLE.pop, 400)).toBe(0);
    expect(beamAt(BURST_STYLE.beam, 800)!.h % 2).toBe(0);
    expect(beamAt(BURST_STYLE.rise, 800)).toBeNull();
    expect(flashAt(BURST_STYLE.pop, BURST_STYLE.pop.shakeMs + 50)).not.toBeNull();
    expect(flashAt(BURST_STYLE.beam, 500)).toBeNull();
  });
  it('sparks are the same for the same burst, stay in the palette, rise first and fade in three steps', () => {
    const s = BURST_STYLE.rise, palette = [[255, 220, 96], [222, 84, 44]] as const;
    const a = sparkSpray(s, 7, 32, palette), b = sparkSpray(s, 7, 32, palette);
    expect(a).toEqual(b);
    expect(a).toHaveLength(s.sparks);
    expect(a.every((x) => x.color === 0xffdc60 || x.color === 0xde542c)).toBe(true);
    const sp = a[0]!, early = sparkAt(s, sp, sp.born + 100)!;
    expect(early.y).toBeLessThan(0);
    expect(early.alpha).toBe(1);
    expect(early.x % 2 === 0 && early.y % 2 === 0).toBe(true); // on the room kit's 2-px art grid
    expect(sparkAt(s, sp, sp.born - 1)).toBeNull();
    expect(sparkAt(s, sp, sp.born + sp.life)).toBeNull();
    expect(new Set(Array.from({ length: 50 }, (_, i) => sparkAt(s, sp, sp.born + (i * sp.life) / 50)?.alpha))).toEqual(new Set([1, 0.66, 0.33]));
  });
});
