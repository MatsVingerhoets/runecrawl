// task-pool-04: Graardor's RD idle — owner 2026-11-04: "in some frames of graardor there are big grey 'vlakken' between his
// arms making it look weird". His torso stays put, but from frame 3 RD slides his right arm (viewer's right) inward and
// paints the gap between belly and arm with flat armour grey. Cutting only that gap out left a thin, broken arm, so frames
// 3–8 get frame 1's whole right arm instead (x 52–76, rows 36–59 of the 88 × 96 frame, plus x 44–76, rows 60–74 where the
// moved fist left a green streak over the right boot; transparency included — torso, boots and that torso edge are the same
// in every frame). The left fist keeps its swing; nothing else changes.
// Usage: node scripts/graardor-arm-gap-fix.mjs <sheet.png> <out.png> [before-after.png]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, ba] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src)), o = PNG.sync.read(fs.readFileSync(src));
const FW = 88, FH = 96, C = s.width / FW, N = C * (s.height / FH), ARM = [{ x0: 52, x1: 76, y0: 36, y1: 59 }, { x0: 44, x1: 76, y0: 60, y1: 74 }];
const at = (img, f, x, y) => ((Math.floor(f / C) * FH + y) * img.width + (f % C) * FW + x) * 4;
let set = 0;
for (let f = 2; f < N; f++) for (const r of ARM) for (let y = r.y0; y <= r.y1; y++) for (let x = r.x0; x <= r.x1; x++) {
  const i = at(s, 0, x, y), j = at(o, f, x, y);
  if (s.data.readUInt32BE(i) !== o.data.readUInt32BE(j)) { o.data.set(s.data.subarray(i, i + 4), j); set++; }
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`frame 1's right arm into frames 3–${N}: ${set} px changed`);
if (ba) { // before (top) / after (bottom), whole frames, 3×
  const K = 3, b = new PNG({ width: FW * K * N, height: FH * K * 2 + 4 });
  for (const [img, row] of [[s, 0], [o, 1]]) for (let f = 0; f < N; f++) for (let y = 0; y < FH * K; y++) for (let x = 0; x < FW * K; x++) {
    const i = at(img, f, Math.floor(x / K), Math.floor(y / K));
    const c = img.data[i + 3] ? [img.data[i], img.data[i + 1], img.data[i + 2]] : [255, 0, 255];
    b.data.set([...c, 255], ((row * (FH * K + 4) + y) * b.width + f * FW * K + x) * 4);
  }
  fs.writeFileSync(ba, PNG.sync.write(b));
}
