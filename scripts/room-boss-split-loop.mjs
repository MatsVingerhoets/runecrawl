// task-pool-04 (.claude/skills/room-boss-sprite): re-time an RD idle whose parts don't loop the same way — Amoxliatl (owner
// 2026-11-07: "it jitters still … add more frames? or changup the inbetweens"). Her RD idle (take 1) floats with uneven steps
// (head rows vs frame 1: 0 -2 -2 -3 -2 0 +1 +2, so 2-row jumps), and her tail tip sweeps left → right over frames 1–7 and
// snaps back left on the wrap — no order of whole frames loops that, and playing all of it backwards was rejected ("weird
// that its going backwards"). So each frame is split at the waist: the TAIL zone (columns x0–x1 from row yTop down, moved
// with that frame's own float) and the rest (head, arms, blades). Every output slot takes the rest from one RD frame and the
// tail from another — the body plays forward, the tail sways right and back like a pendulum — and both are moved so the head
// sits on a smooth float path (<target> rows, each step ≤ 1). All pixels are RD's, moved whole; nothing redrawn.
// Usage: node scripts/room-boss-split-loop.mjs <sheet.png> <fw> <fh> <x0-x1,yTop> <head dy per RD frame, e.g. 0,-2,…>
//          "<body frame>/<tail frame>/<target dy> …" <out.png>
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, zoneArg, hdyArg, slotArg, out] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, cols = s.width / fw;
const [[x0, x1], [yTop]] = zoneArg.split(',').map((p) => p.split('-').map(Number));
const hdy = hdyArg.split(',').map(Number);
const slots = slotArg.trim().split(/\s+/).map((p) => p.split('/').map(Number));
const ocols = 4, o = new PNG({ width: fw * ocols, height: fh * Math.ceil(slots.length / ocols) });
const at = (f, x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
const inTail = (f, x, y) => x >= x0 && x <= x1 && y >= yTop + hdy[f];
slots.forEach(([b, t, target], k) => {
  const put = (f, tail) => {
    const d = target - hdy[f];
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      if (inTail(f, x, y) !== tail || !s.data[at(f, x, y) + 3]) continue;
      const ty = y + d; if (ty < 0 || ty >= fh) continue;
      s.data.copy(o.data, ((Math.floor(k / ocols) * fh + ty) * o.width + (k % ocols) * fw + x) * 4, at(f, x, y), at(f, x, y) + 4);
    }
  };
  put(t - 1, true); put(b - 1, false); // body last: its sash edge covers the seam
});
fs.writeFileSync(out, PNG.sync.write(o));
console.log(`${slots.length} frames (${ocols} columns): ${slots.map(([b, t, d]) => `${b}/${t}@${d}`).join(' ')} → ${out}`);
