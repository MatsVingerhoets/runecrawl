import { describe, expect, it } from 'vitest';
import { buttonArt, CREST, CREST_RISE, dividerArt, MODAL_COLORS, MODAL_MIN, modalArt, panelArt, plaqueArt, stageArt } from './modalFrame';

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

describe('modal parts (item-modal-02)', () => {
  const parts = { plaque: plaqueArt(180, 26), stage: stageArt(80, 70), panel: panelArt(180, 40), divider: dividerArt(156, 7), use: buttonArt('use')(136, 30), cancel: buttonArt('cancel')(136, 30), off: buttonArt('disabled')(136, 30) };

  it('are built at the asked size from the UI neutral palette only', () => {
    for (const [name, g] of Object.entries(parts)) {
      expect(g.length, name).toBeGreaterThan(0);
      expect(g.flat().filter((k) => k !== null).every((k) => k in MODAL_COLORS), name).toBe(true);
    }
    expect(parts.plaque).toHaveLength(26);
    expect(parts.plaque[0]).toHaveLength(180);
  });

  it('hover lights the face one shade, keeps the ring, and pressed wins over hover', () => {
    const rest = buttonArt('use')(136, 30), hover = buttonArt('use', false, true)(136, 30);
    expect(hover[4]![60]).toBe('T1'); // top band
    expect(hover[2]![60]).toBe(rest[2]![60]); // gold ring unchanged
    expect(buttonArt('use', true, true)(136, 30)).toEqual(buttonArt('use', true)(136, 30));
    expect(buttonArt('disabled', false, true)(136, 30)).toEqual(buttonArt('disabled')(136, 30));
  });

  it('the pressed button face differs from the resting one (shade moves to the top)', () => {
    const rest = buttonArt('use')(136, 30), pressed = buttonArt('use', true)(136, 30);
    expect(pressed).not.toEqual(rest);
    expect(pressed[4]![60]).toBe('v');
    expect(rest[4]![60]).toBe('T');
  });

  it('disabled is hatched, so it reads as off without colour', () => {
    const inner = parts.off.slice(6, -6).flatMap((r) => r.slice(6, -6));
    expect(new Set(inner)).toEqual(new Set(['j', 's']));
  });

  it('buttons are drawn in 2 × 2 blocks (the reference pixel), odd sizes included', () => {
    for (const W of [136, 137]) {
      const g = buttonArt('use')(W, 30);
      expect(g[0]).toHaveLength(W);
      expect(g[9]![20]).toBe(g[8]![20]);
      expect(g[8]![21]).toBe(g[8]![20]);
    }
  });
});
