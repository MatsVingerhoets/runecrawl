/**
 * The mist mass of one labyrinth (fog-of-war tickets 3 + 4, art/FOG-OF-WAR.md): the density field from `fogField()`
 * thresholded against slowly drifting, domain-warped noise. The noise moves the outline most (the edge drifts, curls
 * and breathes) and the dense body barely (slow billows in the dark tomb tones); the shape never follows the cell
 * grid because the field is already blurred across hidden cells and gaps.
 *
 * Pixel art on purpose: computed on the CPU into a small canvas at 1 / FOG.cloudPixel of the board size and shown
 * nearest-scaled, with an ordered (Bayer) dither on the fringe and between tones, redrawn at FOG.cloudFps like a
 * pixel-art animation (faster while a transition runs). The CPU path renders identically on the WebGL and the canvas
 * renderer (no shader to be missing), and the noise comes from precomputed tileable tables, so a frame is a few
 * table lookups per mist pixel — deep inside the mass even fewer.
 *
 * Retreat / reshape: `to` is the target field, `from` the shape on screen when the change came in; `update(t, mix)`
 * blends them, so the mass pulls back from rooms that became adjacent and closes over rooms that dropped out of
 * reach. Game logic never waits for it.
 */
import { Sprite, Texture } from 'pixi.js';
import { boxBlur, FOG, type FogField } from './fog';
import { domeMean, noiseTables, sample } from './fogNoise';

const LOBE_CUT = 0.473, BACK_CUT = 0.4; // front / back puff thresholds on the dome noise; 0.473 (was 0.5): the dark gaps between front puffs cover 24 % of the body instead of 30 % (owner: "a bit less, like 20 %")
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** px per table texel: warp (≈ 190 px features), edge (≈ 70 px), front lobes (≈ 150 px), back lobes (≈ 220 px) */
const WARP_PX = 190 / 32, EDGE_PX = 56 / 32, LOBE_PX = 120 / 64, BACK_PX = 150 / 64;
/** thickness of the lit top / shadowed underside of a front lobe, px */
const RIM_PX = 8;

export interface Mist {
  /** the sprite showing the mist, in labyrinth-local px (the caller adds the labyrinth origin) */
  view: Sprite;
  /** redraw for fog-clock `t` seconds and transition progress `mix` (0 = `from`, 1 = `to`) */
  update(t: number, mix: number): void;
  destroy(): void;
}

/** One mist for a labyrinth. `origin` = the labyrinth origin on the board, so the pattern is anchored to the board. */
export function createMist(to: FogField, from: FogField, origin: { x: number; y: number }): Mist {
  const pix = FOG.cloudPixel;
  const gw = Math.ceil((to.w * to.texel) / pix), gh = Math.ceil((to.h * to.texel) / pix);
  const [warpA, warpB, edgeT, lobeT, backT] = noiseTables() as [Float32Array, Float32Array, Float32Array, Float32Array, Float32Array];
  const edgeMean = domeMean.get(edgeT) ?? 0.5; // centre the edge noise: as many bites into the mass as bulges out of it

  // both fields resampled to the mist grid once (bilinear), so a frame only mixes them
  const resample = (f: FogField) => {
    const out = new Float32Array(gw * gh);
    for (let j = 0; j < gh; j++) {
      const fy = Math.min(f.h - 1, Math.max(0, ((j + 0.5) * pix) / f.texel - 0.5));
      const y0 = Math.floor(fy), y1 = Math.min(f.h - 1, y0 + 1), ty = fy - y0;
      for (let i = 0; i < gw; i++) {
        const fx = Math.min(f.w - 1, Math.max(0, ((i + 0.5) * pix) / f.texel - 0.5));
        const x0 = Math.floor(fx), x1 = Math.min(f.w - 1, x0 + 1), tx = fx - x0;
        const a = f.data[y0 * f.w + x0]!, b = f.data[y0 * f.w + x1]!, c = f.data[y1 * f.w + x0]!, d = f.data[y1 * f.w + x1]!;
        out[j * gw + i] = a + (b - a) * tx + (c - a + (a - b + d - c) * tx) * ty;
      }
    }
    return out;
  };
  const fTo = resample(to);
  const fFrom = from.w === to.w && from.h === to.h ? resample(from) : fTo;
  // per-pixel timing of a transition, so the mass retreats / advances instead of fading all at once: where it clears,
  // the deepest part of the new clear area goes first and the new edge last (the edge sweeps back into the mass);
  // where it closes in, pixels next to the old mass fill first and the farthest last (the edge rolls forward)
  // "how close is the mass" = the field blurred wide (σ ≈ 80 px), so the timing varies across a whole room
  const near = (f: Float32Array) => {
    const b = Float32Array.from(f);
    const r = Math.round(46 / pix);
    for (let k = 0; k < 3; k++) boxBlur(b, gw, gh, r);
    return b;
  };
  const delay = new Float32Array(gw * gh);
  if (fFrom !== fTo) {
    const nearTo = near(fTo), nearFrom = near(fFrom);
    for (let n = 0; n < delay.length; n++) {
      const a = fFrom[n]!, b = fTo[n]!;
      delay[n] = b < a - 0.01 ? Math.min(1, nearTo[n]! / 0.5) : b > a + 0.01 ? 1 - Math.min(1, nearFrom[n]! / 0.5) : 0;
    }
  }
  const SWEEP = 1.5; // how much of the transition the sweep takes (0 = all pixels at once)

  const canvas = document.createElement('canvas');
  canvas.width = gw;
  canvas.height = gh;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(gw, gh);
  const px32 = new Uint32Array(img.data.buffer);
  const tones = FOG.cloudTones.map((c) => (0xff000000 | ((c & 0xff) << 16) | (c & 0xff00) | ((c >> 16) & 0xff)) >>> 0); // ABGR (little-endian RGBA bytes)
  const alphaLevels = [0, 0x55, 0xaa, 0xff].map((a) => Math.round(a * FOG.cloudOpacity));
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  const view = new Sprite(texture);
  view.position.set(to.x0, to.y0);
  view.scale.set(pix);

  const ox = origin.x + to.x0, oy = origin.y + to.y0;
  const drift = FOG.cloudDrift * 1.3, speed = FOG.cloudSpeed;

  return {
    view,
    update(t, mix) {
      const ex = t * speed, ey = t * speed * 0.35; // the edge drifts at cloudSpeed…
      const bx = ex * 0.33, by = ey * 0.3; // …the body at a third of it
      const curl = speed / 6; // the warp evolves with the drift speed → the edge curls in step with it
      const wa = t * 0.02 * 32 * curl, wb = t * 0.016 * 32 * curl;
      for (let j = 0; j < gh; j++) {
        const wy = oy + (j + 0.5) * pix;
        const brow = (j & 3) * 4;
        for (let i = 0; i < gw; i++) {
          const n = j * gw + i;
          const m = mix >= 1 ? 1 : Math.min(1, Math.max(0, mix * (1 + SWEEP) - SWEEP * delay[n]!));
          const field = fFrom[n]! + (fTo[n]! - fFrom[n]!) * m;
          if (field < 0.01) { px32[n] = 0; continue; }
          const wx = ox + (i + 0.5) * pix;
          const d = BAYER[brow + (i & 3)]!;
          // domain warp (shared by edge and body)
          const qx = wx / WARP_PX, qy = wy / WARP_PX;
          const warpX = sample(warpA, qx, qy + wa) - 0.5, warpY = sample(warpB, qx + 40 + wb, qy + 17) - 0.5;
          let density = field;
          const zone = field >= 0.97 ? 0 : 1 - smooth(0.55, 0.97, field);
          if (field < 0.99) {
            const e = (sample(edgeT, (wx + ex) / EDGE_PX + warpX * 0.9 * 32, (wy + ey) / EDGE_PX + warpY * 0.9 * 32) - edgeMean) * 1.6;
            // bites into the mass freely, bulges out of it only a little and never up to a room (the field is low there)
            density += e * drift * (0.3 + 0.7 * zone) * (e > 0 ? 0.8 * smooth(0.15, 0.55, field) : 2.2);
          }
          const a = density <= 0.5 ? 0 : density >= 0.7 ? 1 : (density - 0.5) / 0.2; // the fringe: three dithered alpha steps
          const level = Math.min(3, Math.floor(a * 3 + d));
          if (level <= 0) { px32[n] = 0; continue; }
          // the body: two layers of rounded lobes drifting at a third of the edge speed. Back lobes: the two darkest
          // tones. Front lobes: a step lighter, the top edge lit, the underside in shadow → rolling, stacked clouds.
          const lu = (wx + bx) / LOBE_PX + warpX * 0.35 * 64, lv = (wy + by) / LOBE_PX + warpY * 0.35 * 64;
          const lobe = sample(lobeT, lu, lv) + (d - 0.5) * 0.02;
          let tone: number;
          if (lobe > LOBE_CUT) { // a front puff: its top lit, its underside in shadow
            tone = 2;
            if (lobe < LOBE_CUT + 0.08) {
              if (sample(lobeT, lu, lv - RIM_PX / LOBE_PX) <= LOBE_CUT) tone = 3;
              else if (sample(lobeT, lu, lv + RIM_PX / LOBE_PX) <= LOBE_CUT) tone = 0;
            }
          } else { // behind it, slower: back puffs with a lit top, the darkest tone only in the gaps between them
            const su = (wx + bx * 0.6) / BACK_PX + warpX * 0.35 * 64, sv = (wy + by * 0.6) / BACK_PX + warpY * 0.35 * 64;
            const back = sample(backT, su, sv);
            tone = back > BACK_CUT ? (back < BACK_CUT + 0.08 && sample(backT, su, sv - RIM_PX / BACK_PX) <= BACK_CUT ? 2 : 1) : 0;
          }
          // the outline of the whole mass: thinner mist, a step lighter, lit where it faces up
          if (density < 0.6) tone = n >= 2 * gw && fTo[n - 2 * gw]! < field - 0.004 ? 3 : 4;
          px32[n] = ((tones[tone]! & 0x00ffffff) | (alphaLevels[level]! << 24)) >>> 0;
        }
      }
      ctx.putImageData(img, 0, 0);
      texture.source.update();
    },
    destroy() {
      texture.destroy(true);
    },
  };
}

function smooth(e0: number, e1: number, x: number) {
  const k = x <= e0 ? 0 : x >= e1 ? 1 : (x - e0) / (e1 - e0);
  return k * k * (3 - 2 * k);
}
