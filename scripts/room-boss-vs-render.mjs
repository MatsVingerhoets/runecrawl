// task-pool-04 (.claude/skills/room-boss-sprite): the wiki render (left) next to an RD take at 4× (right, on the floor
// colour), same height — for the part-by-part check against the render before showing a take (owner 2026-11-08: "be a bit
// more critical").
// Usage: node scripts/room-boss-vs-render.mjs <key> <take.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [k, take, out] = process.argv.slice(2);
const r = PNG.sync.read(fs.readFileSync(`art/gen/candidates/room-boss/osrs-${k}.png`)), t = PNG.sync.read(fs.readFileSync(take));
const K = 4, H = t.height * K, sc = r.height / H, RW = Math.round(r.width / sc), W = RW + 20 + t.width * K, o = new PNG({ width: W, height: H });
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const di = (y * W + x) * 4; let v = [110, 110, 110];
  if (x < RW) { const si = (Math.floor(y * sc) * r.width + Math.floor(x * sc)) * 4; if (r.data[si + 3] > 128) v = [r.data[si], r.data[si + 1], r.data[si + 2]]; }
  else if (x >= RW + 20) { const si = (Math.floor(y / K) * t.width + Math.floor((x - RW - 20) / K)) * 4; v = t.data[si + 3] ? [t.data[si], t.data[si + 1], t.data[si + 2]] : [90, 70, 50]; }
  else v = [30, 30, 30];
  o.data[di] = v[0]; o.data[di + 1] = v[1]; o.data[di + 2] = v[2]; o.data[di + 3] = 255;
}
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`→ ${out}`);
