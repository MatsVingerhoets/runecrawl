// Awowogei (team-characters-roster): after the still's hat is stamped into every frame, bits of the "second tail" RD grew
// out of the hat band are left floating beside the hat. Every opaque piece not connected (8-way) to the frame's main
// figure is cleared; nothing is redrawn.
// TEAL=1 also gives RD's teal specks (blue > red + 15) their neighbours' most common colour (transparent at the edge);
// PURPLE=1 does the same for RD's magenta/purple artefacts (blue > green + 25 and red > green + 15 — Sir Amik's walk).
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
if (process.env.TEAL || process.env.PURPLE) {
  const W = a.width, fixes = [];
  const teal = (i) => a.data[i + 3] && (process.env.PURPLE ? a.data[i + 2] > a.data[i + 1] + 25 && a.data[i] > a.data[i + 1] + 15 : a.data[i + 2] > a.data[i] + 15);
  for (let y = 0; y < a.height; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4; if (!teal(i)) continue;
    const c = new Map();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= W || ny >= a.height || (nx >> 6) !== (x >> 6) || (ny >> 6) !== (y >> 6)) continue;
      const j = (ny * W + nx) * 4; if (teal(j)) continue;
      const k = a.data[j + 3] ? a.data.slice(j, j + 4).join(',') : '0,0,0,0'; c.set(k, (c.get(k) || 0) + 1);
    }
    const best = [...c].sort((p, q) => q[1] - p[1])[0][0]; a.data.set(best.split(',').map(Number), i);
    fixes.push(`${x % F},${y % F} f${(y >> 6) * (W / F) + (x >> 6)}→${best}`);
  }
  console.log('teal', fixes.length, fixes.join(' | '));
}
fs.writeFileSync(out, PNG.sync.write(a));
