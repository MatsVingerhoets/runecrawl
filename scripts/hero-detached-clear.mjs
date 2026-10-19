// Awowogei (team-characters-roster): after the still's hat is stamped into every frame, bits of the "second tail" RD grew
// out of the hat band are left floating beside the hat. Every opaque piece not connected (8-way) to the frame's main
// figure is cleared; nothing is redrawn.
// Usage: node scripts/hero-detached-clear.mjs <sheet> <out> [maxPieceSize=60]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out, maxArg = '60'] = process.argv.slice(2);
const F = 64, a = PNG.sync.read(fs.readFileSync(src)), max = Number(maxArg);
const px = (f, x, y) => ((Math.floor(f / 4) * F + y) * a.width + (f % 4) * F + x) * 4;
for (let f = 0; f < a.width / F * (a.height / F); f++) {
  const seen = new Uint8Array(F * F), pieces = [];
  for (let y = 0; y < F; y++) for (let x = 0; x < F; x++) {
    if (seen[y * F + x] || !a.data[px(f, x, y) + 3]) continue;
    const piece = [], stack = [[x, y]]; seen[y * F + x] = 1;
    while (stack.length) {
      const [cx, cy] = stack.pop(); piece.push([cx, cy]);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= F || ny >= F || seen[ny * F + nx] || !a.data[px(f, nx, ny) + 3]) continue;
        seen[ny * F + nx] = 1; stack.push([nx, ny]);
      }
    }
    pieces.push(piece);
  }
  pieces.sort((p, q) => q.length - p.length);
  const cleared = pieces.slice(1).filter((p) => p.length <= max);
  for (const p of cleared) for (const [x, y] of p) a.data[px(f, x, y) + 3] = 0;
  console.log('frame', f, 'pieces', pieces.map((p) => p.length).join(' '), '→ cleared', cleared.length);
}
fs.writeFileSync(out, PNG.sync.write(a));
