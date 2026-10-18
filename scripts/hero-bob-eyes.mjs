// Bob the Cat's eyes in his RD idle / walk sheets (owner picked option B, 2026-10-18): RD carried the old 1-px pale eyes
// through every frame, so each frame gets the approved still's eyes at the face's own position there — found by the
// frame's pale eye pixels (the near eye's top-left) — plus the grey cheek pixel that read as a third eye turned to fur.
// Usage: node scripts/hero-bob-eyes.mjs <sheet.png> [...]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const F = 64, PALE = [222, 221, 201], PUPIL = [4, 1, 0], FUR = [49, 48, 60];
for (const file of process.argv.slice(2)) {
  const a = PNG.sync.read(fs.readFileSync(file));
  for (let f = 0; f < 8; f++) {
    const ox = (f % 4) * F, oy = Math.floor(f / 4) * F;
    const at = (x, y) => ((oy + y) * a.width + ox + x) * 4;
    const lum = (x, y) => { const i = at(x, y); return a.data[i + 3] ? (a.data[i] + a.data[i + 1] + a.data[i + 2]) / 3 : 0; };
    const set = (x, y, [r, g, b]) => { const i = at(x, y); a.data[i] = r; a.data[i + 1] = g; a.data[i + 2] = b; a.data[i + 3] = 255; };
    let ex = 99, ey = 99; // the near eye: the top-left pale pixel in the head area
    for (let y = 18; y < 34; y++) for (let x = 30; x < 42; x++) if (lum(x, y) > 180 && (y < ey || (y === ey && x < ex))) { ex = x; ey = y; }
    if (ex === 99) { console.log(file, 'frame', f, 'no eyes found'); continue; }
    for (const y of [ey, ey + 1]) for (let x = ex; x <= ex + 5; x++) set(x, y, FUR);
    for (const x of [ex, ex + 4]) { set(x, ey, PALE); set(x + 1, ey, PALE); set(x, ey + 1, PALE); set(x + 1, ey + 1, PUPIL); }
    for (let x = ex + 6; x <= ex + 8; x++) if (lum(x, ey) > 120 && lum(x, ey) <= 180) set(x, ey, FUR); // the cheek "third eye"
    console.log(file, 'frame', f, 'eyes at', ex, ey);
  }
  fs.writeFileSync(file, PNG.sync.write(a));
}
