// task-pool-04: cleans a room boss's RD idle sheet (2 columns × N/2 rows). RD redraws details every frame (shimmer): a pixel
// that differs from its two neighbouring frames while those agree takes their value (looped, until nothing changes) —
// real motion lasts more than one frame and stays. Only RD's own pixels are used; no scaling.
// Usage: node scripts/room-boss-idle-clean.mjs <sheet.png> <frameW> <frameH> <frames> <out-sheet.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, w, h, n, out] = process.argv.slice(2);
const W = +w, H = +h, N = +n;
const sheet = PNG.sync.read(fs.readFileSync(src));
const frames = Array.from({ length: N }, (_, f) => { const o = new PNG({ width: W, height: H }); PNG.bitblt(sheet, o, (f % 2) * W, Math.floor(f / 2) * H, W, H, 0, 0); return o; });
const get = (p, x, y) => [...p.data.slice((y * W + x) * 4, (y * W + x) * 4 + 4)];
const key = (c) => (c[3] > 127 ? c.slice(0, 3).join() : '0');
const steps = () => frames.map((a, f) => { const b = frames[(f + 1) % N]; let k = 0; for (let i = 0; i < a.data.length; i += 4) if (key([...a.data.slice(i, i + 4)]) !== key([...b.data.slice(i, i + 4)])) k++; return k; });
const before = steps();
let fixed = 0, pass = 0;
for (let changed = true; changed && pass < 6; pass++) {
  changed = false;
  for (let f = 0; f < N; f++) {
    const prev = frames[(f + N - 1) % N], cur = frames[f], next = frames[(f + 1) % N];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const p = get(prev, x, y);
      if (key(p) === key(get(next, x, y)) && key(get(cur, x, y)) !== key(p)) { cur.data.set(p, (y * W + x) * 4); fixed++; changed = true; }
    }
  }
}
const o = new PNG({ width: W * 2, height: H * Math.ceil(N / 2) });
frames.forEach((fr, f) => PNG.bitblt(fr, o, 0, 0, W, H, (f % 2) * W, Math.floor(f / 2) * H));
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${fixed} flicker px settled in ${pass} passes; changed px per step ${before.join(' ')} → ${steps().join(' ')}`);
