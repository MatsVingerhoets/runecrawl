// Content-kit gallery images for the /content-kit page: for every content sprite in the manifest
// (content_*, enemy_*, reward_*, ui_marker_*) write client/public/art/content/<name>.png (sprite ×8) and
// <name>-room.png (centred in the reference kit room, ×4). Runs as part of `npm run art:build`.
import fs from 'node:fs';
import { PNG } from 'pngjs';

const OUT = 'client/public/art/content';
const manifest = JSON.parse(fs.readFileSync('art/manifest.json', 'utf8'));
const entries = manifest.entries.filter((e) => /^(content|enemy|reward|ui_marker)_/.test(e.name) && fs.existsSync(`art/gen/${e.file}`));
fs.mkdirSync(OUT, { recursive: true });

// reference room: the first room of the kit contact sheet, sampled back to its 80×80 authored pixels
const sheet = PNG.sync.read(fs.readFileSync('client/public/art/kit-room-combos-x3.png'));
const room = new PNG({ width: 80, height: 80 });
for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) { const s = ((y * 3 + 1) * sheet.width + x * 3 + 1) * 4, d = (y * 80 + x) * 4; for (let k = 0; k < 4; k++) room.data[d + k] = sheet.data[s + k]; }

const scaled = (src, k, bg) => {
  const out = new PNG({ width: src.width * k, height: src.height * k });
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) {
    const s = (((y / k) | 0) * src.width + ((x / k) | 0)) * 4, d = (y * out.width + x) * 4;
    const a = src.data[s + 3];
    for (let i = 0; i < 3; i++) out.data[d + i] = a ? src.data[s + i] : bg[i];
    out.data[d + 3] = a || bg[3];
  }
  return out;
};
const list = [];
for (const e of entries) {
  const sprite = PNG.sync.read(fs.readFileSync(`art/gen/${e.file}`));
  fs.writeFileSync(`${OUT}/${e.name}.png`, PNG.sync.write(scaled(sprite, 8, [0, 0, 0, 0])));
  const scene = new PNG({ width: 80, height: 80 });
  room.data.copy(scene.data);
  // centred on the content slot: the clear centre of the floor (x 16–64 → 40, y 24–60 → 44 authored)
  const ox = 40 - (sprite.width >> 1), oy = 42 - (sprite.height >> 1);
  for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
    const s = (y * sprite.width + x) * 4; if (sprite.data[s + 3] < 128) continue;
    const d = ((oy + y) * 80 + ox + x) * 4; for (let k = 0; k < 3; k++) scene.data[d + k] = sprite.data[s + k];
  }
  fs.writeFileSync(`${OUT}/${e.name}-room.png`, PNG.sync.write(scaled(scene, 4, [0, 0, 0, 255])));
  list.push({ name: e.name, w: sprite.width, h: sprite.height, screenW: e.w, screenH: e.h, note: e.$comment ?? '' });
}
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify(list, null, 2) + '\n');
console.log(`content gallery: ${list.length} sprites → ${OUT}/`);
