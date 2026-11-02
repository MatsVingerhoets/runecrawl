// boss-portal-special (owner 2026-11-02: "can you give me a preview of each?"): three MOCK directions for a more special
// boss teleport, drawn with the same loop as the kit portal (scripts/portal-kit.mjs: 32 frames at 16 fps, a 2-s loop, the
// ring floating 0–6 screen px over a fixed floor shadow, authored at ½ and doubled):
//   A  a grander ring — bigger, black stone with gold trim and four gold crown points, purple runes and swirl
//   B  a beam — today's portal with a column of purple light rising from it and sparks drifting up
//   AB A's ring with B's beam (owner: "can you combine a and b?")
//   C  the boss on the ring — today's portal, its rim in the board's boss stone and a small boss face set in at the top
//      (ToA the Warden's mask, CoX Olm, ToB Verzik), three gems at the other points
// Not game art: strips for the preview page only. Usage: node scripts/boss-portal-mocks.mjs →
// client/public/boss-portal/<option>.png (frames left to right) + options.json (frame size, anchor = ring centre at rest).
// node scripts/boss-portal-mocks.mjs game → art/gen/portal_boss_f00…f31.png + portal_boss_shadow_0…6.png: the approved A + B for
// the board, at ½ size (see below).
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { PORTAL } from './portal-kit.mjs';

const FRAMES = 32, LIFT = 3;
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

function layer(S, H) {
  const png = new PNG({ width: S, height: H });
  const put = (x, y, hex, a = 255) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= S || y >= H || a <= 0) return;
    const o = (y * S + x) * 4, [r, g, b] = rgb(hex), k = Math.min(255, a) / 255, ka = png.data[o + 3] / 255;
    const out = k + ka * (1 - k);
    for (const [i, v] of [[0, r], [1, g], [2, b]]) png.data[o + i] = Math.round((v * k + png.data[o + i] * ka * (1 - k)) / out);
    png.data[o + 3] = Math.round(out * 255);
  };
  return { png, put };
}

const OBSIDIAN = { outline: '#120c16', rim: '#2e2636', rimLit: '#4a3e56', rimShade: '#1e1824', gold: '#d6a93a', goldLit: '#f2d27a', goldShade: '#8f6a1f' };
/** C: the ring's stone per board, and the boss face set in at the top (5 × 5, '.' = rim). */
const BOSS = {
  toa: { rim: '#b08a4e', rimLit: '#d4b070', rimShade: '#7a5c30', outline: '#2a1a0c', gem: '#3a6fb0', // the Warden: a gold mask, lapis-striped headdress
    colors: { G: '#e2b84a', g: '#a07a22', B: '#2f5c9e', K: '#1a1208' }, face: ['..BGB..', '.BGGGB.', 'BGKGKGB', 'BGGGGGB', 'BGGgGGB', '.BgggB.', '..BgB..'] },
  cox: { rim: '#5f6e5a', rimLit: '#7f8f78', rimShade: '#434f40', outline: '#141a12', gem: '#9ccf5a', // Olm: a grey-green head, glowing eyes
    colors: { G: '#8a9a6a', g: '#5c6a46', Y: '#d8f070', K: '#1a2012' }, face: ['.GGGGG.', 'GGGGGGG', 'GYYGYYG', 'GGGGGGG', 'gGKKKGg', '.gGGGg.', '..ggg..'] },
  tob: { rim: '#5e3a40', rimLit: '#7e5258', rimShade: '#42262c', outline: '#1a0a0e', gem: '#c0303a', // Verzik: a pale face, red eyes and crown
    colors: { P: '#e8d8d0', p: '#b0a098', R: '#c0303a', K: '#2a1014' }, face: ['R..R..R', 'RPPPPPR', 'PPPPPPP', 'PRRPRRP', 'PPPPPPP', '.PKKKP.', '..ppp..'] },
};

/**
 * One frame of a portal at screen size. cfg: authored canvas S × H, ring centre (CX, REST_Y), radii, palette, extras.
 */
function frame(f, cfg, layers = false) {
  const { S, H, CX, REST_Y, R_OUT, R_IN, pal } = cfg;
  const loop = (f / FRAMES) * 2 * Math.PI, phase = (f / 16) * 2 * Math.PI;
  const liftPx = Math.round(LIFT * 2 * (0.5 - 0.5 * Math.cos(loop)));
  const lift = liftPx / 2;
  const sh = layer(S, H);
  const shY = REST_Y + R_OUT + 0.9, shRx = R_OUT * 0.9 - 0.8 * lift, shRy = 3.3 - 0.3 * lift, shA = 150 - 28 * lift;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const e = ((x - CX) / shRx) ** 2 + ((y - shY) / shRy) ** 2;
    if (e <= 1) sh.put(x, y, pal.contact, Math.round(e < 0.45 ? shA : shA * 0.55));
  }
  const ring = layer(S, H), put = ring.put;
  if (cfg.beam) beam(put, cfg, f);
  const runeAt = (loop / (2 * Math.PI)) * 8;
  for (let y = 0; y < H; y++) for (let x = 0; x < S; x++) {
    const dx = x - CX, dy = y - REST_Y, r = Math.hypot(dx, dy), th = Math.atan2(dy, dx);
    if (r > R_OUT && r <= R_OUT + 2.4) {
      const a = (r <= R_OUT + 1.2 ? 0.55 : 0.25) * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(loop)));
      if (a > 0.08) put(x, y, pal.glow, Math.round(255 * a));
      continue;
    }
    if (r > R_OUT) continue;
    if (r > R_OUT - 0.9 || (r > R_IN && r <= R_IN + 0.7)) { put(x, y, pal.outline); continue; }
    if (r > R_IN) {
      const side = dx + dy;
      put(x, y, side < -3 ? pal.rimLit : side > 3 ? pal.rimShade : pal.rim);
      if (cfg.goldTrim && (r > R_OUT - 1.9 || r <= R_IN + 1.5)) put(x, y, side < -3 ? OBSIDIAN.goldLit : side > 3 ? OBSIDIAN.goldShade : OBSIDIAN.gold);
      const k = Math.round(((th + Math.PI) / (2 * Math.PI)) * 8) % 8;
      const off = Math.abs(th + Math.PI - (k * 2 * Math.PI) / 8);
      const band = cfg.goldTrim ? r > R_IN + 1.6 && r < R_OUT - 2.0 : r > R_IN + 0.8 && r < R_OUT - 1.0;
      if (Math.min(off, 2 * Math.PI - off) * r < 0.75 && band) {
        const m = (((k - runeAt) % 8) + 8) % 8;
        put(x, y, m < 0.5 || m > 7.5 ? pal.runePeak : m > 6.5 ? pal.runeLit : pal.rune);
      }
      continue;
    }
    const arm = 0.5 + 0.5 * Math.sin(2 * th - (1.05 * 8.8 / R_IN) * r + phase);
    const v = arm * 0.66 + (1 - r / R_IN) * 0.5 + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.16;
    const tone = Math.max(0, Math.min(pal.swirl.length - 2, Math.floor(v * (pal.swirl.length - 1))));
    put(x, y, r < 1.3 && f % 16 < 8 ? pal.swirl[5] : pal.swirl[tone]);
  }
  if (cfg.crown) crown(put, cfg, loop);
  if (cfg.boss) bossFace(put, cfg, loop);
  if (layers) return { shadow: sh.png, ring: ring.png, liftPx };
  // double (nearest), the ring layer lifted, over the shadow
  const W2 = S * 2, H2 = H * 2, out = new PNG({ width: W2, height: H2 });
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const o = (y * W2 + x) * 4, s = ((y >> 1) * S + (x >> 1)) * 4;
    const ry = y + liftPx, rs = ry < H2 ? ((ry >> 1) * S + (x >> 1)) * 4 : -1;
    const b = [...sh.png.data.slice(s, s + 4)], t = rs < 0 ? [0, 0, 0, 0] : [...ring.png.data.slice(rs, rs + 4)];
    const ka = t[3] / 255, kb = b[3] / 255, a = ka + kb * (1 - ka);
    for (let i = 0; i < 3; i++) out.data[o + i] = a > 0 ? Math.round((t[i] * ka + b[i] * kb * (1 - ka)) / a) : 0;
    out.data[o + 3] = Math.round(a * 255);
  }
  return out;
}

/** A: four gold crown points standing out of the rim (N, E, S, W), the north one tallest; a glint runs over them. */
function crown(put, { CX, REST_Y, R_OUT }, loop) {
  for (const [i, th] of [-Math.PI / 2, 0, Math.PI / 2, Math.PI].entries()) {
    const len = i === 0 ? 4.5 : 3, base = 2.2;
    const ux = Math.cos(th), uy = Math.sin(th), vx = -uy, vy = ux;
    const glint = Math.abs(((loop / (2 * Math.PI)) * 4 - i + 4) % 4) < 0.5;
    for (let t = -0.5; t <= len; t += 0.25) for (let s = -base; s <= base; s += 0.25) {
      const half = base * (1 - Math.max(0, t) / len);
      if (Math.abs(s) > half + 0.6) continue;
      const edge = Math.abs(s) > half - 0.4 || t > len - 0.6;
      const lit = s * (vx + vy) < 0; // upper-left side lit
      put(CX + ux * (R_OUT - 0.5 + t) + vx * s, REST_Y + uy * (R_OUT - 0.5 + t) + vy * s, edge ? OBSIDIAN.outline : glint ? '#fff2c0' : lit ? OBSIDIAN.goldLit : OBSIDIAN.gold);
    }
  }
}

/** B: a column of purple light rising from the swirl, bands of brighter light running up it, sparks drifting up. */
function beam(put, cfg, f) {
  const { CX, REST_Y, R_IN } = cfg;
  const top = cfg.beamTop ?? 1, from = REST_Y - R_IN, len = from - top;
  for (let y = top; y < REST_Y; y++) {
    const u = Math.max(0, (from - y) / len); // 0 at the ring's top edge, 1 at the top
    const half = R_IN * (0.95 - 0.3 * u) + 2;
    const band = 0.5 + 0.5 * Math.sin(((y + (f / FRAMES) * 16) / 16) * 2 * Math.PI * 2); // two bands, one loop per 2 s
    for (let x = Math.floor(CX - half); x <= Math.ceil(CX + half); x++) {
      const d = Math.abs(x - CX) / half;
      if (d > 1) continue;
      const core = d < 0.3;
      const a = (1 - u) ** 0.9 * (core ? 0.9 : d < 0.65 ? 0.7 : 0.45) * (0.7 + 0.3 * band) + (BAYER[(y % 4) * 4 + (x % 4)] - 0.5) * 0.15;
      if (a > 0.08) put(x, y, core ? (band > 0.6 ? '#f2b8f0' : '#d070d8') : d < 0.65 ? '#a848c0' : '#6a2496', Math.round(255 * Math.min(1, a)));
    }
  }
  for (let i = 0; i < 10; i++) { // sparks: each rises the column once per loop, staggered
    const t = (f / FRAMES + i / 10) % 1;
    const x = CX + Math.round(Math.sin(i * 2.4) * R_IN * 0.55 + Math.sin(t * 6.28 + i) * 0.8);
    const y = REST_Y - 2 - t * (len - 2);
    put(x, y, '#fff4ff', Math.round(255 * Math.min(1, (1 - t) * 1.3)));
  }
}

/** C: the boss face set into the top of the rim on a dark plate, three gems at the other points. */
function bossFace(put, { CX, REST_Y, R_OUT, R_IN, boss }, loop) {
  const rm = (R_OUT + R_IN) / 2;
  const fx = Math.round(CX) - 3, fy = Math.round(REST_Y - rm) - 4;
  for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) put(fx + x, fy + y, boss.outline);
  boss.face.forEach((row, y) => [...row].forEach((c, x) => put(fx + x, fy + y, c === '.' ? boss.rimShade : boss.colors[c])));
  const pulse = 0.6 + 0.4 * Math.sin(loop);
  for (const th of [0, Math.PI / 2, Math.PI]) {
    const gx = CX + Math.cos(th) * rm, gy = REST_Y + Math.sin(th) * rm;
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) put(Math.floor(gx - 0.5) + dx, Math.floor(gy - 0.5) + dy, boss.outline);
    put(Math.floor(gx - 0.5), Math.floor(gy - 0.5), boss.gem, Math.round(255 * pulse));
  }
}

const KIT = { S: 28, H: 34, CX: 13.5, REST_Y: 16.5, R_OUT: 11.6, R_IN: 8.8 };
const OPTIONS = {
  current: { ...KIT, pal: PORTAL },
  a: { S: 40, H: 44, CX: 19.5, REST_Y: 22.5, R_OUT: 14.5, R_IN: 9.6, pal: { ...PORTAL, ...OBSIDIAN }, goldTrim: true, crown: true },
  b: { ...KIT, H: 50, REST_Y: 32.5, pal: PORTAL, beam: true },
  ab: { S: 40, H: 56, CX: 19.5, REST_Y: 34.5, R_OUT: 14.5, R_IN: 9.6, pal: { ...PORTAL, ...OBSIDIAN }, goldTrim: true, crown: true, beam: true }, // owner 2026-11-02: "can you combine a and b?"
  ...Object.fromEntries(Object.entries(BOSS).map(([t, boss]) => [`c-${t}`, { ...KIT, S: 30, CX: 14.5, H: 38, REST_Y: 20.5, pal: { ...PORTAL, rim: boss.rim, rimLit: boss.rimLit, rimShade: boss.rimShade, outline: boss.outline }, boss }])),
};

if (process.argv[2] === 'game') {
  // owner 2026-11-02: "the A+B looks fucking sick" → the boss teleport on the board. The frames are stored at the authored ½
  // size as two layers, the board doubles them and floats the ring in whole screen px over its shadow (roomKit BOSS_PORTAL),
  // so the result is these mocks pixel for pixel at a quarter of the atlas space: portal_boss_f00…f31 = ring + beam, unlifted;
  // portal_boss_shadow_0…6 = the floor shadow at each lift (screen px). The top 6 rows of the mock's canvas are cut (the beam
  // ends at the room's top edge at rest, as on the preview page).
  const cfg = OPTIONS.ab, CROP = 6; // render the mock's canvas exactly (its dither and light bands follow the row), then drop the top rows
  const crop = (png) => {
    const out = new PNG({ width: png.width, height: png.height - CROP });
    png.data.copy(out.data, 0, CROP * png.width * 4);
    return out;
  };
  fs.mkdirSync('art/gen', { recursive: true });
  const shadows = new Map();
  for (let f = 0; f < FRAMES; f++) {
    const { shadow, ring, liftPx } = frame(f, cfg, true);
    fs.writeFileSync(`art/gen/portal_boss_f${String(f).padStart(2, '0')}.png`, PNG.sync.write(crop(ring)));
    if (!shadows.has(liftPx)) shadows.set(liftPx, crop(shadow));
  }
  for (const [k, png] of shadows) fs.writeFileSync(`art/gen/portal_boss_shadow_${k}.png`, PNG.sync.write(png));
  console.log(`wrote portal_boss_f00…f${FRAMES - 1} + shadow_${[...shadows.keys()].sort().join('/')} (${cfg.S}×${cfg.H - CROP} authored, ring centre at rest ${cfg.CX}, ${cfg.REST_Y - CROP})`);
  process.exit(0);
}
const dir = 'client/public/boss-portal';
fs.mkdirSync(dir, { recursive: true });
const meta = {};
for (const [name, cfg] of Object.entries(OPTIONS)) {
  const w = cfg.S * 2, h = cfg.H * 2, strip = new PNG({ width: w * FRAMES, height: h });
  for (let f = 0; f < FRAMES; f++) {
    const fr = frame(f, cfg);
    for (let y = 0; y < h; y++) fr.data.copy(strip.data, (y * strip.width + f * w) * 4, y * w * 4, (y + 1) * w * 4);
  }
  fs.writeFileSync(`${dir}/${name}.png`, PNG.sync.write(strip));
  meta[name] = { w, h, frames: FRAMES, fps: 16, anchor: { x: cfg.CX * 2 + 1, y: cfg.REST_Y * 2 + 1 } };
}
fs.writeFileSync(`${dir}/options.json`, JSON.stringify(meta, null, 1));
console.log(`wrote ${Object.keys(meta).join(', ')} → ${dir}/`);
