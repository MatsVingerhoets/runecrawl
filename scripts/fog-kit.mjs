// Fog of war ticket 2: seamless pixel-art tomb-mist textures for the cloud layers (art/FOG-OF-WAR.md).
// Three authored tiles (128 / 192 / 96 px) from periodic value noise (tileable by construction), quantised to the charcoal /
// dusty-brown tomb tones with hard alpha (no smooth smoke): back = dense, middle = medium, front = sparse cloud
// tops. Authored copies go to art/gen/ (for the record + content-check); ×2 nearest copies to client/public/fog/,
// which the renderer loads as TilingSprite textures.
// Usage: node scripts/fog-kit.mjs
import fs from 'node:fs';
import { PNG } from 'pngjs';

const TONES = ['#1e1712', '#241c15', '#2b2219', '#33291f', '#3a3026']; // darkest → lightest mist, small steps (soft, never blotchy)
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const rnd = (seed) => () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; };
const smooth = (t) => t * t * (3 - 2 * t);

/** Periodic value noise on an n×n lattice over an N×N tile (n divides N), so the tile wraps. */
function lattice(N, n, r) { const g = []; for (let i = 0; i < n * n; i++) g.push(r()); return (x, y) => {
  const fx = (x / N) * n, fy = (y / N) * n; const x0 = Math.floor(fx), y0 = Math.floor(fy); const tx = smooth(fx - x0), ty = smooth(fy - y0);
  const v = (i, j) => g[((j % n) + n) % n * n + ((i % n) + n) % n];
  return (v(x0, y0) * (1 - tx) + v(x0 + 1, y0) * tx) * (1 - ty) + (v(x0, y0 + 1) * (1 - tx) + v(x0 + 1, y0 + 1) * tx) * ty; }; }

/** One mist tile: N×N authored, rolling shapes ~N/4 wide, a little detail, quantised with hard alpha. */
function mist(N, seed, { density, lightBias, tones }) {
  const r = rnd(seed);
  const o1 = lattice(N, N / 32, r), o2 = lattice(N, N / 16, r); // big rolling shapes + soft detail (no fine grain)
  const png = new PNG({ width: N, height: N });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = o1(x, y) * 0.7 + o2(x, y) * 0.3; // 0..1, centred ~0.5
    const o = (y * N + x) * 4;
    if (v < 1 - density) { png.data[o + 3] = 0; continue; } // a hole: the layer below shows through
    const t = Math.min(tones - 1, Math.floor(((v - (1 - density)) / density) * tones)) + lightBias;
    const [R, G, B] = rgb(TONES[Math.min(TONES.length - 1, t)]);
    png.data[o] = R; png.data[o + 1] = G; png.data[o + 2] = B; png.data[o + 3] = 255;
  }
  return png;
}
const up2 = (p) => { const o = new PNG({ width: p.width * 2, height: p.height * 2 }); for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const s = ((y >> 1) * p.width + (x >> 1)) * 4, d = (y * o.width + x) * 4; for (let k = 0; k < 4; k++) o.data[d + k] = p.data[s + k]; } return o; };

// three tile sizes that share no period (256 / 384 / 192 screen px), so the stacked pattern repeats only every ~4600 px
const layers = [
  ['fog_mist_01', mist(128, 101, { density: 0.7, lightBias: 0, tones: 2 })], // back: dense, two dark tones
  ['fog_mist_02', mist(192, 202, { density: 0.55, lightBias: 1, tones: 2 })], // middle: holes, a step lighter
  ['fog_mist_03', mist(96, 303, { density: 0.35, lightBias: 2, tones: 2 })], // front: sparse cloud tops, lightest
];
for (const [name, png] of layers) {
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png));
  fs.writeFileSync(`client/public/fog/${name}.png`, PNG.sync.write(up2(png)));
  let opaque = 0; for (let i = 3; i < png.data.length; i += 4) if (png.data[i]) opaque++;
  console.log('wrote', name, png.width, `${Math.round((opaque / (png.width * png.height)) * 100)}% opaque`);
}
