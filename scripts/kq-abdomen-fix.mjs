// task-pool-04: the Kalphite Queen's RD idle (PROMPTS row 129) — owner 2026-11-04: "fix the kq idle yourself". From frame 3
// RD floods her shell with the antennae's pale green (the rust bands vanish) and redraws the antennae as one arc. Frames
// 3–8 get frame 1's upper body — abdomen, thorax and both antennae (the box below, transparency included) — while her legs
// keep RD's motion. Nothing else changes. Usage: node scripts/kq-abdomen-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 112, FH = 96, C = s.width / FW, N = C * (s.height / FH), BODY = { x0: 36, x1: 95, y0: 0, y1: 58 };
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
let set = 0;
for (let f = 2; f < N; f++) for (let y = BODY.y0; y <= BODY.y1; y++) for (let x = BODY.x0; x <= BODY.x1; x++) {
  const i = at(s, 0, x, y), j = at(o, f, x, y);
  if (s.data.readUInt32BE(i) !== o.data.readUInt32BE(j)) { o.data.set(s.data.subarray(i, i + 4), j); set++; }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`frame 1's upper body into frames 3–${N}: ${set} px changed`);
if (ba) { // before (top) / after (bottom), whole frames, 3×
  const K = 3, b = new PNG({ width: FW * K * N, height: FH * K * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < FH * K; y++) for (let x = 0; x < FW * K; x++) {
    const i = at(img, f, Math.floor(x / K), Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    b.data.set([...c, 255], ((row * (FH * K + 4) + y) * b.width + f * FW * K + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(b));
}
