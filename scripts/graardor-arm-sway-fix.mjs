// task-pool-04: Graardor's RD idle, arms — owner 2026-11-04: "you just made both his arms still, this is not what i asked. i
// wanted you to remove the gray areas in the frames that were affected" (replaces graardor-arm-gap-fix.mjs and
// graardor-left-arm-fix.mjs, which pasted frame 1's arms and froze them). RD swings both arms in by up to 6 px while frame 1's
// gap between arm and belly is only 2–5 px, and paints the overlap as flat grey/dark fill. So every frame keeps RD's swing but
// not its fill: the arm zones (right arm rows 41–80 from x 46, left forearm + fist rows 52–70 up to x 26) are cleared, frame
// 1's body edge is put back moved with that frame's belly, and frame 1's arm is drawn on top moved by that frame's own arm
// offset — measured, like the eyes (scripts/graardor-eyes-fix.mjs), by matching frame 1's arm in the frame. The arm passes
// in front of the belly instead of melting into it. Input: the eyes-fixed sheet with the elbow cut.
// Usage: node scripts/graardor-arm-sway-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH);
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
const inside = (x, y) => x >= 0 && y >= 0 && x < FW && y < FH;
const op = (f, x, y) => inside(x, y) && s.data[at(s, f, x, y) + 3] > 0;
// frame 1's arms and body edge, row by row: the arm starts past the first transparent run outward from the body
const rightArm = [], rightBody = [], leftArm = [], leftBody = [];
for (let y = 38; y <= 80; y++) {
  let x = 46;
  if (y <= 40) { for (x = 54; x < FW; x++) if (op(0, x, y)) rightArm.push([x, y]); continue; } // arm top under the pauldron
  if (y > 71) { for (x = 46; x < FW; x++) if (op(0, x, y)) rightBody.push([x, y]); continue; } // boots
  while (x < FW && op(0, x, y)) rightBody.push([x++, y]);
  for (; x < FW; x++) if (op(0, x, y)) rightArm.push([x, y]);
}
for (let y = 49; y <= 70; y++) {
  let x = 26;
  if (y <= 51) { for (x = 0; x <= 19; x++) if (op(0, x, y)) leftArm.push([x, y]); continue; } // forearm above the gap
  while (x >= 0 && op(0, x, y)) leftBody.push([x--, y]);
  for (; x >= 0; x--) if (op(0, x, y)) leftArm.push([x, y]);
}
// where RD moved a part of frame 1 to in frame f (least colour error over the part, transparency counts as a miss)
const match = (f, part, R = { dx: [-10, 6], dy: [-4, 6] }) => {
  let best = null;
  for (let dy = R.dy[0]; dy <= R.dy[1]; dy++) for (let dx = R.dx[0]; dx <= R.dx[1]; dx++) {
    let e = 0;
    for (const [x, y] of part) {
      if (!op(f, x + dx, y + dy)) { e += 300; continue; }
      const i = at(s, 0, x, y), j = at(s, f, x + dx, y + dy);
      e += Math.abs(s.data[i] - s.data[j]) + Math.abs(s.data[i + 1] - s.data[j + 1]) + Math.abs(s.data[i + 2] - s.data[j + 2]);
    }
    if (!best || e < best.e) best = { dx, dy, e };
  }
  return best;
};
const belly = [];
for (let y = 44; y <= 66; y++) for (let x = 30; x <= 46; x++) if (op(0, x, y)) belly.push([x, y]);
const put = (f, part, dx, dy) => { for (const [x, y] of part) if (inside(x + dx, y + dy)) o.data.set(s.data.subarray(at(s, 0, x, y), at(s, 0, x, y) + 4), at(o, f, x + dx, y + dy)); };
const clear = (f, x0, x1, y0, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) o.data.fill(0, at(o, f, x, y), at(o, f, x, y) + 4); };
for (let f = 1; f < N; f++) {
  const b = match(f, belly, { dx: [-2, 2], dy: [-2, 3] }), r = match(f, rightArm), l = match(f, leftArm);
  clear(f, 46, FW - 1, 41, 80); put(f, rightBody, b.dx, b.dy); put(f, rightArm, r.dx, r.dy);
  clear(f, 0, 26, 52, 70); put(f, leftBody, b.dx, b.dy); put(f, leftArm, l.dx, l.dy);
  console.log(`frame ${f + 1}: belly ${b.dx},${b.dy}  right arm ${r.dx},${r.dy}  left arm ${l.dx},${l.dy}`);
}
fs.writeFileSync(out, PNG.sync.write(o));
if (ba) { // before (top) / after (bottom), whole frames from row 30, 4×
  const K = 4, Y0 = 30, h = (FH - Y0 - 6) * K, w = FW * K, B = new PNG({ width: (w + 4) * N, height: h * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = at(img, f, Math.floor(x / K), Y0 + Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    B.data.set([...c, 255], ((row * (h + 4) + y) * B.width + f * (w + 4) + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(B));
}
