// board-ambience-per-theme (the last Egyptian piece on the ToB / CoX walls: the orange torch): the wall sconce per board, from
// the approved ambience_sconce_f00…07 — the bracket is RD's, untouched except that the board's tint is baked in (these frames are
// drawn untinted, so the light keeps its own colour). ToB: the same flame, frame by frame, in purple (as Verzik's candles).
// CoX: the flame is replaced by a green crystal standing in the bowl (hand-drawn), pulsing over the 8 frames.
// Usage: node scripts/sconce-theme.mjs [preview.png] → art/gen/ambience_sconce_{tob,cox}_f00…07.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const TINT = { tob: [0xd8, 0x94, 0x9f], cox: [0xa4, 0xc2, 0xa0] }, W = 8, H = 23;
const FLAME = { c2401c: 0, e8762a: 1, f7a838: 2, fae27a: 3 }, PURPLE = [[0x5c, 0x2a, 0x94], [0x8e, 0x48, 0xcc], [0xbc, 0x80, 0xee], [0xf0, 0xd8, 0xff]];
const CRYSTAL = ['...WW...', '..WGW...', '..WGGW..', '..GGGW..', '.WGGGD..', '.WGGDD..', '.GGGDD..', '.GGDDD..', '..GDD...'], CY = 2; // rows 2–10, into the bowl
const GREEN = { W: [0xd8, 0xff, 0xe0], G: [0x6f, 0xe0, 0x8a], D: [0x2f, 0x9a, 0x58] }, PULSE = [0.82, 0.88, 0.95, 1, 1, 0.95, 0.88, 0.82];
const all = [];
for (const theme of ['tob', 'cox']) for (let f = 0; f < 8; f++) {
  const s = PNG.sync.read(fs.readFileSync(`art/gen/ambience_sconce_f0${f}.png`));
  for (let i = 0; i < s.data.length; i += 4) {
    if (s.data[i + 3] < 128) continue;
    const k = [0, 1, 2].map((c) => s.data[i + c].toString(16).padStart(2, '0')).join('');
    if (k in FLAME) { if (theme === 'tob') s.data.set(PURPLE[FLAME[k]], i); else s.data.fill(0, i, i + 4); } // CoX: no flame
    else for (let c = 0; c < 3; c++) s.data[i + c] = Math.round(s.data[i + c] * TINT[theme][c] / 255); // the bracket, in the board's stone tint
  }
  if (theme === 'cox') CRYSTAL.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; const i = ((CY + y) * W + x) * 4; s.data.set([...GREEN[ch].map((v) => Math.round(v * PULSE[f])), 255], i); }));
  fs.writeFileSync(`art/gen/ambience_sconce_${theme}_f0${f}.png`, PNG.sync.write(s)); all.push(s);
}
if (process.argv[2]) { const S = 8, o = new PNG({ width: W * S * 8, height: H * S * 2 }); all.forEach((s, n) => { const bg = n < 8 ? [0x6e, 0x30, 0x28] : [0x55, 0x52, 0x2c]; for (let y = 0; y < H * S; y++) for (let x = 0; x < W * S; x++) { const i = ((y / S | 0) * W + (x / S | 0)) * 4, j = ((y + (n >> 3) * H * S) * o.width + (n % 8) * W * S + x) * 4; o.data.set(s.data[i + 3] ? [s.data[i], s.data[i + 1], s.data[i + 2], 255] : [...bg, 255], j); } }); fs.writeFileSync(process.argv[2], PNG.sync.write(o)); }
