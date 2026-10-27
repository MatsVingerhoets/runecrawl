// board-hd-06 entrance mock (owner 2026-10-25, option 1: a daylight shaft from a hole in the ceiling + a rope): node scripts/entrance-mock.mjs <room-1x.png> <out-4x.png> [a|b|c] — room from `npx tsx scripts/room-shot.ts empty sewers-0-0 <png> 1 1`
// entrance mock: daylight shaft + floor patch + hanging rope with a coil, over an empty start room (1×), saved at 4×
import fs from 'node:fs'; import { PNG } from '/home/developer/runecrawl/node_modules/pngjs/lib/png.js';
const [,, base, out, variant = 'a'] = process.argv;
const b = PNG.sync.read(fs.readFileSync(base)); const W = b.width;
const mix = (x, y, col, a) => { if (x < 0 || y < 0 || x >= W || y >= b.height) return; const i = (y * W + x) * 4; for (let c = 0; c < 3; c++) b.data[i + c] = Math.round(b.data[i + c] * (1 - a) + ((col >> (16 - 8 * c)) & 255) * a); };
const set = (x, y, col) => mix(x, y, col, 1);
const light = (x, y, col, a) => { if (x < 0 || y < 0 || x >= W || y >= b.height) return; const i = (y * W + x) * 4; for (let c = 0; c < 3; c++) { const v = b.data[i + c] / 255, l = (((col >> (16 - 8 * c)) & 255) / 255) * a; b.data[i + c] = Math.round(255 * (1 - (1 - v) * (1 - l))); } }; // screen: brightens, never greys
if (variant === 'f') { // the RD concept's look (PROMPTS row 75): a cone of light widening to an oval patch, the rope cut out of the concept, all lifted clear of the hero
  const G = process.env.G === '1', LIGHT = +(process.env.LIGHT ?? 1), LIFT = +(process.env.LIFT ?? 27), SUNF = G ? 0xffc077 : 0xffc870, PX = +(process.env.PX ?? 82), PY = 115 - LIFT + +(process.env.PYOFF ?? 0), PRX = +(process.env.PRX ?? 44), PRY = +(process.env.PRY ?? 15), CTOP = +(process.env.CTOP ?? 22); // K: the owner's dimmer on the concept's strength (G)
  const screen = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= b.height) return; const i = (y * W + x) * 4; for (let k = 0; k < 3; k++) { const v = b.data[i + k] / 255, l = (((SUNF >> (16 - 8 * k)) & 255) / 255) * a * (G ? 0.65 * +(process.env.K ?? 1) : 1); b.data[i + k] = Math.round(255 * (1 - (1 - v) * (1 - l))); } };
  const topY = PY - PRY + 2;
  for (let y = 0; y < PY; y++) { // the cone: half-width 22 at the top to PRX at the patch; a core and a dimmer rim, stepped
    const half = CTOP + (PRX - CTOP) * Math.min(1, y / topY);
    for (let x = Math.floor(PX - half - 1); x <= PX + half + 1; x++) {
      const d = Math.abs(x + 0.5 - PX) / half;
      if (y > PY - PRY / 2 && Math.hypot((x + 0.5 - PX) / PRX, (y + 0.5 - PY) / PRY) < 1) continue; // the patch takes over
      const a = G ? (d < 0.7 ? 1 : d < 1 ? 0.62 : 0) : (d < 0.7 ? 0.17 : d < 1 ? 0.09 : 0) * (0.7 + 0.3 * y / PY) * LIGHT; // G: the concept's own strengths, measured per channel (core 0.65, rim 0.40 of #ffc077) // a touch stronger towards the floor
      if (a) screen(x, y, a);
    }
  }
  for (let y = PY - PRY; y <= PY + PRY; y++) for (let x = PX - PRX; x <= PX + PRX; x++) { // the patch: a bright oval with a clear edge, a soft rim
    const d = Math.hypot((x + 0.5 - PX) / PRX, (y + 0.5 - PY) / PRY);
    const a = G ? (d < 0.82 ? 1 : d < 1 ? 0.7 : 0) : (d < 0.82 ? 0.38 : d < 1 ? 0.2 : 0) * LIGHT;
    if (a) screen(x, y, a);
  }
  for (const [x, y, a] of [[70, 14, 0.7], [88, 28, 0.55], [76, 42, 0.65], [95, 8, 0.5], [66, 54, 0.45]]) mix(x, y, 0xfff8e0, a);
  if (!G || process.env.ROPE === 'full') { // the concept's rope at full size
  const rope = PNG.sync.read(fs.readFileSync(process.env.ROPEFILE ?? 'art/gen/candidates/entrance-rope-cut1.png'));
    for (let y = 0; y < rope.height; y++) for (let x = 0; x < rope.width; x++) { const i = (y * rope.width + x) * 4; if (rope.data[i + 3] < 128) continue; const X = (process.env.ROPEFILE ? +(process.env.ROPEX ?? 53) : 55) + x, Y = (process.env.ROPEFILE ? +(process.env.ROPEY ?? 2) : 3) + y - LIFT; if (Y < 0) continue; const FADE = +(process.env.FADE ?? 0), f = FADE && Y < FADE ? [0.25, 0.5, 0.75][Math.floor((Y / FADE) * 3)] : 1; mix(X, Y, (rope.data[i] << 16) | (rope.data[i + 1] << 8) | rope.data[i + 2], f); } // FADE: the rope goes up into the light in 3 steps instead of stopping at the cell edge
  } else { // the rope at 0.7 (RD k_centroid_downscale of the cut), its tangle on the patch; the hanging line carried up to the cell top with its own top rows
    const R80 = process.env.ROPE === '80', rope = PNG.sync.read(fs.readFileSync(`art/gen/candidates/entrance-rope-kc${R80 ? 80 : 70}.png`));
    const OX = R80 ? 60 : 62, OY = R80 ? -1 : 12, px = (x, y) => { const i = (y * rope.width + x) * 4; return rope.data[i + 3] < 128 ? null : (rope.data[i] << 16) | (rope.data[i + 1] << 8) | rope.data[i + 2]; };
    const on = new Set();
    for (let y = 0; y < rope.height; y++) for (let x = 0; x < rope.width; x++) if (px(x, y) !== null) on.add(`${OX + x},${OY + y}`);
    for (let Y = 0; Y < OY; Y++) for (let x = 0; x < rope.width; x++) if (px(x, (OY - Y) % 8 === 0 ? 8 : 8 - ((OY - Y) % 8)) !== null) on.add(`${OX + x},${Y}`);
    if (process.env.OUTLINE !== '0') for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on.has(`${x + dx},${y + dy}`)) set(x + dx, y + dy, 0x1e1610); } // the chest's 1-px outline: the 0.7 rope lost most of its own
    for (let y = 0; y < rope.height; y++) for (let x = 0; x < rope.width; x++) { const c = px(x, y); if (c !== null) set(OX + x, OY + y, c); }
    for (let Y = OY - 1; Y >= 0; Y--) for (let x = 0; x < rope.width; x++) { const c = px(x, (OY - Y) % 8 === 0 ? 8 : (8 - ((OY - Y) % 8))); if (c !== null) set(OX + x, Y, c); }
  }
} else {
const SUN = variant === 'c' ? 0xffcf7a : variant >= 'd' ? 0xffc870 : 0xfff0c4, CX = 80, CY = 66;
// beam: a vertical shaft from the top of the cell down to the patch, a touch wider at the floor; stepped edges
for (let y = 0; y < CY; y++) {
  const half = 13 + Math.round((y / CY) * 5);
  for (let x = CX - half - 4; x < CX + half + 4; x++) {
    const d = Math.abs(x + 0.5 - CX);
    const a = (d < half - 4 ? 0.15 : d < half ? 0.09 : d < half + 4 ? 0.04 : 0) * (0.55 + 0.45 * y / CY);
    if (a) (variant >= 'c' ? light : mix)(x, y, SUN, variant === 'c' ? a * 1.6 : variant >= 'd' ? a * 1.0 : a);
  }
}
// floor patch: stepped ellipse rings (floor seen at a slant: flatter)
const rings = [{ r: 0.5, a: 0.40 }, { r: 0.72, a: 0.27 }, { r: 0.88, a: 0.15 }, { r: 1.0, a: 0.06 }];
const RX = 30, RY = 15;
for (let y = CY - RY; y <= CY + RY; y++) for (let x = CX - RX; x <= CX + RX; x++) {
  const d = Math.hypot((x + 0.5 - CX) / RX, (y + 0.5 - CY) / RY);
  const ring = rings.find((r) => d < r.r); if (ring) (variant >= 'c' ? light : mix)(x, y, SUN, variant === 'c' ? ring.a * 1.4 : variant >= 'd' ? ring.a * 0.85 : ring.a);
}
// dust motes in the beam
for (const [x, y, a] of [[74, 20, 0.7], [86, 31, 0.55], [77, 44, 0.65], [90, 12, 0.5], [70, 52, 0.45], [84, 56, 0.6]]) mix(x, y, 0xfff8e0, a);
// rope: 2 px hemp with a twist, outlined; hangs from the top edge to the coil
const O = 0x1e1610, D = 0x6b4a2a, M = 0x9a7244, L = 0xc8a066;
const twist = [[L, M], [M, D], [D, L], [M, L]];
const ropeX = 79, ropeEnd = CY + 3;
for (let y = 0; y < ropeEnd; y++) { const [p, q] = twist[y % 4]; set(ropeX - 1, y, O); set(ropeX, y, p); set(ropeX + 1, y, q); set(ropeX + 2, y, O); }
// slack tail: the rope lands and lies in a lazy curve across the floor (outlined 2-px stroke), then a frayed end
if (variant === 'b' || variant === 'c') {
  const pts = []; for (let t = 0; t <= 1; t += 0.01) { // a quadratic curve from the landing point out to the right and back a little
    const x0 = ropeX + 0.5, y0 = ropeEnd - 1, x1 = ropeX + 16, y1 = ropeEnd + 9, x2 = ropeX + 22, y2 = ropeEnd + 2;
    pts.push([Math.round((1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x2), Math.round((1 - t) ** 2 * y0 + 2 * (1 - t) * t * y1 + t * t * y2)]);
  }
  const body = new Map(); pts.forEach(([x, y], i) => { body.set(`${x},${y}`, i); body.set(`${x},${y + 1}`, i); });
  for (const k of body.keys()) { const [x, y] = k.split(',').map(Number); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!body.has(`${x + dx},${y + dy}`)) set(x + dx, y + dy, O); }
  for (const k of body.keys()) { const [x, y] = k.split(',').map(Number); const top = !body.has(`${x},${y - 1}`); set(x, y, top ? ((x + y) % 3 ? L : M) : ((x + y) % 3 ? M : D)); }
}
// d: no curl — the rope just reaches the floor, a frayed end; e: a loose pile of a few loops it lands in
if (variant === 'd') { set(ropeX, ropeEnd, O); set(ropeX + 1, ropeEnd, O); set(ropeX - 1, ropeEnd - 1, O); set(ropeX + 2, ropeEnd - 1, O); set(ropeX, ropeEnd - 1, D); set(ropeX + 1, ropeEnd - 1, M); }
if (variant === 'e') {
  const loops = [[76, ropeEnd - 3, 9, 4.2], [87, ropeEnd - 1, 8, 4], [80, ropeEnd + 2, 10, 4.6]]; // back to front
  for (const [lx, ly, rx, ry] of loops) {
    const inR = (x, y, k) => Math.hypot((x + 0.5 - lx) / (rx * k), (y + 0.5 - ly) / (ry * k));
    const on = (x, y) => { const d = inR(x, y, 1); return d < 1 && d >= 0.56; };
    const px = [];
    for (let y = Math.floor(ly - ry - 2); y <= ly + ry + 2; y++) for (let x = Math.floor(lx - rx - 2); x <= lx + rx + 2; x++) if (on(x, y)) px.push([x, y]);
    for (const [x, y] of px) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(x + dx, y + dy)) set(x + dx, y + dy, O);
    for (const [x, y] of px) set(x, y, y < ly - 1 ? ((x + y) % 3 ? L : M) : y <= ly + 1 ? ((x + y) % 3 ? M : L) : ((x + y) % 3 ? M : D));
  }
  for (let y = 0; y < ropeEnd - 3; y++) { const [p, q] = twist[y % 4]; set(ropeX - 1, y, O); set(ropeX, y, p); set(ropeX + 1, y, q); set(ropeX + 2, y, O); }
}
}
const S = 4, o = new PNG({ width: W * S, height: b.height * S });
for (let y = 0; y < o.height; y++) for (let x = 0; x < o.width; x++) { const s = ((y / S | 0) * W + (x / S | 0)) * 4, d = (y * o.width + x) * 4; for (let c = 0; c < 4; c++) o.data[d + c] = b.data[s + c]; }
fs.writeFileSync(out, PNG.sync.write(o));
