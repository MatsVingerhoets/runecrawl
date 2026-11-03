// task-pool-04 (.claude/skills/room-boss-sprite): removes loose specks from an RD room-boss still — every group of opaque
// pixels (8-connected) that is not the boss's main body and smaller than <max> px (Zulrah take 3: the "pool" came out as a
// few loose green specks; owner: "clean it up"). Only removes; nothing is redrawn or scaled.
// Usage: node scripts/room-boss-despeck.mjs <in.png> <out.png> [max=40]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, out, max = '40'] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(src));
const W = s.width, H = s.height, op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && s.data[(y * W + x) * 4 + 3] > 0;
const seen = new Uint8Array(W * H), groups = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  if (!op(x, y) || seen[y * W + x]) continue;
  const px = [], st = [[x, y]]; seen[y * W + x] = 1;
  while (st.length) { const [a, b] = st.pop(); px.push([a, b]); for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (op(a + dx, b + dy) && !seen[(b + dy) * W + a + dx]) { seen[(b + dy) * W + a + dx] = 1; st.push([a + dx, b + dy]); } }
  groups.push(px);
}
groups.sort((a, b) => b.length - a.length);
const gone = groups.slice(1).filter((g) => g.length < +max);
for (const g of gone) for (const [x, y] of g) s.data.fill(0, (y * W + x) * 4, (y * W + x) * 4 + 4);
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`body ${groups[0].length} px; removed ${gone.length} specks (${gone.map((g) => `${g.length}px@${g[0].join(',')}`).join(' ')}); kept ${groups.length - 1 - gone.length} other groups`);
