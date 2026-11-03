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
const w = x1 - x0 + 1, h = y1 - y0 + 1, aspect = w / h, r8 = (n) => Math.max(16, Math.round(n / 8) * 8);
// the room's content area is 92 × 48 (roomKit ROOM_BOSS_MAX); RD fills the canvas and leaves a thin border
const canvas = aspect >= 92 / 48 ? { w: 96, h: r8(96 / aspect) } : { w: r8(48 * aspect), h: 48 };
console.log(`${png.width} × ${png.height}, subject ${w} × ${h} (aspect ${aspect.toFixed(2)}) → RD canvas ${canvas.w} × ${canvas.h}`);
