// verzik-boss-room, rug take 2 (PROMPTS 280): the room palette turned RD's "dark brown-red" carpet into a black / grey-brown dither
// (reads as a sewer grate). A scripted colour shift only — every pixel keeps its place, its tone is mapped by brightness onto a wine-red
// ramp (dark thread → DARK, light thread → LIGHT). No pixel is drawn or moved. Usage: node scripts/verzik-rug-wine.mjs <in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [inp, out] = process.argv.slice(2), b = PNG.sync.read(fs.readFileSync(inp));
// K (3rd argument, default 1): the whole ramp multiplied — owner 2026-11-13: "can you make the rug a bit darker yourself?" → 0.72.
const K = +(process.argv[4] || 1), DARK = [50, 10, 22].map((v) => v * K), MID = [98, 24, 34].map((v) => v * K), LIGHT = [132, 46, 50].map((v) => v * K), lerp = (a, c, t) => a.map((v, k) => Math.round(v + (c[k] - v) * t));
for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) {
  if (((x - 71.5) / 63) ** 2 + ((y - 72) / 60.5) ** 2 > 1) continue; // the rug's circle in the 144-px crop
  const i = (y * b.width + x) * 4, v = b.data[i];
  const c = v <= 20 ? lerp([34, 6, 16].map((q) => q * K), DARK, v / 20) : lerp(MID, LIGHT, Math.min(1, (v - 36) / 28));
  b.data[i] = c[0]; b.data[i + 1] = c[1]; b.data[i + 2] = c[2];
}
fs.writeFileSync(out, PNG.sync.write(b)); console.log('→', out);
