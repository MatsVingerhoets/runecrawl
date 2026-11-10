// task-pool-04 (owner 2026-11-10: "i want to try nr 4" — one neutral purple subject for every multi-raid room instead of the
// raids' own chests): a scripted pillar of purple loot light. A stepped pool on the floor, a column of light in three bands
// that fades upward in steps (never a smooth gradient), light streaks and motes rising inside it. 12 frames = one loop at
// 6 fps; everything that moves travels a whole number of its own spacing per loop, so the loop is seamless.
// Optional subject standing in the light (a board atlas frame, e.g. content_chest_05): drawn over the column, under the motes.
// Usage: node scripts/raid-purple-light.mjs <out-sheet.png> [atlas frame]   → a strip of 12 frames, 44 × 63 each
import fs from 'node:fs';
import { PNG } from 'pngjs';

const [out, subject] = process.argv.slice(2);
const N = 12, W = 44, H = 63, CX = 21.5, FLOOR = 54; // FLOOR = the pool's centre row = the contact line
const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const DEEP = hex('7b2cbf'), MID = hex('9d4edd'), LIGHT = hex('c77dff'), PALE = hex('f0d9ff');

let sub = null;
if (subject) {
  const atlas = PNG.sync.read(fs.readFileSync('client/public/tiles/runecrawl-32.png'));
  const f = JSON.parse(fs.readFileSync('client/public/tiles/runecrawl-32.json', 'utf8')).frames[subject].frame;
  sub = { atlas, f, x: Math.round(CX + 0.5 - f.w / 2), y: FLOOR + 3 - f.h };
}

const sheet = new PNG({ width: W * N, height: H });
for (let fr = 0; fr < N; fr++) {
  const pulse = 0.5 + 0.5 * Math.sin((fr / N) * Math.PI * 2);
  const px = new Float32Array(W * H * 4); // straight alpha, 0–1
  const over = (x, y, [r, g, b], a) => {
    if (x < 0 || y < 0 || x >= W || y >= H || a <= 0) return;
    const i = (y * W + x) * 4, a0 = px[i + 3], na = a + a0 * (1 - a);
    for (let c = 0; c < 3; c++) px[i + c] = ([r, g, b][c] * a + px[i + c] * a0 * (1 - a)) / na;
    px[i + 3] = na;
  };
  // the pool on the floor: four stepped rings, breathing a little with the pulse
  const k = 0.82 + 0.18 * pulse;
  for (let y = FLOOR - 8; y <= FLOOR + 8; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot((x - CX) / 20, (y - FLOOR) / 7);
    if (d <= 1) over(x, y, DEEP, 0.34 * k);
    if (d <= 0.74) over(x, y, MID, 0.4 * k);
    if (d <= 0.48) over(x, y, LIGHT, 0.5 * k);
    if (d <= 0.22) over(x, y, PALE, 0.6 * k);
  }
  // the column: three bands, a rounded foot on the pool, fading upward in five steps
  const fade = (y) => { const h = (FLOOR - y) / FLOOR; return h < 0.4 ? 1 : h < 0.56 ? 0.78 : h < 0.72 ? 0.55 : h < 0.86 ? 0.34 : 0.16; };
  const column = (x, y, half) => Math.abs(x - CX) <= half && y <= FLOOR + 2.5 * Math.sqrt(Math.max(0, 1 - ((x - CX) / half) ** 2));
  for (let y = 0; y <= FLOOR + 3; y++) for (let x = 0; x < W; x++) {
    const a = fade(y) * (0.88 + 0.12 * pulse);
    if (column(x, y, 10)) over(x, y, MID, 0.36 * a);
    if (column(x, y, 6.5)) over(x, y, LIGHT, 0.44 * a);
    if (column(x, y, 2.5)) over(x, y, PALE, 0.62 * a);
  }
  // streaks: brighter stretches sliding up three columns, 2 px a frame over a 24-px period
  for (const [sx, off] of [[14, 0], [26, 9], [30, 17]]) for (let y = 0; y <= FLOOR - 2; y++) if ((((y + fr * 2 + off) % 24) + 24) % 24 < 7) over(sx, y, PALE, 0.3 * fade(y));
  if (sub) for (let y = 0; y < sub.f.h; y++) for (let x = 0; x < sub.f.w; x++) {
    const s = ((sub.f.y + y) * sub.atlas.width + sub.f.x + x) * 4;
    if (sub.atlas.data[s + 3]) over(sub.x + x, sub.y + y, [sub.atlas.data[s], sub.atlas.data[s + 1], sub.atlas.data[s + 2]], sub.atlas.data[s + 3] / 255);
  }
  // motes: three tracks rising 1–2 px a frame, swaying with their height (so the sway loops too); big low down, single px high up
  for (const [mx, spacing, speed, off, ph] of [[13, 24, 2, 0, 0], [22, 12, 1, 5, 2], [31, 24, 2, 13, 4]]) for (let m = 0; m * spacing < FLOOR; m++) {
    const rise = (m * spacing + off + fr * speed) % (Math.ceil(FLOOR / spacing) * spacing), y = FLOOR - 3 - rise;
    if (y < 2) continue;
    const x = mx + Math.round(Math.sin(rise / 8 + ph) * 1.6), a = fade(y);
    over(x, y, PALE, Math.min(1, 0.95 * a + 0.1));
    if (a > 0.6) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) over(x + dx, y + dy, LIGHT, 0.55 * a);
  }
  for (let i = 0; i < W * H; i++) {
    const o = (Math.floor(i / W) * sheet.width + fr * W + (i % W)) * 4;
    for (let c = 0; c < 3; c++) sheet.data[o + c] = Math.round(px[i * 4 + c]);
    sheet.data[o + 3] = Math.round(px[i * 4 + 3] * 255);
  }
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log(`${out}: ${N} frames of ${W} × ${H}, contact row ${FLOOR}`);
