import { describe, expect, it } from 'vitest';
import { HANDOFF_MS, LID_FRAME_MS, LID_FRAMES, LID_MS, lidFrame, stillOpening } from './chestBurst';

describe('chest opening (anim-01-chest-open, RD golden rays)', () => {
  it('plays frames 1…7 one LID_FRAME_MS each from the tap, then holds the last', () => {
    expect(lidFrame(-1)).toBe(0);
    expect(Array.from({ length: LID_FRAMES - 1 }, (_, i) => lidFrame(i * LID_FRAME_MS))).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(lidFrame(LID_MS + 500)).toBe(LID_FRAMES - 1);
  });
  it('draws the frames until the last is up, and hands over to the card after that', () => {
    expect(stillOpening(LID_MS - 1)).toBe(true);
    expect(stillOpening(LID_MS)).toBe(false);
    expect(HANDOFF_MS).toBeGreaterThan(LID_MS);
  });
});
