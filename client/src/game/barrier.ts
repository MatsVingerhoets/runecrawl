import { AnimatedSprite, Container, Sprite } from 'pixi.js';
import { hasArt, tex } from './art';

/**
 * Barriers (barrier-02, art/ROOM-KIT.md §Barriers): one master, a variant per gate kind = another ramp + another emblem.
 * The board composes each barrier from layers baked by scripts/barrier-kit.mjs:
 *   - the gate's sheet (bands, tongues, rising glow — the master's sheet in the gate's colours) and its own dissolve;
 *   - the gate's emblem at rest + two breathing overlays, moved by the bob and faded by the loop in code;
 *   - the emblem's dissolve (flare + wedges).
 * Sheet + emblem at the bob equal the approved master frame for frame (barrier.test.ts checks against the kit).
 */
export type BarrierKind = 'shortcut' | 'vault' | 'crypt' | 'challenge';
export type BarrierDir = 'v' | 'h';
/** The gate kinds with art (shortcut = the approved purple master, vault = amber eye, crypt = grey femurs, challenge = crimson swords). */
export const BARRIER_KINDS: readonly BarrierKind[] = ['shortcut', 'vault', 'crypt', 'challenge'];

/** Baked at 30 fps (every 2nd frame of the master's 60-fps timeline): a 4-s loop and a 0.8-s dissolve. */
export const BARRIER_LOOP = { frames: 120, fps: 30, dissolveFrames: 24, bob: 2, bobs: 2, bobFps: 16 } as const;
/** The full barrier frame (the sheet's crop and the emblem layers are laid out in it, centred on the corridor floor). */
export const BARRIER_FRAME = { v: { w: 44, h: 64 }, h: { w: 48, h: 44 } } as const;
/** The sheet frames are baked cropped to their used area (the kit's SHEET_CROP), placed at this offset in the full frame. */
export const SHEET_CROP = { v: { x: 0, y: 4, w: 44, h: 42 }, h: { x: 14, y: 0, w: 29, h: 44 } } as const;
const pad = (n: number, w: number) => String(n).padStart(w, '0');
export const sheetFrames = (kind: BarrierKind, o: BarrierDir) => Array.from({ length: BARRIER_LOOP.frames }, (_, f) => `barrier_sheet_${kind}_${o}_f${pad(f, 3)}`);
export const sheetDissolve = (kind: BarrierKind, o: BarrierDir) => Array.from({ length: BARRIER_LOOP.dissolveFrames }, (_, f) => `barrier_sheet_${kind}_${o}_x${pad(f, 2)}`);
export const emblemName = (kind: BarrierKind, o: BarrierDir, layer: 'base' | 'mid' | 'light') => `barrier_emblem_${kind}_${o}${layer === 'base' ? '' : '_' + layer}`;
export const emblemDissolve = (kind: BarrierKind, o: BarrierDir) => Array.from({ length: BARRIER_LOOP.dissolveFrames }, (_, f) => `barrier_emblem_${kind}_${o}_x${pad(f, 2)}`);

/** The emblem's lift at loop frame f, whole px: the boss portal's eased cosine sampled at 16 fps (the kit's `bobAt`). */
export function bobAt(f: number): number {
  const { frames, bob, bobs, bobFps } = BARRIER_LOOP;
  const t = f / frames, u = Math.floor(((bobs * t) % 1) * bobFps * 2) / (bobFps * 2);
  return Math.round(bob * (0.5 - 0.5 * Math.cos(2 * Math.PI * u)));
}
/** The emblem's breathing at loop frame f: alphas of the mid and light overlays (fill → mid → light → back, once per loop). */
export function breatheAt(f: number): { mid: number; light: number } {
  const p = (0.5 - 0.5 * Math.cos((2 * Math.PI * f) / BARRIER_LOOP.frames)) * 2;
  return { mid: Math.min(1, p), light: Math.max(0, p - 1) };
}

/** True when every layer of this barrier is in the atlas. */
export const barrierReady = (kind: BarrierKind, o: BarrierDir): boolean =>
  [...sheetFrames(kind, o), ...sheetDissolve(kind, o), ...emblemDissolve(kind, o), emblemName(kind, o, 'base'), emblemName(kind, o, 'mid'), emblemName(kind, o, 'light')].every((n) => hasArt(n));

export interface Barrier {
  view: Container;
  /** Dissolve at the next loop wrap (the dissolve starts from loop frame 0), then hide; `done` after the last frame. */
  dissolve(done?: () => void): void;
  /** Back to the locked loop from frame 0 (the preview's demo). */
  reset(): void;
}

/** A barrier of `kind` across a corridor (`o`: 'v' face-on, 'h' side view); the view is centred on the frame's centre. */
export function makeBarrier(kind: BarrierKind, o: BarrierDir): Barrier {
  const view = new Container();
  const idle = sheetFrames(kind, o).map((n) => tex(n)), goneSheet = sheetDissolve(kind, o).map((n) => tex(n));
  const sheet = new AnimatedSprite(idle);
  const centred = (s: Sprite) => { s.anchor.set(0.5, 0.5); return s; };
  sheet.position.set(SHEET_CROP[o].x - BARRIER_FRAME[o].w / 2, SHEET_CROP[o].y - BARRIER_FRAME[o].h / 2);
  const emblem = new Container();
  const base = centred(new Sprite(tex(emblemName(kind, o, 'base'))));
  const mid = centred(new Sprite(tex(emblemName(kind, o, 'mid'))));
  const light = centred(new Sprite(tex(emblemName(kind, o, 'light'))));
  emblem.addChild(base, mid, light);
  const gone = new AnimatedSprite(emblemDissolve(kind, o).map((n) => tex(n)));
  centred(gone);
  gone.visible = false;
  view.addChild(sheet, emblem, gone);
  const pose = (f: number) => {
    const b = bobAt(f), { mid: m, light: l } = breatheAt(f);
    emblem.position.set(o === 'v' ? 0 : b, o === 'v' ? -b : 0); // up is −y face-on, +x (away from the floor line) from the side
    mid.alpha = m;
    light.alpha = l;
  };
  sheet.animationSpeed = BARRIER_LOOP.fps / 60;
  sheet.onFrameChange = pose;
  pose(0);
  sheet.play();
  return {
    view,
    dissolve(done) {
      sheet.onLoop = () => { // the loop just wrapped to frame 0 — the dissolve's first frame — so nothing pops
        sheet.onLoop = undefined;
        sheet.onFrameChange = (f) => gone.gotoAndStop(f); // the emblem's dissolve follows the sheet's frame for frame
        emblem.visible = false;
        gone.visible = true;
        gone.gotoAndStop(0);
        sheet.textures = goneSheet;
        sheet.loop = false;
        sheet.onComplete = () => { view.visible = false; done?.(); };
        sheet.gotoAndPlay(0);
      };
    },
    reset() {
      sheet.onComplete = undefined;
      sheet.textures = idle;
      sheet.loop = true;
      sheet.onFrameChange = pose;
      emblem.visible = true;
      gone.visible = false;
      view.visible = true;
      pose(0);
      sheet.gotoAndPlay(0);
    },
  };
}
