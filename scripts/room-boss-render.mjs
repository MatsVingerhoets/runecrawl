// task-pool-04 (.claude/skills/room-boss-sprite): fetch a boss's OSRS Wiki render — the page's main image, untouched (full
// size, its own transparency; never downscale or frame it, owner: "this is RD's job") — and print the RD canvas in its aspect.
// Usage: node scripts/room-boss-render.mjs <key> "<Wiki page>" [File:Name.png]
// → art/gen/candidates/room-boss/osrs-<key>.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [key, page, file] = process.argv.slice(2);
if (!key || !page) throw new Error('usage: node scripts/room-boss-render.mjs <key> "<Wiki page>" [File:Name.png]');
const UA = 'RuneCrawl bingo dev (runecrawl-dev.matsv.me)';
const API = 'https://oldschool.runescape.wiki/api.php';
const get = async (params) => {
  await new Promise((r) => setTimeout(r, 1000)); // the wiki answers 429 to bursts
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params })}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(params)}`);
  return res.json();
};
const out = `art/gen/candidates/room-boss/osrs-${key}.png`;
if (!fs.existsSync(out)) {
  const q = file
    ? await get({ action: 'query', titles: file, prop: 'imageinfo', iiprop: 'url' })
    : await get({ action: 'query', titles: page, prop: 'pageimages', piprop: 'original', redirects: '1' });
  const p = Object.values(q.query.pages)[0];
  const url = file ? p.imageinfo?.[0]?.url : p.original?.source;
  if (!url) throw new Error(`no image for ${file ?? page}`);
  await new Promise((r) => setTimeout(r, 1000));
  const img = await fetch(url, { headers: { 'User-Agent': UA } });
  if (!img.ok) throw new Error(`${img.status} ${url}`);
  fs.writeFileSync(out, Buffer.from(await img.arrayBuffer()));
  console.log(`saved ${out} ← ${url}`);
}
const png = PNG.sync.read(fs.readFileSync(out));
let x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1;
for (let y = 0; y < png.height; y++) for (let x = 0; x < png.width; x++) if (png.data[(y * png.width + x) * 4 + 3] > 16) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
const w = x1 - x0 + 1, h = y1 - y0 + 1, aspect = w / h, up8 = (n) => Math.ceil(n / 8) * 8;
// The canvas (owner 2026-11-03, after Zulrah takes 1–2 lost a fin): RD draws the boss as big as the canvas and doesn't keep
// the border it is asked for, and every cut so far came from a canvas NARROWER than the render. So:
//  - the room size: the render's aspect fitted into the 92 × 48 content area (roomKit ROOM_BOSS_MAX)
//  - drawn at 2× when that is small (< 3000 px, e.g. a tall boss at 43 × 48) — too few pixels lost the head
//  - 15 % spare room on both axes, rounded UP to 8, the width never narrower than the render's aspect
//  - always 2× and never narrower than 104 (2026-11-05): batches 3–5 were all drawn at 2× (Vorkath at 1× came out small), and
//    the bosses that came out right in one take had ~104 × 112 (K'ril, Duke); the tall ones' narrow canvases (Dharok 48, Dusk
//    72, Sire 80) were cut and squeezed, and the same bosses on 104–128 came out whole (PROMPTS 170, owner: "fucking great")
const room = aspect >= 92 / 48 ? { w: 92, h: 92 / aspect } : { w: 48 * aspect, h: 48 };
const scale = 2;
const ch = Math.min(256, up8(room.h * scale * 1.15)), cw = Math.min(256, Math.max(104, up8(Math.max(room.w * scale * 1.15, ch * aspect))));
console.log(`${png.width} × ${png.height}, subject ${w} × ${h} (aspect ${aspect.toFixed(2)})`);
console.log(`room size ≈ ${Math.round(room.w)} × ${Math.round(room.h)}; RD canvas ${cw} × ${ch} (aspect ${(cw / ch).toFixed(2)}${scale === 2 ? ', drawn at 2×' : ''}, 15 % spare room) — shrink the approved still to fit the room with k_centroid`);
