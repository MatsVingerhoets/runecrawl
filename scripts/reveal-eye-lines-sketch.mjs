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
// owner 2026-11-24: "everything is filled in, it needs to be almost astral like" — the eye must not be a filled shape.
// Its surfaces (the white, the iris) become a faint veil the room shows through; only the places where RD's picture
// changes from one tone to another — the eye's contour, the ring of the iris, the pupil, the flares — stay as light.
// So the eye is drawn by its lines, like a figure of light, and is otherwise see-through. Shapes and colours are RD's.
const LO = 34, HI = 96, EYE_ROWS = 31, BEAM = 0.5, FILL = 0.16, LINE = 0.95, EDGE = 46;
const L = (x, y) => { if (x < 0 || y < 0 || x >= w || y >= o.height) return 0; const i = (y * w + x) * 4; return Math.max(o.data[i], o.data[i + 1], o.data[i + 2]); };
const alpha = new Float32Array(w * o.height);
for (let y = 0; y < o.height; y++) for (let x = 0; x < w; x++) {
  const m = L(x, y), body = Math.max(0, Math.min(1, (m - LO) / (HI - LO)));
  if (y >= EYE_ROWS) { alpha[y * w + x] = body * BEAM; continue; }
  const step = Math.max(Math.abs(m - L(x - 1, y)), Math.abs(m - L(x + 1, y)), Math.abs(m - L(x, y - 1)), Math.abs(m - L(x, y + 1)));
  alpha[y * w + x] = body * Math.min(1, FILL + (LINE - FILL) * Math.min(1, step / EDGE));
}
for (let i = 0; i < alpha.length; i++) o.data[i * 4 + 3] = Math.round(alpha[i] * 255);
fs.writeFileSync(out, PNG.sync.write(o));
console.log(out, o.width, o.height);
