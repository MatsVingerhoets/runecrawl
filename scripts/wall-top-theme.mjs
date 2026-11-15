// board-ambience-per-theme (owner 2026-11-15: the ToB / CoX walls must lose the Egyptian look): wall_top_01 with its three
// carved panels (lotus cols 2–21, ankh cols 56–71, eye cols 98–118) re-carved per board, in the wall's own carving language —
// groove lines in the wall's dark tones with a sparse inlay — the stone untouched. Each carving is a text map: '.' keeps the
// panel face, h = groove (#4b3524), l = deep groove (#3d2c1e), g = sunk face (#593f2b), R / r = inlay light / dark (per board; the board tints the wall,
// so inlays are stored pre-compensated). Usage: node scripts/wall-top-theme.mjs <tob|cox> <out.png> [preview.png]
import fs from 'node:fs'; import { PNG } from 'pngjs';
const [,, theme, out, preview] = process.argv;
const src = PNG.sync.read(fs.readFileSync('art/gen/wall_top_01.png')), W = 128, H = 24;
const TINT = { tob: [0xd8, 0x94, 0x9f], cox: [0xa4, 0xc2, 0xa0] }[theme];
const pre = (rgb) => rgb.map((v, i) => Math.min(255, Math.round(v * 255 / TINT[i]))); // so that tinted it shows as `rgb`
const INLAY = { tob: { R: pre([196, 44, 56]), r: pre([140, 26, 40]) }, cox: { R: pre([120, 214, 200]), r: pre([70, 150, 140]) } }[theme];
const C = { h: [0x4b, 0x35, 0x24], l: [0x3d, 0x2c, 0x1e], g: [0x59, 0x3f, 0x2b], ...INLAY }, FACE = [0x82, 0x5c, 0x3f];
const CARVE = JSON.parse(fs.readFileSync(`art/maps/wall_top_carvings_${theme}.json`, 'utf8')); // [{ panel: [x0, y0, x1, y1], at: [x, y], map: [...] }]
const set = (x, y, c) => { const i = (y * W + x) * 4; src.data[i] = c[0]; src.data[i + 1] = c[1]; src.data[i + 2] = c[2]; };
for (const { panel: [x0, y0, x1, y1], at: [ax, ay], map } of CARVE) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) set(x, y, FACE); // the old carving goes: a clean panel face
  map.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') { if (!C[ch]) throw new Error('colour ' + ch); set(ax + x, ay + y, C[ch]); } }));
}
// the teal inlay strips along the top edge of the ankh and eye panels (and any teal left) take the board's inlay
for (let i = 0; i < src.data.length; i += 4) { const k = (src.data[i] << 16) | (src.data[i + 1] << 8) | src.data[i + 2]; if (k === 0x56786c) src.data.set(C.R, i); else if (k === 0x405c54) src.data.set(C.r, i); }
fs.writeFileSync(out, PNG.sync.write(src));
if (preview) { // old over new at 8×, both under the board's tint
  const old = PNG.sync.read(fs.readFileSync('art/gen/wall_top_01.png')), S = 8, o = new PNG({ width: W * S, height: (H * 2 + 3) * S });
  [old, src].forEach((p, k) => { for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) { const i = ((y / S | 0) * W + (x / S | 0)) * 4, j = ((y + k * (H + 3) * S) * o.width + x) * 4; for (let c = 0; c < 3; c++) o.data[j + c] = p.data[i + c] * TINT[c] / 255; o.data[j + 3] = 255; } });
  fs.writeFileSync(preview, PNG.sync.write(o));
}
