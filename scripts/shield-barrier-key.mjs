// sys-15: turns Retro Diffusion's Shield barrier (drawn on black) into see-through glass for the board. Black is not cut
// out but read as "no light": each pixel's alpha is its brightness, its colour the same hue at full strength, so the
// bright rim stays solid and the dark centre becomes a faint blue tint the hero shows through. No pixel is moved.
// `floor` (owner 2026-11-20: "missing a lot of details"): brightness at or under it is fully clear, the rest is stretched
// over the whole range, so RD's cracks and lighter bands stand out from the dark fill instead of all being one faint tint.
// usage: node scripts/shield-barrier-key.mjs <in.png> <out.png> [gamma=1.3] [floor=0]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, gamma = '1.3', floor = '0'] = process.argv.slice(2);
const p = PNG.sync.read(fs.readFileSync(src));
for (let i = 0; i < p.data.length; i += 4) {
  const [r, g, b] = [p.data[i], p.data[i + 1], p.data[i + 2]], m = Math.max(r, g, b);
  if (m < 12) { p.data[i + 3] = 0; continue; }
  const a = Math.pow(Math.max(0, m - Number(floor)) / (255 - Number(floor)), Number(gamma));
  p.data[i] = Math.min(255, Math.round((r / m) * 255)); p.data[i + 1] = Math.min(255, Math.round((g / m) * 255)); p.data[i + 2] = Math.min(255, Math.round((b / m) * 255));
  p.data[i + 3] = Math.round(a * 255);
}
fs.writeFileSync(out, PNG.sync.write(p));
console.log(out, p.width, p.height);
