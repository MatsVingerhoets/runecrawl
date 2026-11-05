// task-pool-04 (.claude/skills/room-boss-sprite): size options for an approved room-boss still — each percentage shrunk with
// RD's k_centroid (scripts/room-boss-shrink.mjs, 0.001 USD each) to art/gen/candidates/room-boss/<key>-s<pct>.png, shown in
// the Monster Room beside the hero (scripts/room-boss-check.mjs's room view), side by side, smallest first.
// Usage: node scripts/room-boss-sizes.mjs <key> <still.png> <out-name> <pct> [<pct> …]
//   → client/public/art/<out-name>.png (use a new name per version: the owner's browser caches reused URLs)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { PNG } from 'pngjs';

const [key, still, outName, ...pcts] = process.argv.slice(2);
const rooms = [];
for (const p of pcts) {
  const out = `art/gen/candidates/room-boss/${key}-s${p}.png`;
  execFileSync('node', ['scripts/room-boss-shrink.mjs', still, out, p], { stdio: 'ignore' });
  const size = PNG.sync.read(fs.readFileSync(out));
  execFileSync('node', ['scripts/room-boss-check.mjs', key, out], { stdio: 'ignore' });
  rooms.push(PNG.sync.read(fs.readFileSync(`client/public/art/${key}-still-room.png`)));
  console.log(`${p} %: ${size.width} × ${size.height} → ${out}`);
}
const G = 16, W = rooms.reduce((a, r) => a + r.width + G, G), H = Math.max(...rooms.map((r) => r.height)) + 2 * G;
const sheet = new PNG({ width: W, height: H });
for (let i = 0; i < sheet.data.length; i += 4) sheet.data.set([20, 16, 14, 255], i);
let x0 = G;
for (const r of rooms) {
  for (let y = 0; y < r.height; y++) r.data.copy(sheet.data, ((G + y) * W + x0) * 4, y * r.width * 4, (y + 1) * r.width * 4);
  x0 += r.width + G;
}
fs.writeFileSync(`client/public/art/${outName}.png`, PNG.sync.write(sheet));
console.log(`→ https://runecrawl-dev.matsv.me/art/${outName}.png  (left to right: ${pcts.map((p) => `${p} %`).join(', ')})`);
