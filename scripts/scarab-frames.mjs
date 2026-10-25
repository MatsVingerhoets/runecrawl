// board-hd-05 ambience D: the hand-drawn scarab (art/gen/candidates/scarab-hand-v2.pix, head up) → its scurry frames. Beetles walk on alternating tripods (front + back leg of one side, middle leg of the other): frame 0 is the drawn
// pose, frame 1 swings tripod A forward and tripod B back, frame 2 the other way; the loop is 0 1 0 2.
// usage: [GEN=1] node scripts/scarab-frames.mjs <out-sheet.png> [scale]  → frames side by side, head up, 21 × 21 cells;
// GEN=1 also writes the board's frames art/gen/ambience_scarab_f00…f02.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
const C = { K: '0c0a09', D: '161311', M: '201c19', G: '2c2723', L: '3a3430', H: '4c4540', h: '625952' };
const base = fs.readFileSync('art/gen/candidates/scarab-hand-v2.pix', 'utf8').trimEnd().split('\n').map((r) => [...r]);
const W = base[0].length, H = base.length;
// each leg as its pixels in three poses: [rest, forward, back] (x, y on the head-up map; right legs mirror the left ones)
const LEGS = {
  front: [[[1, 2], [1, 3], [2, 3]], [[1, 1], [1, 2], [2, 3]], [[1, 3], [1, 4], [2, 3]]],
  mid: [[[1, 8], [0, 9]], [[1, 8], [0, 8]], [[1, 8], [1, 9], [0, 10]]],
  back: [[[1, 11], [0, 12]], [[1, 11], [0, 11]], [[1, 11], [1, 12], [0, 13]]],
};
const mirror = (px) => px.map(([x, y]) => [W - 1 - x, y]);
function frame(poseA, poseB) { // tripod A = left front, right mid, left back; tripod B = the others
  const m = base.map((r) => [...r]);
  const legs = [['front', false, poseA], ['mid', true, poseA], ['back', false, poseA], ['front', true, poseB], ['mid', false, poseB], ['back', true, poseB]];
  for (const [leg, right] of legs) for (const [x, y] of right ? mirror(LEGS[leg][0]) : LEGS[leg][0]) if (m[y][x] === 'K' && x !== 2 && x !== W - 3) m[y][x] = '.'; // lift the rest pose (body edge stays)
  for (const [leg, right, pose] of legs) for (const [x, y] of right ? mirror(LEGS[leg][pose]) : LEGS[leg][pose]) m[y][x] = 'K';
  return m;
}
const frames = [frame(0, 0), frame(1, 2), frame(2, 1)];
// the sheet: the frames side by side, head up, each centred on a 21 × 21 transparent cell (the board turns them in 90° steps)
const N = 21, ox = (N - W) >> 1, oy = (N - H) >> 1, S = +(process.argv[3] ?? 1);
const sheet = new PNG({ width: N * frames.length * S, height: N * S });
frames.forEach((m, f) => m.forEach((row, y) => row.forEach((ch, x) => {
  if (ch === '.') return;
  for (let yy = 0; yy < S; yy++) for (let xx = 0; xx < S; xx++) {
    const o = (((y + oy) * S + yy) * sheet.width + (f * N + x + ox) * S + xx) * 4;
    for (let k = 0; k < 3; k++) sheet.data[o + k] = parseInt(C[ch].slice(k * 2, k * 2 + 2), 16);
    sheet.data[o + 3] = 255;
  }
})));
fs.writeFileSync(process.argv[2], PNG.sync.write(sheet));
console.log(frames.length, 'frames', N, 'x', N);
if (process.env.GEN) frames.forEach((_, f) => { // the board's frames: art/gen/ambience_scarab_f0N.png (cut from the 1× sheet)
  if (S !== 1) throw new Error('GEN needs scale 1');
  const p = new PNG({ width: N, height: N });
  PNG.bitblt(sheet, p, f * N, 0, N, N, 0, 0);
  fs.writeFileSync(`art/gen/ambience_scarab_f0${f}.png`, PNG.sync.write(p));
});
