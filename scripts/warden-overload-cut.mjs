// board-hd-08 item 3, the Warden's defeat (owner 2026-10-29: "nr2 is sick, i do think it should be a bit more dramatic tho"
// → the drama mock, "i think it looks really good"): RD destroy take "core overload" (PROMPTS row 105) cut into its 12
// frames, 128 × 128, the sprite at (20, 12) as in warden-destroy-in.png. Frame 0 is RD's redraw of the still, 1 px low;
// it is swapped for the input itself so the breathing Warden hands over without a jump. The last frame stays as the
// remains: only its rubble pile is kept — RD left a red shard + a few specks in mid-air there, frozen for good on the
// board. The rest are RD's own pixels.
// → art/gen/boss_warden_02_die_f0…f11. node scripts/warden-overload-cut.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const DIR = 'art/gen/candidates/warden/', S = 128;
const sheet = PNG.sync.read(fs.readFileSync(DIR + 'warden-destroy-overload-0.png'));
const input = PNG.sync.read(fs.readFileSync(DIR + 'warden-destroy-in.png'));
for (let f = 0; f < 12; f++) {
  const o = new PNG({ width: S, height: S }), ox = (f % 4) * S, oy = Math.floor(f / 4) * S;
  for (let y = 0; y < S; y++)
    for (let x = 0; x < S; x++) {
      const i = f === 0 ? (y * S + x) * 4 : ((oy + y) * sheet.width + ox + x) * 4, src = f === 0 ? input : sheet;
      if (src.data[i + 3] > 127) o.data.set([...src.data.slice(i, i + 3), 255], (y * S + x) * 4);
    }
  if (f === 11) keepLargest(o);
  fs.writeFileSync(`art/gen/boss_warden_02_die_f${f}.png`, PNG.sync.write(o));
}
/** Clear everything but the largest 8-connected opaque component. */
function keepLargest(png) {
  const seen = new Uint8Array(S * S), comps = [];
  for (let k = 0; k < S * S; k++) {
    if (seen[k] || !png.data[k * 4 + 3]) continue;
    const stack = [k], c = [];
    seen[k] = 1;
    while (stack.length) {
      const q = stack.pop(), qx = q % S, qy = Math.floor(q / S);
      c.push(q);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = qx + dx, ny = qy + dy, n = ny * S + nx;
          if (nx >= 0 && ny >= 0 && nx < S && ny < S && !seen[n] && png.data[n * 4 + 3]) { seen[n] = 1; stack.push(n); }
        }
    }
    comps.push(c);
  }
  comps.sort((a, b) => b.length - a.length);
  for (const c of comps.slice(1)) for (const q of c) png.data.fill(0, q * 4, q * 4 + 4);
}
console.log('12 frames → art/gen/boss_warden_02_die_f0…f11.png');
