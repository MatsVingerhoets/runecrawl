// task-pool-04 (owner 2026-11-11 on the wards room's volcano: "some kind of animation would be cool"): a scripted lava pulse on
// a still — palette cycling, no pixel moves. Every lava pixel (bright yellow / orange) steps up and down the sprite's OWN lava
// ramp (its lava colours sorted dark → bright) as a glow wave runs from the crown down the cracks; the rock and the outline are
// never touched. 12 frames = one loop (2 s at 6 fps), seamless: the wave travels exactly one period per loop.
// Usage: node scripts/volcano-lava-pulse.mjs <still.png> <out-sheet.png> [frames=12]   → a horizontal strip of frames
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, out, n = '12'] = process.argv.slice(2);
const N = Number(n), src = PNG.sync.read(fs.readFileSync(inp)), W = src.width, H = src.height;
const lava = (i) => src.data[i + 3] > 200 && src.data[i] > 190 && src.data[i + 1] > 80 && src.data[i + 2] < 110 && src.data[i] - src.data[i + 2] > 110;
const lum = (r, g, b) => 0.3 * r + 0.59 * g + 0.11 * b;
// the lava's own ramp: 6 tones from its darkest to its brightest colour (the mean colour of each brightness band)
const px = [];
for (let i = 0; i < src.data.length; i += 4) if (lava(i)) px.push([src.data[i], src.data[i + 1], src.data[i + 2]]);
px.sort((a, b) => lum(...a) - lum(...b));
const STEPS = 6, ramp = Array.from({ length: STEPS }, (_, k) => {
  const band = px.slice(Math.floor((k * px.length) / STEPS), Math.floor(((k + 1) * px.length) / STEPS));
  return [0, 1, 2].map((c) => Math.round(band.reduce((s, p) => s + p[c], 0) / band.length));
});
const level = (r, g, b) => { let best = 0, d = 1e9; ramp.forEach((t, k) => { const e = Math.abs(lum(...t) - lum(r, g, b)); if (e < d) { d = e; best = k; } }); return best; };
const PERIOD = 18; // rows per wave: about two glow bands on the mound at once
const sheet = new PNG({ width: W * N, height: H });
for (let f = 0; f < N; f++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  const i = (y * W + x) * 4, o = (y * sheet.width + f * W + x) * 4;
  for (let c = 0; c < 4; c++) sheet.data[o + c] = src.data[i + c];
  if (!lava(i)) continue;
  const wave = Math.sin(2 * Math.PI * (f / N - y / PERIOD)); // moves down: a row's peak comes later the lower it is
  const k = Math.max(0, Math.min(STEPS - 1, level(src.data[i], src.data[i + 1], src.data[i + 2]) + Math.round(wave * 1.6)));
  for (let c = 0; c < 3; c++) sheet.data[o + c] = ramp[k][c];
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(`${out}: ${N} frames of ${W} × ${H}; ${px.length} lava px; ramp ${ramp.map((t) => '#' + t.map((v) => v.toString(16).padStart(2, '0')).join('')).join(' ')}`);
