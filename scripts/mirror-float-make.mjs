// sys-15: the Mirror Charm that floats around a hero holding one — the item's own icon (48 px) at half size, so it is
// hand-mirror sized next to a hero. Each 2×2 block becomes its most common opaque colour (darkest on a tie, which keeps
// the outline whole); blocks with fewer than two opaque pixels are clear.
// usage: node scripts/mirror-float-make.mjs  → client/src/game/fx/mirror_float_01.png (24 × 24)
import fs from 'node:fs';
import { PNG } from 'pngjs';
const p = PNG.sync.read(fs.readFileSync('client/public/art/ui/ui_item_mirror_charm_01.png')), n = p.width / 2, o = new PNG({ width: n, height: n });
const sum = (k) => k.split(',').slice(0, 3).reduce((s, v) => s + +v, 0);
for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
  const m = new Map();
  for (let d = 0; d < 4; d++) { const i = ((y * 2 + (d >> 1)) * p.width + x * 2 + (d & 1)) * 4; if (p.data[i + 3] > 127) { const k = [...p.data.subarray(i, i + 4)].join(); m.set(k, (m.get(k) ?? 0) + 1); } }
  if ([...m.values()].reduce((s, v) => s + v, 0) < 2) continue;
  o.data.set([...m].sort((a, b) => b[1] - a[1] || sum(a[0]) - sum(b[0]))[0][0].split(',').map(Number), (y * n + x) * 4);
}
fs.writeFileSync('client/src/game/fx/mirror_float_01.png', PNG.sync.write(o));
console.log('mirror_float_01.png', n, n);
