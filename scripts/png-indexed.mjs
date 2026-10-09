// Re-encode a PNG as an 8-bit indexed PNG (≤ 256 colours incl. alpha via tRNS, pixel-identical) so its base64 is short
// enough to pass to Retro Diffusion (reference_images, or input_image for animations); verifies itself.
// `--pad N` centres the image on a transparent N×N canvas first (RD: animate a 48-px sprite on 64 × 64).
// Usage: node scripts/png-indexed.mjs <in.png> <out.png> [--pad 64] && base64 -w0 <out.png>
import { PNG } from 'pngjs';
import fs from 'node:fs';
import zlib from 'node:zlib';

const [inFile, outFile, flag, padArg] = process.argv.slice(2);
let src = PNG.sync.read(fs.readFileSync(inFile));
if (flag === '--pad') {
  const N = Number(padArg);
  const padded = new PNG({ width: N, height: N });
  const ox = (N - src.width) >> 1, oy = (N - src.height) >> 1;
  for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
    const si = (y * src.width + x) * 4, di = ((y + oy) * N + x + ox) * 4;
    for (let c = 0; c < 4; c++) padded.data[di + c] = src.data[si + c];
  }
  src = padded;
}
const W = src.width, H = src.height, d = src.data;
const pal = [], map = new Map(), idx = Buffer.alloc((W + 1) * H);
for (let y = 0; y < H; y++) {
  idx[y * (W + 1)] = 0;
  for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4;
    const key = d[i + 3] === 0 ? 'clear' : `${d[i]},${d[i + 1]},${d[i + 2]},${d[i + 3]}`;
    if (!map.has(key)) { map.set(key, pal.length); pal.push(key === 'clear' ? [0, 0, 0, 0] : key.split(',').map(Number)); }
    idx[y * (W + 1) + 1 + x] = map.get(key);
  }
}
if (pal.length > 256) throw new Error(`too many colours: ${pal.length}`);

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const v of buf) c = crcTable[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const sum = Buffer.alloc(4); sum.writeUInt32BE(crc(body));
  return Buffer.concat([len, body, sum]);
};
const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 3;
const plte = Buffer.from(pal.flatMap(([r, g, b]) => [r, g, b]));
const hasAlpha = pal.some((c) => c[3] !== 255);
const out = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('PLTE', plte),
  ...(hasAlpha ? [chunk('tRNS', Buffer.from(pal.map((c) => c[3])))] : []),
  chunk('IDAT', zlib.deflateSync(idx, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
]);
fs.writeFileSync(outFile, out);

const check = PNG.sync.read(out);
let same = true;
for (let i = 0; i < W * H; i++) {
  const a = d[i * 4 + 3], b = check.data[i * 4 + 3];
  if (a !== b || (a && [0, 1, 2].some((c) => d[i * 4 + c] !== check.data[i * 4 + c]))) { same = false; break; }
}
console.error('colours', pal.length, 'bytes', out.length, 'alpha', hasAlpha, 'pixel-identical', same);
