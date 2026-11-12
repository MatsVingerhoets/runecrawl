// End-boss size options in the boss room (owner 2026-11-12: "continue with verzik"): each sprite trimmed and stood on the dais
// (BOSS_CONTACT 184, 102 of the 368-px room) in a capture of the empty boss room (/preview?scene=content&noboss), 2×, side by side.
// Usage: node scripts/end-boss-sizes.mjs <empty-room-capture.png> <room x> <room y> <out.png> <sprite.png> [<sprite.png> …]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [cap, rx, ry, out, ...sprites] = process.argv.slice(2);
const src = PNG.sync.read(fs.readFileSync(cap)), R = 368, K = 2, G = 12, CX = 184, CY = 102;
const sheet = new PNG({ width: (R * K + G) * sprites.length + G, height: R * K + 2 * G });
for (let i = 0; i < sheet.data.length; i += 4) sheet.data.set([20, 16, 14, 255], i);
sprites.forEach((file, n) => {
  const room = new PNG({ width: R, height: R }); PNG.bitblt(src, room, +rx, +ry, R, R, 0, 0);
  const s = PNG.sync.read(fs.readFileSync(file)); let x0 = s.width, x1 = -1, y0 = s.height, y1 = -1;
  for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) if (s.data[(y * s.width + x) * 4 + 3] > 40) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const w = x1 - x0 + 1, h = y1 - y0 + 1, dx = CX - Math.floor(w / 2), dy = CY - h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * s.width + x0 + x) * 4, X = dx + x, Y = dy + y; if (s.data[i + 3] > 40 && X >= 0 && Y >= 0 && X < R && Y < R) s.data.copy(room.data, (Y * R + X) * 4, i, i + 4); }
  for (let y = 0; y < R * K; y++) for (let x = 0; x < R * K; x++) room.data.copy(sheet.data, ((G + y) * sheet.width + G + n * (R * K + G) + x) * 4, ((y >> 1) * R + (x >> 1)) * 4, ((y >> 1) * R + (x >> 1)) * 4 + 4);
  console.log(`${file}: ${w} × ${h}, top at y ${dy}`);
});
fs.writeFileSync(out, PNG.sync.write(sheet));
