// usage: node scripts/verzik-bat-draw.mjs <out-prefix> — Verzik's small bat, drawn by hand rules: a text-map head/body + wings as pixel polygons in N flap poses. Writes <prefix>-f<i>.png (1×, 112×96) and <prefix>-sheet8.png (8× strip).
import fs from 'node:fs'; import { PNG } from 'pngjs';
const out = process.argv[2]; const W = 112, H = 96, CX = 56, N = +(process.env.N || 6);
const C = { K: [0, 0, 0], d: [74, 35, 92], D: [91, 44, 109], M: [113, 61, 132], P: [137, 76, 159], S: [42, 36, 44], A: [67, 61, 62], G: [67, 61, 70], g: [42, 36, 44], L: [107, 91, 140], h: [169, 157, 183], f: [186, 174, 199], s: [125, 117, 150], Y: [247, 223, 2], c: [148, 148, 77], R: [255, 48, 64], W: [240, 236, 220] }; // Verzik's own colours (verzik46-rd-still.png)
// right half incl. centre column (col 0 = centre); mirrored. Head + body.
const BODY = [
  '......G...',
  '.....GGG..',
  '....GPPG..',
  '...GGPPGG.',
  'YGGGGPGGG.',
  'YYGGGGGGG.',
  'fYfffsGGGG',
  'ffffffsGGG',
  'ffKKKKsGGG',
  'fffRRRKsGG',
  'fRRRRsssGG',
  'ffffsssGG.',
  'ffffssGGG.',
  'Kfffsssg..',
  'fffsssGg..',
  'KKKKssGg..',
  'fWWssGg...',
  'sWsGGg....',
  'hhGGGg....',
  'hhhLGGg...',
  'hhhhLGGg..',
  'LhhhLLGg..',
  'LLhLLGGg..',
  'LLLLLGGg..',
  'LLLLGGGg..',
  'LLLGGGGg..',
  'LLGGGGg...',
  'LGGGGGg...',
  'LGGGGg....',
  'GGGGGg....',
  'GGGGg.....',
  'GGGg......',
  '.cGc......',
  '.c.c......',
];
const BY = 28; // body top row
const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, yi] = p[i], [xj, yj] = p[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const line = (g, a, b, ch) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) | 0; for (let i = 0; i <= n; i++) { const x = Math.round(a[0] + (b[0] - a[0]) * i / (n || 1)), y = Math.round(a[1] + (b[1] - a[1]) * i / (n || 1)); if (g[y]?.[x] !== undefined && g[y][x] !== '.') g[y][x] = ch; } };
function frame(t) { // t: -1 wings down … +1 wings up
  const g = Array.from({ length: H }, () => Array(W).fill('.'));
  const S = [6, BY + 20], hip = [4, BY + 30];
  const a1 = t * 0.75 + 0.1, a2 = t * 0.6 - 0.15;
  const wr = [S[0] + 17 * Math.cos(a1), S[1] - 17 * Math.sin(a1) - 1];
  const tip = [wr[0] + 22 * Math.cos(a2), wr[1] - 19 * Math.sin(a2) + 3];
  const e = (k) => [tip[0] + (hip[0] - tip[0]) * k, tip[1] + (hip[1] - tip[1]) * k + (10 - 3 * t) * Math.sin(Math.PI * k)];
  const pts = [e(0.25), e(0.5), e(0.75)];
  const scal = (a, b) => { const o = []; for (let i = 1; i < 8; i++) { const k = i / 8; o.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - 3 * Math.sin(Math.PI * k)]); } return o; };
  const poly = [S, wr, tip, ...scal(tip, pts[0]), pts[0], ...scal(pts[0], pts[1]), pts[1], ...scal(pts[1], pts[2]), pts[2], ...scal(pts[2], hip), hip];
  for (const s of [1, -1]) {
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const lx = (x - CX) * s; if (inPoly(lx + 0.01, y + 0.01, poly)) g[y][x] = 'D'; }
    const m = (p) => [CX + Math.round(p[0]) * s, Math.round(p[1])];
    // shading: a light band under the arm, a dark rim along the torn edge, a lit fold beside each finger
    const own = (x) => (x - CX) * s > 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === 'D' && own(x)) { if (g[y - 1]?.[x] === '.' || g[y - 2]?.[x] === '.' || g[y - 3]?.[x] === '.') g[y][x] = 'M'; else if (g[y + 1]?.[x] === '.' || g[y + 2]?.[x] === '.') g[y][x] = 'd'; }
    for (const q of pts) { line(g, m([wr[0] + 1, wr[1]]), m([q[0] + 1.6, q[1] - 1]), 'M'); line(g, m(wr), m(q), 'S'); }
    line(g, m(S), m(wr), 'A'); line(g, m([S[0], S[1] + 1]), m([wr[0], wr[1] + 1]), 'S'); line(g, m(wr), m(tip), 'A');
    const w = m(wr); for (const dy of [-1, -2, -3]) if (g[w[1] + dy]) g[w[1] + dy][w[0] + (dy === -3 ? s : 0)] = 'c';
  }
  BODY.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '.') return; g[BY + y][CX + x] = ch; g[BY + y][CX - x] = ch; }));
  // outline
  const o = g.map((r) => r.slice());
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (g[y][x] === '.' && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy]?.[x + dx] && g[y + dy][x + dx] !== '.')) o[y][x] = 'K';
  return o;
}
const png = (g, s) => { const p = new PNG({ width: W * s, height: H * s }); g.forEach((r, y) => r.forEach((ch, x) => { if (ch === '.') return; const c = C[ch]; for (let yy = 0; yy < s; yy++) for (let xx = 0; xx < s; xx++) { const i = ((y * s + yy) * W * s + x * s + xx) * 4; p.data.set([...c, 255], i); } })); return p; };
const ts = Array.from({ length: N }, (_, i) => Math.cos(i / N * 2 * Math.PI));
const sheet = new PNG({ width: W * 8 * N, height: H * 8 }); for (let i = 0; i < sheet.data.length; i += 4) sheet.data.set([52, 30, 44, 255], i);
ts.forEach((t, i) => { const g = frame(t); fs.writeFileSync(`${out}-f${i}.png`, PNG.sync.write(png(g, 1))); const b = png(g, 8); for (let y = 0; y < b.height; y++) for (let x = 0; x < b.width; x++) { const a = (y * b.width + x) * 4; if (b.data[a + 3]) sheet.data.set(b.data.subarray(a, a + 4), (y * sheet.width + i * W * 8 + x) * 4); } });
fs.writeFileSync(`${out}-sheet8.png`, PNG.sync.write(sheet));
const s1 = new PNG({ width: W * N, height: H }); ts.forEach((t, i) => { const b = png(frame(t), 1); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const a = (y * W + x) * 4; s1.data.set(b.data.subarray(a, a + 4), (y * s1.width + i * W + x) * 4); } });
fs.writeFileSync(`${out}-sheet.png`, PNG.sync.write(s1));
