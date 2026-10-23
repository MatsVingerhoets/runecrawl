import { describe, expect, it } from 'vitest';
import { BURST_STYLE, BURST_STYLES, beamAt, flashAt, LID_FRAME_MS, LID_FRAMES, LID_MS, lidFrame, openAt, riseOffset, shakeX, sparkAt, sparkSpray, stillClosed } from './chestBurst';

describe('chest burst (anim-01-chest-open)', () => {
  it('the icon starts inside the chest and settles just above its inside line, in whole pixels', () => {
    for (const k of BURST_STYLES) {
      const s = BURST_STYLE[k];
      expect(riseOffset(s, 0, 32)).toBe(-32);
      expect(riseOffset(s, openAt(s) - 1, 32)).toBe(-32); // still inside while the lid opens
      expect(riseOffset(s, openAt(s) + s.riseMs * 3, 32)).toBe(s.item ? s.lift : -32);
      const ys = Array.from({ length: 30 }, (_, i) => riseOffset(s, (i * (openAt(s) + s.riseMs)) / 29, 32));
      expect(ys.every(Number.isInteger)).toBe(true);
    }
  });
  it('a pop jumps past its rest and drops back', () => {
    const s = BURST_STYLE.pop, peak = Math.max(...Array.from({ length: 60 }, (_, i) => riseOffset(s, openAt(s) + (i * s.riseMs) / 59, 32)));
    expect(peak).toBeGreaterThan(s.lift);
  });
  it('the rattle steps 1 px on the closed chest, then the lid opens frame by frame; the beam and flash belong to their styles', () => {
    const pop = BURST_STYLE.pop, rise = BURST_STYLE.rise;
    expect(stillClosed(pop, 100)).toBe(true);
    expect(new Set(Array.from({ length: 6 }, (_, i) => shakeX(pop, i * 60)))).toEqual(new Set([-1, 1]));
    expect(shakeX(pop, pop.shakeMs)).toBe(0);
    // the lid: frame 0 through the rattle, 1…7 one LID_FRAME_MS each, then the board's open chest takes over
    expect(lidFrame(pop, 100)).toBe(0);
    expect(Array.from({ length: LID_FRAMES - 1 }, (_, i) => lidFrame(pop, pop.shakeMs + i * LID_FRAME_MS))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(lidFrame(pop, openAt(pop) + 500)).toBe(LID_FRAMES - 1);
    expect(stillClosed(rise, LID_MS - 1)).toBe(true);
    expect(stillClosed(rise, LID_MS)).toBe(false);
    for (const k of BURST_STYLES) expect(BURST_STYLE[k].handoffMs).toBeGreaterThan(openAt(BURST_STYLE[k])); // never before the lid is up
    expect(beamAt(BURST_STYLE.beam, openAt(BURST_STYLE.beam) + 400)!.h % 2).toBe(0);
    expect(beamAt(rise, openAt(rise) + 400)).toBeNull();
    expect(flashAt(pop, openAt(pop) + 50)).not.toBeNull();
    expect(flashAt(BURST_STYLE.beam, openAt(BURST_STYLE.beam) + 50)).toBeNull();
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
  it('golden rays (the owner pick) is RD only: no drawn sparks, beam, flash or rising icon; the card takes over after the rays', () => {
    const r = BURST_STYLE.rays;
    expect([r.item, r.beam, r.flash, r.sparks]).toEqual([false, false, false, 0]);
    expect(r.handoffMs).toBeGreaterThanOrEqual(LID_MS);
    expect(beamAt(r, LID_MS + 50)).toBeNull();
    expect(flashAt(r, LID_MS + 50)).toBeNull();
  });
});
