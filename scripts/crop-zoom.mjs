// crop-zoom.mjs <in.png> <out.png> <x> <y> <w> <h> [scale=4] — cut a region from a capture and enlarge it nearest-neighbour,
// so a board detail can be judged pixel by pixel.
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const [inp, out, x, y, w, h, s = '4'] = process.argv.slice(2);
const [X, Y, W, H, S] = [x, y, w, h, s].map(Number);
const src = PNG.sync.read(readFileSync(inp)), dst = new PNG({ width: W * S, height: H * S });
for (let j = 0; j < H * S; j++) for (let i = 0; i < W * S; i++) {
  const a = ((Y + Math.floor(j / S)) * src.width + X + Math.floor(i / S)) * 4, b = (j * dst.width + i) * 4;
  src.data.copy(dst.data, b, a, a + 4);
}
writeFileSync(out, PNG.sync.write(dst));
