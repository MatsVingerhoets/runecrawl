// board-plates-and-bosses: an RD destroy sheet's frames (128 × 128, any column count) laid out 6 per row at k× on the floor
// colour — for the frame-by-frame check. Usage: node scripts/end-boss-defeat-grid.mjs <sheet.png> <out.png> [k = 2] [frame px = 128]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [inp, out, kArg = '2', fArg = '128'] = process.argv.slice(2), K = +kArg, s = PNG.sync.read(fs.readFileSync(inp)), W = +fArg, H = +fArg, C = s.width / W, N = C * (s.height / H);
const o = new PNG({ width: W * K * 6, height: H * K * Math.ceil(N / 6) });
for (let f = 0; f < N; f++) for (let y = 0; y < H * K; y++) for (let x = 0; x < W * K; x++) {
  const i = ((Math.floor(f / C) * H + Math.floor(y / K)) * s.width + (f % C) * W + Math.floor(x / K)) * 4, j = ((Math.floor(f / 6) * H * K + y) * o.width + (f % 6) * W * K + x) * 4, a = s.data[i + 3] > 40 ? 1 : 0;
  o.data[j] = s.data[i] * a + 90 * (1 - a); o.data[j + 1] = s.data[i + 1] * a + 70 * (1 - a); o.data[j + 2] = s.data[i + 2] * a + 50 * (1 - a); o.data[j + 3] = 255;
}
fs.writeFileSync(out, PNG.sync.write(o)); console.log(`${N} frames → ${out}`);
