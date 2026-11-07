// task-pool-04 (.claude/skills/room-boss-sprite): pale-grey specks RD scatters over an idle — Doom of Mokhaiotl idle take 2
// (PROMPTS 179, owner 2026-11-07: "rd1 is really good except for the flashing grey spots"). Small pale groups (≤ <max> px,
// 8-connected) outside the columns <x0>-<x1> (where the pale parts belong — Doom's crest, collar spikes and staff tip) pop
// up on the shields' edges and horn tips in single frames. Each such pixel is cleared when it sits on the edge (≥ 5 of 8
// neighbours empty), else takes its commonest non-pale neighbour. Only those pixels change.
// FLICKER=1 (same take, frame 4's pale shoulder patches): also every pale pixel with no pale pixel within ±1 column / ±2
// rows in the frame before AND the frame after (looping) — pale that shows for one frame only — is treated the same way.
// Usage: [FLICKER=1] node scripts/room-boss-pale-specks.mjs <sheet.png> <fw> <fh> <x0-x1> <out.png> [max px = 3]
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [inp, fwArg, fhArg, keep, out, maxArg] = process.argv.slice(2);
const s = PNG.sync.read(fs.readFileSync(inp)), fw = +fwArg, fh = +fhArg, max = +(maxArg ?? 3);
const [k0, k1] = keep.split('-').map(Number), cols = s.width / fw, n = cols * (s.height / fh);
const pale = (i) => { const r = s.data[i], g = s.data[i + 1], b = s.data[i + 2], mx = Math.max(r, g, b); return s.data[i + 3] > 0 && mx > 120 && mx - Math.min(r, g, b) < 60; };
const src = Buffer.from(s.data), cols0 = s.width / +fwArg;
const paleIn = (g, x, y) => { const i = ((Math.floor(g / cols0) * +fhArg + y) * s.width + (g % cols0) * +fwArg + x) * 4, r = src[i], gg = src[i + 1], b = src[i + 2], mx = Math.max(r, gg, b); return src[i + 3] > 0 && mx > 120 && mx - Math.min(r, gg, b) < 60; };
const N8 = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];
let total = 0;
for (let f = 0; f < n; f++) {
  const at = (x, y) => ((Math.floor(f / cols) * fh + y) * s.width + (f % cols) * fw + x) * 4;
  const ok = (x, y) => x >= 0 && y >= 0 && x < fw && y < fh;
  const seen = new Uint8Array(fw * fh), fixes = [];
  for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
    if (seen[y * fw + x] || !pale(at(x, y))) continue;
    const group = [[x, y]]; seen[y * fw + x] = 1;
    for (let g = 0; g < group.length; g++) for (const [dx, dy] of N8) {
      const nx = group[g][0] + dx, ny = group[g][1] + dy;
      if (ok(nx, ny) && !seen[ny * fw + nx] && pale(at(nx, ny))) { seen[ny * fw + nx] = 1; group.push([nx, ny]); }
    }
    const cx = group.reduce((a, [gx]) => a + gx, 0) / group.length;
    if (group.length <= max && (cx < k0 || cx > k1)) fixes.push(...group);
  }
  if (process.env.FLICKER) {
    const near = (g, x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (ok(x + dx, y + dy) && paleIn(g, x + dx, y + dy)) return true; return false; };
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++)
      if (pale(at(x, y)) && !near((f + n - 1) % n, x, y) && !near((f + 1) % n, x, y) && !fixes.some(([a, b]) => a === x && b === y)) fixes.push([x, y]);
  }
  for (const [x, y] of fixes) {
    let empty = 0; const votes = new Map();
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy;
      if (!ok(nx, ny) || s.data[at(nx, ny) + 3] === 0) { empty++; continue; }
      if (pale(at(nx, ny))) continue;
      const k = s.data.readUInt32BE(at(nx, ny)); votes.set(k, (votes.get(k) ?? 0) + 1);
    }
    const best = [...votes].sort((a, b) => b[1] - a[1])[0];
    if (empty >= 5 || !best) s.data.writeUInt32BE(0, at(x, y)); else s.data.writeUInt32BE(best[0], at(x, y));
  }
  total += fixes.length;
  console.log(`frame ${f + 1}: ${fixes.length} pale speck px`);
}
fs.writeFileSync(out, PNG.sync.write(s));
console.log(`${total} px → ${out}`);
