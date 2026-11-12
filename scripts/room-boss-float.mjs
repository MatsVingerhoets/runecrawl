// task-pool-04: a hovering boss's idle built from its approved still when RD's idle breaks it (Chaos Elemental take 1 turned
// the cloud pink and flattened the tentacles): the untouched still floats up and down like the boss portal (eased, 2 s loop:
// 12 frames at 6 fps), nothing redrawn. The frame keeps LIFT px of air under the lowest point, so the floor shadow stays put
// below it while the body rises.
// Usage: node scripts/room-boss-float.mjs <still.png> <out-sheet.png> [amplitude=6] [lift=4]   → 4 × 3 frames
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [inp, out, ampArg, liftArg] = process.argv.slice(2), AMP = +(ampArg ?? 6), LIFT = +(liftArg ?? 4), N = 12, COLS = 4;
const s = PNG.sync.read(fs.readFileSync(inp));
let x0 = s.width, y0 = s.height, x1 = -1, y1 = -1;
for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (s.data[(y * s.width + x) * 4 + 3] > 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const w = x1 - x0 + 1, h = y1 - y0 + 1, fw = w, fh = h + AMP + LIFT;
const sheet = new PNG({ width: fw * COLS, height: fh * (N / COLS) });
const ups = [];
for (let f = 0; f < N; f++) {
  const up = Math.round((AMP / 2) * (1 - Math.cos((f / N) * Math.PI * 2))); ups.push(up); // 0 … AMP … 0, eased at both ends
  PNG.bitblt(s, sheet, x0, y0, w, h, (f % COLS) * fw, Math.floor(f / COLS) * fh + AMP - up);
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(`${out}: ${N} frames of ${fw} × ${fh} (${COLS} columns), rise per frame ${ups.join(' ')}`);
