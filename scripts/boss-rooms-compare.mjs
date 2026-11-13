// verzik-boss-room (owner 2026-11-13: "can you show me all 3 boss rooms now next to eachother?"): the live ToA and CoX boss
// rooms (captures of /preview?scene=content&theme=…, room at 769, 352) beside a ToB concept (left half 184 × 368, mirrored)
// with Verzik's 46 % still on the dais. Usage: node scripts/boss-rooms-compare.mjs <toa.png> <cox.png> <tob-half.png> <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [toa, cox, half, out] = process.argv.slice(2), R = 368, K = 2, G = 12, rd = (f) => PNG.sync.read(fs.readFileSync(f));
const live = (f) => { const p = rd(f), r = new PNG({ width: R, height: R }); PNG.bitblt(p, r, 769, 352, R, R, 0, 0); return r; };
const c = rd(half), tob = new PNG({ width: R, height: R });
for (let y = 0; y < R; y++) for (let x = 0; x < R; x++) { const sx = c.width === R || x < 184 ? x : 367 - x; c.data.copy(tob.data, (y * R + x) * 4, (y * c.width + sx) * 4, (y * c.width + sx) * 4 + 4); tob.data[(y * R + x) * 4 + 3] = 255; }
const v = rd('art/gen/candidates/room-boss/verzik-t3-s46.png'); let x0 = v.width, x1 = -1, y0 = v.height, y1 = -1;
for (let y = 0; y < v.height; y++) for (let x = 0; x < v.width; x++) if (v.data[(y * v.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const w = x1 - x0 + 1, h = y1 - y0 + 1, rx = 44, ry = 7;
for (let dy = -ry; dy <= ry; dy++) { const hw = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2))); for (let dx = -hw; dx < hw; dx++) { const i = ((97 + dy) * R + 184 + dx) * 4; for (let k = 0; k < 3; k++) tob.data[i + k] = Math.round(tob.data[i + k] * 0.5); } }
const ox = 184 - (w >> 1), oy = 102 - h;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * v.width + x0 + x) * 4; if (v.data[i + 3] > 40 && oy + y >= 0) v.data.copy(tob.data, ((oy + y) * R + ox + x) * 4, i, i + 4); }
const o = new PNG({ width: (R * K + G) * 3 - G, height: R * K }); o.data.fill(255);
[live(toa), live(cox), tob].forEach((r, n) => { for (let y = 0; y < R * K; y++) for (let x = 0; x < R * K; x++) { const i = (Math.floor(y / K) * R + Math.floor(x / K)) * 4; r.data.copy(o.data, (y * o.width + x + n * (R * K + G)) * 4, i, i + 4); } });
fs.writeFileSync(out, PNG.sync.write(o)); console.log('→', out);
