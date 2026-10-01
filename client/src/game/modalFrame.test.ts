import { describe, expect, it } from 'vitest';
import { CREST, CREST_RISE, MODAL_COLORS, MODAL_MIN, modalArt } from './modalFrame';

describe('modalArt (item-modal-01)', () => {
  it('is W × (H + CREST_RISE), deterministic, and only uses the UI neutral palette', () => {
    const a = modalArt(171, 240);
    expect(a).toHaveLength(240 + CREST_RISE);
    expect(a.every((row) => row.length === 171)).toBe(true);
    expect(modalArt(171, 240)).toEqual(a);
    expect(new Set(a.flat().filter((k) => k !== null).map((k) => k in MODAL_COLORS))).toEqual(new Set([true]));
  });

  it('centres the crest on the top edge and keeps the rows above the frame transparent elsewhere', () => {
    const a = modalArt(171, 240);
    const x0 = (171 - CREST[0]!.length) / 2;
    expect(a[0]!.findIndex((k) => k !== null)).toBe(x0 + CREST[0]!.indexOf('o'));
    expect(a[0]!.slice(0, x0).every((k) => k === null)).toBe(true);
  });

  it('never goes below the smallest size the plates, studs and crest fit on', () => {
    const a = modalArt(10, 10);
    expect(a[0]).toHaveLength(MODAL_MIN.w);
    expect(a).toHaveLength(MODAL_MIN.h + CREST_RISE);
  });

  it('a wider modal keeps the same stone on the left (resizing does not reshuffle the frame)', () => {
    const narrow = modalArt(150, 200), wide = modalArt(200, 200);
    expect(wide[CREST_RISE + 100]!.slice(0, 10)).toEqual(narrow[CREST_RISE + 100]!.slice(0, 10));
  });
});
