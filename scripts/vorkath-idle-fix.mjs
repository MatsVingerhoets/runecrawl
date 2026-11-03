// task-pool-04: Vorkath's idle = RD's raw take (PROMPTS row 113; owner 2026-11-03: "the cleaned one destroyed the tail, the
// raw one looks good enough, just some blue pixels on the left side outside of its mouth"). The only change: light pixels
// in front of / under the mouth (x ≤ 22, y 26–40) that touch transparency — outside the snout's dark outline — are cleared;
// owner 2026-11-03 (circled): where clearing would open the jaw's lower edge (an opaque pixel on both sides in the row, the
// hit run included), they take the outline colour of the nearest dark pixel in that row instead.
// → art/gen/candidates/room-boss/vorkath-idle-fixed.png (2 × 4 sheet of 104 × 64) + a copy for the preview page.
// node scripts/vorkath-idle-fix.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const W = 104, H = 64, N = 8;
const s = PNG.sync.read(fs.readFileSync('art/gen/candidates/room-boss/vorkath-idle-take1-0.png'));
const cleared = [];
for (let f = 0; f < N; f++) {
  const ox = (f % 2) * W, oy = (f >> 1) * H, I = (x, y) => ((oy + y) * s.width + ox + x) * 4;
  const op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[I(x, y) + 3] > 0;
  const lum = (x, y) => { const i = I(x, y); return (s.data[i] * 3 + s.data[i + 1] * 6 + s.data[i + 2]) / 10; };
  const hit = [];
  for (let y = 26; y <= 40; y++) for (let x = 0; x <= 22; x++) if (op(x, y) && lum(x, y) > 45 && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([dx, dy]) => !op(x + dx, y + dy))) hit.push([x, y]);
  const isHit = (x, y) => hit.some(([a, b]) => a === x && b === y);
  const solid = (x, y, d) => { let k = x + d; while (isHit(k, y)) k += d; return op(k, y) ? k : -1; };
  const fixes = hit.map(([x, y]) => { const l = solid(x, y, -1), r = solid(x, y, 1); if (l < 0 || r < 0) return null; const d = [l, r].find((k) => lum(k, y) <= 45); return d === undefined ? null : [...s.data.slice(I(d, y), I(d, y) + 4)]; });
  hit.forEach(([x, y], k) => (fixes[k] ? s.data.set(fixes[k], I(x, y)) : s.data.fill(0, I(x, y), I(x, y) + 4)));
  cleared.push(`f${f}: ${hit.map((p, k) => p.join(',') + (fixes[k] ? '=outline' : '')).join(' ') || '—'}`);
}
fs.writeFileSync('art/gen/candidates/room-boss/vorkath-idle-fixed.png', PNG.sync.write(s));
fs.copyFileSync('art/gen/candidates/room-boss/vorkath-idle-fixed.png', 'client/public/art/vorkath-idle-fixed-sheet.png');
console.log(cleared.join('  '));
