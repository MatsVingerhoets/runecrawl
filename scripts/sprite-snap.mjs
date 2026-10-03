// Sprite pipeline (was the sprites skill, removed 2026-10-03; prompts now come from .claude/skills/sprite-prompt): make a generated take kit-legal in one deterministic step, the way the Warden
// was fixed by hand (art/PROMPTS.md batch 8 row 1): alpha hardened to 0/255, every colour snapped to the nearest
// content-kit palette entry (optionally with extra material tones), then the opaque pixels trimmed and padded with a
// transparent margin so nothing touches the canvas edge (an edge-touching sprite animates badly and loses its outline).
// Usage: node scripts/sprite-snap.mjs <in.png> <out.png> [--extra "#8e6e2c,#a53f2a"] [--pad 1] [--alpha 128] [--max-colours 12] [--canvas 24]
//   --extra   material tones outside the kit palette that this sprite may keep (the checker still judges them)
//   --pad     transparent margin in authored px around the trimmed sprite (default 1; 0 = keep the canvas as is)
//   --alpha   threshold: pixels with alpha below it become transparent, the rest opaque (default 128)
//   --canvas  centre the trimmed sprite on a fixed N×N canvas instead of padding (icons: 24 / 20 / 16)
//   --max-colours  after snapping, merge the rarest colours into their nearest used colour until this many remain (0 = off)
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
const maxColours = Number(opt('--max-colours', '0'));
const canvas = Number(opt('--canvas', '0'));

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
let merged = 0;
if (maxColours > 0) {
  const key = (o) => (src.data[o] << 16) | (src.data[o + 1] << 8) | src.data[o + 2];
  const count = () => { const m = new Map(); for (let o = 0; o < src.data.length; o += 4) if (src.data[o + 3]) m.set(key(o), (m.get(key(o)) ?? 0) + 1); return m; };
  for (let m = count(); m.size > maxColours; m = count()) {
    const [rare] = [...m.entries()].sort((a, b) => a[1] - b[1])[0];
    const rgb = (k) => [k >> 16, (k >> 8) & 255, k & 255];
    const others = [...m.keys()].filter((k) => k !== rare).map(rgb);
    const { index } = nearest(...rgb(rare), others);
    for (let o = 0; o < src.data.length; o += 4) if (src.data[o + 3] && key(o) === rare) { [src.data[o], src.data[o + 1], src.data[o + 2]] = others[index]; merged++; }
  }
}
let out = src;
if (canvas > 0) {
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  if (bw > canvas || bh > canvas) { console.error(`sprite ${bw}×${bh} does not fit a ${canvas}×${canvas} canvas`); process.exit(1); }
  out = new PNG({ width: canvas, height: canvas });
  PNG.bitblt(src, out, minX, minY, bw, bh, Math.floor((canvas - bw) / 2), Math.floor((canvas - bh) / 2));
} else if (pad >= 0 && !(pad === 0 && minX === 0 && minY === 0 && maxX === src.width - 1 && maxY === src.height - 1)) {
  const w = maxX - minX + 1 + 2 * pad, h = maxY - minY + 1 + 2 * pad;
  out = new PNG({ width: w, height: h });
  PNG.bitblt(src, out, minX, minY, maxX - minX + 1, maxY - minY + 1, pad, pad);
}
fs.writeFileSync(output, PNG.sync.write(out));
const top = [...snapped.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, c]) => `${k}×${c}`);
console.log(`wrote ${output} ${out.width}×${out.height} (was ${src.width}×${src.height}); ${opaque} opaque px, ${changed} snapped, ${merged} merged${top.length ? `: ${top.join(' ')}` : ''}`);
