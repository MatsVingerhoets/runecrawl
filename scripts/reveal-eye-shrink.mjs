// sys-15b (owner 2026-11-23: "its too big"): Retro Diffusion's eye of light at half size — a size change of an approved
// picture is a free resize, never an RD retake. Each 2×2 block becomes its second-brightest pixel. The black around it
// is cut by brightness (`lo`…`hi` fades in), but the colours stay RD's own, so the eye keeps its light and dark parts. The beam between eye and swirl is a plain column, so one of its rows is
// repeated to make it long enough to reach the floor again; nothing else is redrawn.
// usage: node scripts/reveal-eye-shrink.mjs <in 96x160> <out> [beamRow=52] [extra=44]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, beamRow = '52', extra = '44'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src)), w = p.width / 2, h = p.height / 2, E = Number(extra), B = Number(beamRow);
const half = new PNG({ width: w, height: h });
const lum = (i) => p.data[i] + p.data[i + 1] + p.data[i + 2];
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const four = [0, 1, 2, 3].map((d) => ((y * 2 + (d >> 1)) * p.width + x * 2 + (d & 1)) * 4).sort((a, b) => lum(b) - lum(a));
  const at = four[1]; // the second brightest of the four: keeps the eye's darker lines next to its bright ones (owner: "hard to see the details")
  p.data.copy(half.data, (y * w + x) * 4, at, at + 4);
}
const o = new PNG({ width: w, height: h + E });
for (let y = 0; y < h + E; y++) { const sy = y <= B ? y : y <= B + E ? B : y - E; half.data.copy(o.data, y * w * 4, sy * w * 4, (sy + 1) * w * 4); }
const LO = 34, HI = 96;
const EYE_ROWS = 31, BEAM = 0.5; // under the eye: beam and swirl stay faint, as the owner liked them ("more translucent")
for (let i = 0; i < o.data.length; i += 4) { const m = Math.max(o.data[i], o.data[i + 1], o.data[i + 2]), y = Math.floor(i / 4 / w); o.data[i + 3] = Math.round(Math.max(0, Math.min(1, (m - LO) / (HI - LO))) * (y < EYE_ROWS ? 1 : BEAM) * 255); }
// owner 2026-11-24 ("the eye is still extremely bright"): RD's near-white highlights glare against the dark dungeon. The
// eye's tones are pulled down and warmed — a gamma curve darkens the mid tones more than the highlights (more light-dark
// inside the eye), then the top is capped at a muted gold instead of cream-white. Shapes are untouched.
const GAMMA = 1.5, CAP = [0.86, 0.74, 0.46];
for (let i = 0; i < o.data.length; i += 4) { const y = Math.floor(i / 4 / w); if (y < 31) for (let c = 0; c < 3; c++) o.data[i + c] = Math.round(255 * Math.pow(o.data[i + c] / 255, GAMMA) * CAP[c]); }
fs.writeFileSync(out, PNG.sync.write(o));
console.log(out, o.width, o.height);
