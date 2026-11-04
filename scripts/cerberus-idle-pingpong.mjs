// task-pool-04: Cerberus' RD idle doesn't loop — frame 8 is far from frame 1 (1036 px differ; owner: "it looks like it jumps").
// No frame order closes the loop (frames 1–2 are far from 5–8), so it plays forward and back: 1 … 8, 7 … 2 = 14 frames, all
// RD's own, the biggest step 738 px. → a 2-column sheet of the 14 frames (room-boss-install.mjs reads the columns from its width).
// Usage: node scripts/cerberus-idle-pingpong.mjs <rd sheet> <frameW> <frameH> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [src, w, h, out] = process.argv.slice(2);
const W = +w, H = +h, s = PNG.sync.read(fs.readFileSync(src)), C = Math.floor(s.width / W), N = (s.width / W) * (s.height / H);
const order = [...Array(N).keys(), ...Array.from({ length: N - 2 }, (_, i) => N - 2 - i)];
const o = new PNG({ width: 2 * W, height: Math.ceil(order.length / 2) * H });
order.forEach((f, i) => PNG.bitblt(s, o, (f % C) * W, Math.floor(f / C) * H, W, H, (i % 2) * W, Math.floor(i / 2) * H));
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${order.length} frames: ${order.map((f) => f + 1).join(' ')}`);
