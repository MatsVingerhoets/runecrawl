// Barrier kit (barrier-01, art/ROOM-KIT.md §Barriers): the MASTER barrier, approved by the owner 2026-10-14 ("YES YES YES!
// fantastic!") after the OSRS barriers (https://oldschool.runescape.wiki/w/Barrier): a Gauntlet-style thorned knot over a
// Ferox-style sheet of stepped colour bands, in ancient violet. Every variant (barrier-02) is this kit with another RAMP (and
// later its own emblem); nothing else may differ.
//   v (vertical corridor, north / south)  44 × 48: the sheet face-on across the corridor floor (opaque at its bright floor
//                                          line, fading up in steps) + the knot standing on it
//   h (horizontal corridor, west / east)  48 × 44: the same sheet seen from the side — angled straight back from a floor line
//                                          down the corridor's centre, top and bottom level with the floor — + the WHOLE knot
//                                          in its plane, squished to 0.36 (owner: angled, "straight back", "squish it more",
//                                          keep the cross). East = this one mirrored (the renderer flips it).
// Motion (owner 2026-10-14): a brighter band drifts up the sheet, floor line → top, once per loop; the knot's fill breathes
// fill → light → fill (faded, not stepped); the knot bobs up and down like the portal but less (0–3 px; on the side view "up" is east, foreshortened
// to 0–2 px). Everything moves continuously: the bob is sub-pixel (two placements blended), band tones and alphas blend. FRAMES frames at FPS = a 4-s seamless loop (owner: slower).
// Shapes are geometry masks → dark outline + rim-lit edge + flat fill (the OSRS emblem language), sampled per screen pixel.
// Usage: node scripts/barrier-kit.mjs → art/gen/barrier_master_<v|h>_f00.png … (FRAMES each)
import fs from 'node:fs';
import { PNG } from 'pngjs';

/** Ancient violet (owner's pick of four colourways; Nex's barrier). Variants swap this ramp. */
export const RAMP = { outline: '#1c0c2a', deep: '#3e1c5e', fill: '#6a2f94', mid: '#8240ac', light: '#9a52c4', rim: '#c88ce6', peak: '#f0d6fa' };
export const FRAMES = 240, FPS = 60; // a 4-s loop at display rate (owner: "the gates should animate slower", then "blocky" twice; was 26 at 13, 48 at 12, 120 at 30)
/** The knot floats like the portal but less (owner): 0 → BOB → 0 screen px over the loop, eased, in whole pixels. */
export const BOB = 3;
const TAU = 2 * Math.PI;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));

function canvas(w, h) {
  const png = new PNG({ width: w, height: h });
  const put = (x, y, hex, a = 255) => {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const o = (y * w + x) * 4, [r, g, b] = rgb(hex), k = a / 255, ka = png.data[o + 3] / 255, out = k + ka * (1 - k);
    if (out <= 0) return;
    for (const [i, v] of [[0, r], [1, g], [2, b]]) png.data[o + i] = Math.round((v * k + png.data[o + i] * ka * (1 - k)) / out);
    png.data[o + 3] = Math.round(out * 255);
  };
  return { png, put, w, h };
}
const blit = (dst, src, ox, oy) => { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const o = (y * src.w + x) * 4; if (src.png.data[o + 3]) dst.put(ox + x, oy + y, '#' + [0, 1, 2].map((i) => src.png.data[o + i].toString(16).padStart(2, '0')).join(''), src.png.data[o + 3]); } };

/** `src` onto `dst` at a FRACTIONAL offset along x or y: the two nearest whole-pixel placements blended across the step
 *  (premultiplied), so the knot glides instead of hopping a pixel at a time (owner: "i want the animation to be smooth"). */
function blitSub(dst, src, ox, oy, axis, off) {
  const i0 = Math.floor(off), w = dst.w, h = dst.h;
  // the blend only spans the middle half of each 1-px step (eased): crisp at whole pixels most of the time, a short glide
  // between them — blended all the way, the knot sat half-washed (grey outline) for half the loop
  const g = Math.min(1, Math.max(0, (off - i0 - 0.25) / 0.5)), f = g * g * (3 - 2 * g);
  const place = (d) => { const t = canvas(w, h); blit(t, src, ox + (axis === 'x' ? d : 0), oy + (axis === 'y' ? d : 0)); return t.png.data; };
  const A = place(i0), B = place(i0 + 1);
  for (let p = 0; p < w * h * 4; p += 4) {
    const a = A[p + 3] * (1 - f) + B[p + 3] * f;
    if (a < 1) continue;
    const ch = [0, 1, 2].map((k) => (A[p + k] * A[p + 3] * (1 - f) + B[p + k] * B[p + 3] * f) / a);
    dst.put((p / 4) % w, Math.floor(p / 4 / w), hex(ch), Math.round(a));
  }
}

/** A mask → an emblem: dark outline around it, rim-lit inner edge (peak on its upper-left edges), flat fill, light core.
 *  `fill` = { base, over, a }: the fill tone, with the next ramp tone laid over it at alpha `a` (the breathing fades). */
function emblem(w, h, inside, core, fill) {
  const m = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  const c = canvas(w + 2, h + 2);
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    if (m(x, y)) {
      const edge = !m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1);
      const upper = !m(x, y - 1) || !m(x - 1, y);
      if (edge || core(x, y)) c.put(x + 1, y + 1, edge ? (upper ? RAMP.peak : RAMP.rim) : RAMP.light);
      else { c.put(x + 1, y + 1, fill.base); if (fill.a) c.put(x + 1, y + 1, fill.over, fill.a); }
    } else if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) c.put(x + 1, y + 1, RAMP.outline);
  }
  return c;
}

// --- the knot (the Gauntlet / Zalcano sigil): an oval ring pierced by a four-point star, thorns on the diagonals. 27 × 29.
const KNOT = { w: 27, h: 29, cx: 13, cy: 14 };
function knotMask(x, y) {
  const { cx, cy } = KNOT;
  const e = ((x - cx) / 9.6) ** 2 + ((y - cy) / 11.8) ** 2, e2 = ((x - cx) / 6.4) ** 2 + ((y - cy) / 8.2) ** 2;
  const ring = e <= 1 && e2 > 1;
  const star = Math.abs(x - cx) / 3.2 + Math.abs(y - cy) / 13.5 <= 1 || Math.abs(x - cx) / 11.5 + Math.abs(y - cy) / 2.6 <= 1;
  const hub = ((x - cx) / 2.6) ** 2 + ((y - cy) / 2.6) ** 2 <= 1;
  let thorn = false; // thorns curling off the ring on the diagonals (the Gauntlet sigil's brambles)
  for (const a of [0.8, 2.35, 3.95, 5.5]) {
    const ux = Math.cos(a), uy = Math.sin(a), px = x - cx, py = (y - cy) * 0.82;
    const along = px * ux + py * uy, across = px * uy - py * ux;
    if (along > 7 && along < 12.5 && Math.abs(across - (along - 7) * 0.35) <= 1.5 * (12.5 - along) / 5.5) thorn = true;
  }
  return ring || star || hub || thorn;
}
const knotCore = (x, y) => Math.abs(x - KNOT.cx) <= 1 && Math.abs(y - KNOT.cy) <= 1;
const knotFront = (fill) => emblem(KNOT.w, KNOT.h, knotMask, knotCore, fill);
/** The knot from the side, lying in the angled sheet: its vertical axis runs east (top → away from the floor line), squished
 *  by `squash`; its horizontal axis runs along the corridor. The whole knot, cross and hub included. */
function knotSide(squash, fill) {
  const map = (x, y) => [y, Math.round(KNOT.h - 1 - x / squash)];
  return emblem(Math.round(KNOT.h * squash), KNOT.w, (x, y) => knotMask(...map(x, y)), (x, y) => knotCore(...map(x, y)), fill);
}
export const SIDE_SQUASH = 0.36;

// --- the sheet: stepped bands by height above its floor line (Ferox), opaque low → faint high; a brighter band drifts up
const BANDS = [200, 150, 115, 85, 62, 44, 30, 18]; // alpha per band, floor → top
const BAND_TONE = (b) => (b === 0 || b >= 4 ? RAMP.light : RAMP.fill);
/** Band at height `h` (0 = just above the floor line) of a sheet `depth` tall, lifted by the drifting glow at `glowAt`:
 *  { tone, a }: colour and alpha. The glow lifts up to two bands at its centre, fading out over 2.5 px,
 *  and the alpha is interpolated between bands so the glow glides instead of jumping a band per step (owner: "blocky"). */
function bandAt(h, depth, glowAt) {
  const b = Math.min(BANDS.length - 1, Math.floor(h / (depth / BANDS.length)));
  const lift = Math.min(2, Math.max(0, 2.6 - Math.abs(h - glowAt))), e = Math.max(0, b - lift), lo = Math.floor(e);
  const a = BANDS[lo] + (BANDS[Math.min(BANDS.length - 1, lo + 1)] - BANDS[lo]) * (e - lo);
  return { tone: mix(BAND_TONE(lo), BAND_TONE(Math.min(BANDS.length - 1, lo + 1)), e - lo), a: Math.round(a) }; // tone blended too, no flips
}
function sheetFront(c, y0, depth, glowAt) { // face-on: floor line on the bottom row, height grows upward
  for (let y = 0; y < depth; y++) {
    const { tone, a } = bandAt(depth - 1 - y, depth, glowAt);
    for (let x = 0; x < c.w; x++) c.put(x, y0 + y, tone, a);
  }
  for (let x = 0; x < c.w; x++) { c.put(x, y0 + depth - 1, RAMP.rim); c.put(x, y0 + depth - 2, RAMP.light, 200); } // the bright floor line
}
function sheetSide(c, x0, depth, glowAt) { // angled straight back: floor line on the left column, height grows east
  for (let k = depth - 1; k >= 0; k--) {
    const { tone, a } = bandAt(k, depth, glowAt);
    for (let y = 0; y < c.h; y++) c.put(x0 + k, y, tone, a);
  }
  for (let y = 0; y < c.h; y++) { c.put(x0, y, RAMP.rim); c.put(x0 + 1, y, RAMP.light, 200); }
}

const FRONT_DEPTH = 26, SIDE_DEPTH = 18, SIDE_X0 = 15;
/** One frame of the loop. `glowAt` travels from below the floor line to past the top; the knot's fill breathes. */
function frame(o, f) {
  const t = f / FRAMES, pulse = 0.5 - 0.5 * Math.cos(TAU * t);
  const p = pulse * 2, fill = p < 1 ? { base: RAMP.fill, over: RAMP.mid, a: Math.round(255 * p) } : { base: RAMP.mid, over: RAMP.light, a: Math.round(255 * (p - 1)) }; // fades fill → mid → light, not 3 hard steps
  const rise = 0.5 - 0.5 * Math.cos(TAU * t); // 0 → 1 → 0, eased at both ends (like the portal's float)
  if (o === 'v') {
    const c = canvas(44, 48);
    sheetFront(c, 11, FRONT_DEPTH, -3 + t * (FRONT_DEPTH + 6));
    const k = knotFront(fill);
    blitSub(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 1, 'y', -BOB * rise);
    return c;
  }
  const c = canvas(48, 44);
  sheetSide(c, SIDE_X0, SIDE_DEPTH, -3 + t * (SIDE_DEPTH + 6));
  const k = knotSide(SIDE_SQUASH, fill);
  blitSub(c, k, SIDE_X0 + ((SIDE_DEPTH - k.w) >> 1), (c.h - k.h) >> 1, 'x', (BOB - 1) * rise); // up = east here, foreshortened
  return c;
}

export const frameName = (o, f) => `barrier_master_${o}_f${String(f).padStart(3, '0')}`;
if (process.argv[1]?.endsWith('barrier-kit.mjs')) {
  for (const o of ['v', 'h']) for (let f = 0; f < FRAMES; f++) fs.writeFileSync(`art/gen/${frameName(o, f)}.png`, PNG.sync.write(frame(o, f).png));
  console.log(`barrier_master: v 44×48 + h 48×44, ${FRAMES} frames each at ${FPS} fps → art/gen/`);
}
