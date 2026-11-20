// Dev aid: an animated GIF as one PNG contact sheet (every `step`-th frame, composited as the GIF plays), to study a
// reference animation frame by frame. usage: node scripts/gif-sheet.mjs <in.gif> <out.png> [step=1] [perRow=8]
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { parseGIF, decompressFrames } from 'gifuct-js';
const [src, out, step = '1', perRow = '8'] = process.argv.slice(2);
const buf = fs.readFileSync(src), gif = parseGIF(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), frames = decompressFrames(gif, true);
const W = gif.lsd.width, H = gif.lsd.height, canvas = new Uint8ClampedArray(W * H * 4), shots = [];
frames.forEach((f, i) => {
  const before = f.disposalType === 3 ? canvas.slice() : null;
  for (let y = 0; y < f.dims.height; y++) for (let x = 0; x < f.dims.width; x++) { const s = (y * f.dims.width + x) * 4; if (f.patch[s + 3]) canvas.set(f.patch.subarray(s, s + 4), ((f.dims.top + y) * W + f.dims.left + x) * 4); }
  if (i % +step === 0) shots.push(canvas.slice());
  if (f.disposalType === 2) canvas.fill(0, 0); else if (before) canvas.set(before);
});
const n = +perRow, sheet = new PNG({ width: W * Math.min(n, shots.length), height: H * Math.ceil(shots.length / n) });
shots.forEach((c, i) => { for (let y = 0; y < H; y++) sheet.data.set(c.subarray(y * W * 4, (y + 1) * W * 4), ((Math.floor(i / n) * H + y) * sheet.width + (i % n) * W) * 4); });
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(src, `${W}x${H}`, frames.length, 'frames, delays', [...new Set(frames.map((f) => f.delay))].join('/'), '→', shots.length, 'shown');
