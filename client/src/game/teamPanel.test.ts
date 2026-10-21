import { describe, expect, it } from 'vitest';
import { chipCapacity, effectsShown } from './teamPanel';

describe('effect chips (team-panel-03)', () => {
  it('fits as many 60-px chips as the row holds', () => {
    expect(chipCapacity(316)).toBe(4); // 1280-px window
    expect(chipCapacity(528)).toBe(8); // 1920-px window
    expect(chipCapacity(10)).toBe(1);
  });
  it('shows all effects that fit, else fills all but one place and counts the rest', () => {
    expect(effectsShown(['a', 'b'], 4)).toEqual({ shown: ['a', 'b'], more: 0 });
    expect(effectsShown(['a', 'b', 'c', 'd'], 4)).toEqual({ shown: ['a', 'b', 'c', 'd'], more: 0 });
    expect(effectsShown(['a', 'b', 'c', 'd', 'e', 'f'], 4)).toEqual({ shown: ['a', 'b', 'c'], more: 3 });
  });
});
