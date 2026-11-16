// board-ambience-per-theme (owner 2026-11-16: "try option A" — RD's webs, smaller): RD's k_centroid resize dissolved the 1-px
// threads into dots, so the webs are made smaller by TRIMMING, not resampling: each cut corner web (scripts/cobweb-rd-cut.mjs)
// keeps only RD's own pixels within R px of the floor corner — the dense heart of the web and the start of its threads, at RD's
// native size. Big (a) R = 32, small (b) R = 21; slightly see-through so they never outshine a chest.
// Usage: node scripts/cobweb-rd-install.mjs [preview.png] → art/gen/ambience_web_{a,b}_{tl,tr,bl,br}.png (32 × 32, corner-anchored)
import fs from 'node:fs'; import { PNG } from 'pngjs';
const D = 'art/gen/candidates/ambience/rdweb-', B = 60, N = 32, ALPHA = 205, out = [];
for (const [v, R] of [['a', 32], ['b', 21]]) for (const c of ['tl', 'tr', 'bl', 'br']) {
  const img = PNG.sync.read(fs.readFileSync(`${D}${c}.png`)), mask = PNG.sync.read(fs.readFileSync(`${D}${c}-mask.png`)), p = new PNG({ width: N, height: N });
  const left = c[1] === 'l', top = c[0] === 't', bx = left ? 4 : B - 4 - N, by = top ? 4 : B - 4 - N; // the box's floor corner is 4 px in
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = ((by + y) * B + bx + x) * 4; if (!mask.data[i]) continue;
    const d = Math.hypot(left ? x : N - 1 - x, top ? y : N - 1 - y); if (d > R) continue;
    p.data.set([img.data[i], img.data[i + 1], img.data[i + 2], ALPHA], (y * N + x) * 4);
  }
  fs.writeFileSync(`art/gen/ambience_web_${v}_${c}.png`, PNG.sync.write(p)); out.push(p);
}
if (process.argv[2]) { const S = 6, o = new PNG({ width: N * S * 4, height: N * S * 2 }); out.forEach((p, n) => { for (let y = 0; y < N * S; y++) for (let x = 0; x < N * S; x++) { const i = ((y / S | 0) * N + (x / S | 0)) * 4, j = ((y + (n >> 2) * N * S) * o.width + (n % 4) * N * S + x) * 4, a = p.data[i + 3] / 255; for (let k = 0; k < 3; k++) o.data[j + k] = [0x4a, 0x24, 0x20][k] * (1 - a) + p.data[i + k] * a; o.data[j + 3] = 255; } }); fs.writeFileSync(process.argv[2], PNG.sync.write(o)); }
