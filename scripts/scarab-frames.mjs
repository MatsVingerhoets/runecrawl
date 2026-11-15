// board-hd-05 ambience D: the hand-drawn tiny scarab → its board frames. Four text maps (art/gen/candidates/scarab-tiny-*.pix):
// n0 / n1 = head up, d0 / d1 = head up-right, two leg poses each (legs on alternating tripods). Each is centred on a 9 × 9
// transparent cell; the board turns them in 90° steps, so straight + diagonal give all 8 directions (client/src/game/scarab.ts).
// usage: [CRITTER=scarab|spider|newt] node scripts/scarab-frames.mjs [preview-sheet.png] [scale] → art/gen/ambience_<critter>_{n0,n1,d0,d1}.png (+ a sheet)
// board-ambience-per-theme: the ToB spider (black, red mark) and the CoX newt (pale, like a tiny Olm) are drawn the same way.
import fs from 'node:fs';
import { PNG } from 'pngjs';
const WHO = process.env.CRITTER || 'scarab';
const C = { K: '0c0a09', D: '161311', M: '201c19', G: '2c2723', L: '3a3430', H: '4c4540', h: '625952', ...(WHO === 'spider' ? { K: '0d0a10', D: '1c1622', G: '2b2334', L: '41364d', R: 'd2202e' } : WHO === 'newt' ? { W: 'd6e2cc', L: 'a9bfa2' } : {}) };
const N = 9, POSES = ['n0', 'n1', 'd0', 'd1'];
const cells = POSES.map((pose) => {
  const m = fs.readFileSync(`art/gen/candidates/${WHO}-tiny-${pose}.pix`, 'utf8').trimEnd().split('\n');
  const W = m[0].length, H = m.length, ox = (N - W) >> 1, oy = (N - H) >> 1;
  const p = new PNG({ width: N, height: N });
  m.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    if (!C[ch]) throw new Error(`${pose}: unknown colour ${ch}`);
    const o = ((y + oy) * N + x + ox) * 4;
    for (let k = 0; k < 3; k++) p.data[o + k] = parseInt(C[ch].slice(k * 2, k * 2 + 2), 16);
    p.data[o + 3] = 255;
  }));
  fs.writeFileSync(`art/gen/ambience_${WHO}_${pose}.png`, PNG.sync.write(p));
  return p;
});
if (process.argv[2]) { // the poses side by side (the preview page's sheet), scaled
  const S = +(process.argv[3] ?? 1), sheet = new PNG({ width: N * cells.length * S, height: N * S });
  cells.forEach((p, f) => { for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) { const i = ((Math.floor(y / S)) * N + Math.floor(x / S)) * 4, o = (y * sheet.width + f * N * S + x) * 4; for (let k = 0; k < 4; k++) sheet.data[o + k] = p.data[i + k]; } });
  fs.writeFileSync(process.argv[2], PNG.sync.write(sheet));
}
console.log(cells.length, 'poses', N, 'x', N);
