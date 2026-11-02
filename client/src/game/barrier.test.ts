import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { BARRIER_FRAME, BARRIER_KINDS, MARK_KINDS, BARRIER_LOOP, barrierKindFor, dissolveFrameAt, loopFrameAt, nextBarrierState, SHEET_CROP, bobAt, breatheAt, emblemDissolve, emblemName, sheetDissolve, sheetFrames } from './barrier';
// @ts-expect-error — the art kit is a plain .mjs script
import * as kit from '../../../scripts/barrier-kit.mjs';

const read = (name: string) => PNG.sync.read(readFileSync(`art/gen/${name}.png`));

/** Lay the emblem layers over a baked sheet frame the way the board does (normal alpha blending, moved by the bob). */
function compose(kind: 'shortcut' | 'vault', o: 'v' | 'h', k: number): PNG {
  const sheet = read(sheetFrames(kind, o)[k]!), c = SHEET_CROP[o], out = new PNG({ width: BARRIER_FRAME[o].w, height: BARRIER_FRAME[o].h });
  for (let y = 0; y < c.h; y++) sheet.data.copy(out.data, ((y + c.y) * out.width + c.x) * 4, y * c.w * 4, (y + 1) * c.w * 4);
  const b = bobAt(k), { mid, light } = breatheAt(k), [dx, dy] = o === 'v' ? [0, -b] : [b, 0];
  const lay = (layer: 'base' | 'mid' | 'light', alpha: number) => {
    if (alpha <= 0) return;
    const e = read(emblemName(kind, o, layer));
    for (let y = 0; y < e.height; y++) for (let x = 0; x < e.width; x++) {
      const i = (y * e.width + x) * 4, ea = (e.data[i + 3]! / 255) * alpha;
      const X = x + dx, Y = y + dy;
      if (!ea || X < 0 || Y < 0 || X >= out.width || Y >= out.height) continue;
      const j = (Y * out.width + X) * 4, sa = out.data[j + 3]! / 255, oa = ea + sa * (1 - ea);
      for (let c = 0; c < 3; c++) out.data[j + c] = Math.round((e.data[i + c]! * ea + out.data[j + c]! * sa * (1 - ea)) / oa);
      out.data[j + 3] = Math.round(oa * 255);
    }
  };
  lay('base', 1);
  lay('mid', mid);
  lay('light', light);
  return out;
}

describe('barrier layers (barrier-02)', () => {
  it('bake the kit timeline at 30 fps', () => {
    expect(BARRIER_LOOP.frames).toBe(kit.BAKED_FRAMES);
    expect(BARRIER_LOOP.fps).toBe(kit.BAKED_FPS);
    expect(BARRIER_LOOP.dissolveFrames).toBe(kit.BAKED_DISSOLVE);
    expect(BARRIER_LOOP.bob).toBe(kit.BOB);
    expect(SHEET_CROP).toEqual(kit.SHEET_CROP);
  });
  it('bob the emblem exactly like the kit, every frame', () => {
    for (let k = 0; k < BARRIER_LOOP.frames; k++) expect(bobAt(k)).toBe(kit.bobAt(k / BARRIER_LOOP.frames));
  });
  it('breathe once per loop: fill at frame 0, full light half-way', () => {
    expect(breatheAt(0)).toEqual({ mid: 0, light: 0 });
    expect(breatheAt(BARRIER_LOOP.frames / 2)).toEqual({ mid: 1, light: 1 });
  });
  it('compose the shortcut into the approved master frames', () => {
    for (const o of ['v', 'h'] as const) for (const k of [0, 7, 30, 61, 90, 119]) {
      const mine = compose('shortcut', o, k).data, ref = kit.frame(o, k * kit.BAKE_STEP).png.data as Buffer;
      let worst = 0;
      for (let i = 0; i < mine.length; i++) worst = Math.max(worst, Math.abs(mine[i]! - ref[i]!));
      expect(worst, `${o} frame ${k}`).toBeLessThanOrEqual(1);
    }
  });
  it('colour each gate sheet as the master sheet mapped onto its ramp', () => {
    for (const [kind, ramp] of [['vault', kit.AMBER], ['crypt', kit.GREY]] as const) {
      const purple = read('barrier_sheet_shortcut_v_f030'), sheet = read(`barrier_sheet_${kind}_v_f030`);
      expect(Buffer.from(kit.recolour(purple, ramp).data).equals(sheet.data), kind).toBe(true);
    }
  });
  it('have every layer of every gate kind in the manifest', () => {
    const names = new Set((JSON.parse(readFileSync('art/manifest.json', 'utf8')) as { entries: { name: string }[] }).entries.map((e) => e.name));
    for (const kind of BARRIER_KINDS) for (const o of ['v', 'h'] as const) {
      for (const n of [...sheetFrames(kind, o), ...sheetDissolve(kind, o), ...emblemDissolve(kind, o), emblemName(kind, o, 'base'), emblemName(kind, o, 'mid'), emblemName(kind, o, 'light')]) expect(names.has(n), n).toBe(true);
    }
    for (const kind of MARK_KINDS) for (const o of ['v', 'h'] as const) { // marks: the emblem only, over the purple sheet
      for (const n of [...emblemDissolve(kind, o), emblemName(kind, o, 'base'), emblemName(kind, o, 'mid'), emblemName(kind, o, 'light')]) expect(names.has(n), n).toBe(true);
      expect(names.has(sheetFrames(kind, o)[0]!), `${kind} has no sheet of its own`).toBe(false);
    }
  });
});

describe('barriers on the board (barrier-04)', () => {
  it('pick the variant from the rune the door takes', () => {
    expect(barrierKindFor('rune:shortcut')).toBeNull(); // the shortcut barriers are gone; purple marks an uncleared room
    expect(barrierKindFor('rune:vault')).toBe('vault');
    expect(barrierKindFor('rune:bone')).toBe('crypt');
    expect(barrierKindFor('key:bronze')).toBeNull();
  });
  it('run every barrier on one clock, so a redraw continues the loop', () => {
    expect(loopFrameAt(0)).toBe(0);
    expect(loopFrameAt(1000)).toBe(30);
    expect(loopFrameAt(4000)).toBe(0); // a 4-s loop
    expect(loopFrameAt(4100)).toBe(loopFrameAt(100));
    expect(dissolveFrameAt(799)).toBe(23);
    expect(dissolveFrameAt(800)).toBe(24); // over
  });
  it('dissolve only a door we saw locked, once, carrying on across redraws', () => {
    expect(nextBarrierState(undefined, false, 0)).toEqual({ state: 'locked' });
    expect(nextBarrierState(undefined, true, 0)).toEqual({ state: 'open' }); // already open when first seen: nothing to dissolve
    const d = nextBarrierState({ state: 'locked' }, true, 5000);
    expect(d).toEqual({ state: 'dissolving', start: 5000 });
    expect(nextBarrierState(d, true, 5400)).toBe(d); // a redraw mid-dissolve keeps its start
    expect(nextBarrierState(d, true, 5800)).toEqual({ state: 'open' });
    expect(nextBarrierState({ state: 'open' }, false, 9000)).toEqual({ state: 'locked' }); // shut again (an admin fix): the barrier is back
  });
});
