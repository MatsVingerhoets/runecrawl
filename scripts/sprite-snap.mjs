// Sprite skill (.claude/skills/sprites): make a generated take kit-legal in one deterministic step, the way the Warden
// was fixed by hand (art/PROMPTS.md batch 8 row 1): alpha hardened to 0/255, every colour snapped to the nearest
// content-kit palette entry (optionally with extra material tones), then the opaque pixels trimmed and padded with a
// transparent margin so nothing touches the canvas edge (an edge-touching sprite animates badly and loses its outline).
// Usage: node scripts/sprite-snap.mjs <in.png> <out.png> [--extra "#8e6e2c,#a53f2a"] [--pad 1] [--alpha 128]
//   --extra   material tones outside the kit palette that this sprite may keep (the checker still judges them)
//   --pad     transparent margin in authored px around the trimmed sprite (default 1; 0 = keep the canvas as is)
//   --alpha   threshold: pixels with alpha below it become transparent, the rest opaque (default 128)
// Then: node scripts/content-check.mjs <out.png> [--large]
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { PALETTE, nearest } from './kit-palette.mjs';

const args = process.argv.slice(2);
const files = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--')));
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [input, output] = files;
if (!input || !output) { console.error('usage: node scripts/sprite-snap.mjs <in.png> <out.png> [--extra "#hex,#hex"] [--pad 1] [--alpha 128]'); process.exit(2); }
const extra = (opt('--extra', '') || '').split(',').filter(Boolean).map((h) => [1, 3, 5].map((i) => parseInt(h.trim().slice(i, i + 2), 16)));
const palette = [...PALETTE, ...extra];
const pad = Number(opt('--pad', '1'));
const alphaCut = Number(opt('--alpha', '128'));

const src = PNG.sync.read(fs.readFileSync(input));
let minX = src.width, minY = src.height, maxX = -1, maxY = -1, changed = 0, opaque = 0;
const snapped = new Map();
for (let y = 0; y < src.height; y++) for (let x = 0; x < src.width; x++) {
  const o = (y * src.width + x) * 4;
  if (src.data[o + 3] < alphaCut) { src.data[o + 3] = 0; continue; }
  src.data[o + 3] = 255; opaque++;
  const [r, g, b] = [src.data[o], src.data[o + 1], src.data[o + 2]];
  const { index, dist } = nearest(r, g, b, palette);
  if (dist > 0) { const p = palette[index]; [src.data[o], src.data[o + 1], src.data[o + 2]] = p; changed++; const k = `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`; snapped.set(k, (snapped.get(k) ?? 0) + 1); }
  minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
}
if (maxX < 0) { console.error('no opaque pixels'); process.exit(1); }
let out = src;
if (pad >= 0 && !(pad === 0 && minX === 0 && minY === 0 && maxX === src.width - 1 && maxY === src.height - 1)) {
  const w = maxX - minX + 1 + 2 * pad, h = maxY - minY + 1 + 2 * pad;
  out = new PNG({ width: w, height: h });
  PNG.bitblt(src, out, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad);
}
fs.writeFileSync(output, PNG.sync.write(out));
const top = [...snapped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, c]) => `${k}×${c}`);
console.log(`wrote ${output} ${out.width}×${out.height} (was ${src.width}×${src.height}); ${opaque} opaque px, ${changed} snapped${top.length ? `: ${top.join(' ')}` : ''}`);
