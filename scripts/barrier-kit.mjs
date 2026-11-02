// Barrier kit (barrier-01, art/ROOM-KIT.md §Barriers): the MASTER barrier, approved by the owner 2026-10-14 ("YES YES YES!
// fantastic!") after the OSRS barriers (https://oldschool.runescape.wiki/w/Barrier): a Gauntlet-style thorned knot over a
// Ferox-style sheet of stepped colour bands, in ancient violet. Every variant (barrier-02) is this kit with another RAMP (and
// later its own emblem); nothing else may differ.
//   v (vertical corridor, north / south)  44 × 64: the sheet face-on across the corridor floor (opaque at its bright floor
//                                          line, fading up in steps) + the knot standing on it
//   h (horizontal corridor, west / east)  48 × 44: the same sheet seen from the side — angled straight back from a floor line
//                                          down the corridor's centre, top and bottom level with the floor — + the WHOLE knot
//                                          in its plane, squished to 0.36 (owner: angled, "straight back", "squish it more",
//                                          keep the cross). East = this one mirrored (the renderer flips it).
// Motion (owner 2026-10-14): brighter bands rise up the sheet in a seamless loop (two, half a loop apart, floor line → tongues); the knot's fill breathes
// fill → light → fill (faded, not stepped); the knot floats like the boss portal, lower and
// slower (0–2 px eased, a 2-s float at 16 fps, whole pixels; on the side view "up" is east, the same 2 px). Band tones and alphas blend continuously. FRAMES frames at FPS = a 4-s seamless loop (owner: slower).
// Shapes are geometry masks → dark outline + rim-lit edge + flat fill (the OSRS emblem language), sampled per screen pixel.
// Usage: node scripts/barrier-kit.mjs → art/gen/barrier_master_<v|h>_f00.png … (FRAMES each)
import fs from 'node:fs';
import { PNG } from 'pngjs';

/** Ancient violet (owner's pick of four colourways; Nex's barrier), then darker (owner: "can you make the barriers a more dark
 *  purple?" — was fill #6a2f94 / light #9a52c4 / rim #c88ce6). Variants swap this ramp. */
export const PURPLE = { outline: '#120720', deep: '#2a0f44', fill: '#4a1c70', mid: '#5c2486', light: '#7034a0', rim: '#9c5cc4', peak: '#d6b0ec' };
/** The current ramp: the sheet is always baked in PURPLE (the client recolours it per gate kind); an emblem is baked in its
 *  gate's own ramp (VARIANTS). */
export let RAMP = PURPLE;
const withRamp = (ramp, fn) => { const keep = RAMP; RAMP = ramp; try { return fn(); } finally { RAMP = keep; } };
export const FRAMES = 240, FPS = 60; // a 4-s loop at display rate (owner: "the gates should animate slower", then "blocky" twice; was 26 at 13, 48 at 12, 120 at 30)
const TAU = 2 * Math.PI;
/** The knot floats like the boss portal (scripts/portal-kit.mjs; owner: "look at the animation of the boss portal and
 *  copy that", then "make it go less high"): 0 → BOB → 0 whole screen px on an eased cosine, BOBS floats per loop, the lift
 *  sampled at the portal's 16 fps. Lower = a shorter float, so the pixel steps stay as close together as the portal's. Why the portal reads smooth and the earlier knots did not: it covers 6 px in 1 s, so mid-float it steps a pixel
 *  every 0.06–0.13 s and the eye sees motion; the knot's 3–4 px (owner: "a bit less") stepped every 0.15–0.38 s, slow
 *  enough to see each pixel hop. With whole pixels, a smaller lift over the same time = slower = choppier. */
export const BOB = 2, BOBS = 2, BOB_FPS = 16; // 2 px in a 2-s float (owner: "now slow down the animation", then "reduce the height difference by 40%": 4 × 0.6 = 2.4 → 2 whole px)
const bobRise = (t) => { const u = Math.floor(((BOBS * t) % 1) * BOB_FPS * 2) / (BOB_FPS * 2); return 0.5 - 0.5 * Math.cos(TAU * u); };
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
const BANDS = [200, 150, 120, 95, 78, 64, 54, 46]; // alpha per band, floor → top (the top raised so the ragged edge reads)
const BAND_TONE = (b) => (b === 0 || b >= 4 ? RAMP.light : RAMP.fill);
/** Band at height `h` (0 = just above the floor line) of a sheet `depth` tall, lifted by a drifting glow `d` px away:
 *  { tone, a }: colour and alpha. The glow lifts up to two bands at its centre, fading out over 2.5 px,
 *  and the alpha is interpolated between bands so the glow glides instead of jumping a band per step (owner: "blocky"). */
function bandAt(h, depth, d) { // d = distance (px) from this height to the nearest glow
  const b = Math.min(BANDS.length - 1, Math.floor(h / (depth / BANDS.length)));
  const lift = Math.min(1, Math.max(0, 1.6 - d)), e = Math.max(0, b - lift), lo = Math.floor(e);
  const a = BANDS[lo] + (BANDS[Math.min(BANDS.length - 1, lo + 1)] - BANDS[lo]) * (e - lo);
  return { tone: mix(BAND_TONE(lo), BAND_TONE(Math.min(BANDS.length - 1, lo + 1)), e - lo), a: Math.round(a) }; // tone blended too, no flips
}
/** The sheet's ragged top (owner: "not end as a square on top, some not perfect parts … they should also move independently
 *  from each other"): flame-like tongues along the edge, each its own width, height and rhythm (whole cycles per loop, so the
 *  loop stays seamless), rising and sinking on their own. Extra height above the sheet's base depth at position `u` along the
 *  edge, time `t` (0–1); fractional, so the topmost pixel of each column is drawn partly transparent and the edge glides. */
function tongues(list, swell) {
  return (u, t) => {
    // under the tongues a slow uneven swell (two waves travelling opposite ways), so the edge between them is never flat
    let e = swell * (0.55 + 0.25 * Math.sin(TAU * (u / 29 + t)) + 0.2 * Math.sin(TAU * (u / 11 - 2 * t + 0.3)));
    for (const g of list) {
      const s = 0.5 - 0.5 * Math.cos(TAU * (g.n * t + g.ph)); // 0 → 1 → 0, eased, g.n times per loop
      e = Math.max(e, g.lo + (g.hi - g.lo) * s - Math.abs((u - g.at) / g.w) ** 1.6 * g.hi); // a softer flank than a parabola
    }
    return Math.max(0, e);
  };
}
// front: 44 wide; side: 44 along the corridor. Hand-placed so neighbours differ in size, speed and phase.
const RAG_FRONT = tongues([
  { at: 3, w: 8, lo: 3, hi: 8, n: 2, ph: 0.1 }, { at: 12, w: 5, lo: 3, hi: 11, n: 1, ph: 0.55 }, { at: 21, w: 9, lo: 2, hi: 7, n: 3, ph: 0.3 },
  { at: 29, w: 5.5, lo: 4, hi: 10, n: 2, ph: 0.8 }, { at: 36, w: 7, lo: 1, hi: 6, n: 1, ph: 0.2 }, { at: 42, w: 6, lo: 4, hi: 9, n: 3, ph: 0.65 },
], 3);
const RAG_SIDE = tongues([
  { at: 3, w: 6.5, lo: 1, hi: 5, n: 1, ph: 0.4 }, { at: 10, w: 4, lo: 2, hi: 7, n: 3, ph: 0.05 }, { at: 17, w: 7, lo: 1, hi: 4.5, n: 2, ph: 0.6 },
  { at: 24, w: 4.5, lo: 2.5, hi: 6.5, n: 1, ph: 0.9 }, { at: 31, w: 8, lo: 1, hi: 4.5, n: 2, ph: 0.25 }, { at: 37, w: 4, lo: 2, hi: 6, n: 3, ph: 0.75 },
  { at: 43, w: 6, lo: 1, hi: 5, n: 2, ph: 0.45 },
], 2);
/** One column of the sheet: heights 0 (floor line) … depth + extra, bands by height, the top pixel faded by its fraction. */
function sheetColumn(put, depth, extra, glow, cut = Infinity, fade = 1) {
  const top = Math.min(depth + extra, cut); // the dissolve lowers `cut` (the sheet drains from the top) and `fade`
  if (top <= 0) return;
  const p0 = put; put = (h, tone, a) => p0(h, tone, Math.round(a * fade));
  for (let h = 0; h < Math.ceil(top); h++) {
    const d = glow(h), { tone, a } = bandAt(Math.min(h, depth - 1), depth, d); // the glow runs on up through the tongues
    const frac = Math.min(1, top - h);
    put(h, tone, Math.round(a * frac));
    if (d < GLOW_R) put(h, RAMP.light, Math.round(GLOW_A * (1 - d / GLOW_R) * frac)); // the glow's own light: as visible at the top as low down
    if (h === Math.ceil(top) - 1) put(h, RAMP.rim, Math.round(90 * frac)); // a crest so the ragged edge reads
  }
}
function sheetFront(c, floorY, depth, glow, t, cut = () => Infinity, fade = 1, line = 1) { // face-on: floor line on row floorY, height grows upward
  for (let x = 0; x < c.w; x++) sheetColumn((h, tone, a) => c.put(x, floorY - h, tone, a), depth, RAG_FRONT(x, t), glow, cut(x), fade);
  if (line > 0) for (let x = 0; x < c.w; x++) { c.put(x, floorY, RAMP.rim, Math.round(255 * line)); c.put(x, floorY - 1, RAMP.light, Math.round(200 * line)); } // the bright floor line
}
function sheetSide(c, x0, depth, glow, t, cut = () => Infinity, fade = 1, line = 1) { // angled straight back: floor line on column x0, height grows east
  for (let y = 0; y < c.h; y++) sheetColumn((h, tone, a) => c.put(x0 + h, y, tone, a), depth, RAG_SIDE(y, t), glow, cut(y), fade);
  if (line > 0) for (let y = 0; y < c.h; y++) { c.put(x0, y, RAMP.rim, Math.round(255 * line)); c.put(x0 + 1, y, RAMP.light, Math.round(200 * line)); }
}

// The sheet rises past the knot so it is fully engulfed (owner: it "stops somewhere halfway"): front 31 px base + tongues up to 9
// (was 26, the knot's top half stuck out), side 20 + tongues up to 6 (was 18). The front sprite grew 8 px top AND bottom (48 → 64) so
// its centre — the renderer's anchor — and so the floor line stay where they were.
const FRONT_W = 44, FRONT_H = 64, FRONT_FLOOR = 44, FRONT_DEPTH = 29, SIDE_DEPTH = 20, SIDE_X0 = 15, SIDE_KNOT = 4;
/** The rising glow as a continuous loop (owner: "there is a color animation going upward, this looks a bit weird right now,
 *  can you take this in loop"): GLOWS bright bands spaced evenly over the loop, each rising from below the floor line to
 *  past the tallest tongue and wrapping round unseen, so one is always on its way up — no stall at the old sheet top, no
 *  restart. Returns the distance from height h to the nearest band at time t. */
const GLOWS = 2, GLOW_R = 3, GLOW_A = 70; // two bands; each ~5 px tall, a light overlay up to alpha 70 at its centre
const glowAt = (span, t) => (h) => {
  let d = Infinity;
  for (let k = 0; k < GLOWS; k++) d = Math.min(d, Math.abs(h - ((((t + k / GLOWS) % 1) * (span + 6)) - 3)));
  return d;
};
/** One frame of the loop: the glows rise, the tongues move, the knot's fill breathes and the knot floats. */
export function frame(o, f) {
  const t = f / FRAMES, pulse = 0.5 - 0.5 * Math.cos(TAU * t);
  const p = pulse * 2, fill = p < 1 ? { base: RAMP.fill, over: RAMP.mid, a: Math.round(255 * p) } : { base: RAMP.mid, over: RAMP.light, a: Math.round(255 * (p - 1)) }; // fades fill → mid → light, not 3 hard steps
  const rise = bobRise(t);
  if (o === 'v') {
    const c = canvas(FRONT_W, FRONT_H);
    sheetFront(c, FRONT_FLOOR, FRONT_DEPTH, glowAt(FRONT_DEPTH + 11, t), t);
    const k = knotFront(fill);
    blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 1 - Math.round(BOB * rise));
    return c;
  }
  const c = canvas(48, 44);
  sheetSide(c, SIDE_X0, SIDE_DEPTH, glowAt(SIDE_DEPTH + 8, t), t);
  const k = knotSide(SIDE_SQUASH, fill);
  blit(c, k, SIDE_X0 + SIDE_KNOT + Math.round(BOB * rise), (c.h - k.h) >> 1); // up = east here, the same BOB
  return c;
}

// --- the dissolve (barrier-01, owner: "try it and i will say if i like it or not", then "a bit slower"): a one-shot
// DISSOLVE_FRAMES at FPS (DISSOLVE_S = 0.8 s; the times below are on the original 0.5-s script, stretched ×1.6), starting from the idle loop's frame 0 (the renderer switches when the loop wraps, so there is no pop):
//   0.00–0.15 s  the knot flares: its fill and edge fade up to the peak tone, the outline lifts to the deep tone
//   0.10–0.35 s  the knot breaks into KNOT_PIECES wedges that drift apart and up (each its own speed), fading out
//   0.05–0.45 s  the sheet drains from the top down — the ragged edge sinks, unevenly per column — and fades
//   0.35–0.50 s  the bright floor line goes last
export const DISSOLVE_S = 0.8, DISSOLVE_FRAMES = 48; // owner: "make the animation a bit slower" (was 0.5 s / 30 frames); the phases below scale with it
const KNOT_PIECES = 7;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v * v * (3 - 2 * v);
/** The knot, flared by `k` (0 = idle, 1 = full flare): every non-outline pixel blended toward the peak tone. */
function flared(knot, k) {
  const c = canvas(knot.w, knot.h), [pr, pg, pb] = rgb(RAMP.peak), [dr, dg, db] = rgb(RAMP.deep), [or, og, ob] = rgb(RAMP.outline);
  for (let i = 0; i < knot.png.data.length; i += 4) {
    const d = knot.png.data, a = d[i + 3];
    if (!a) continue;
    const isOutline = d[i] === or && d[i + 1] === og && d[i + 2] === ob;
    const [tr, tg, tb] = isOutline ? [dr, dg, db] : [pr, pg, pb], m = isOutline ? k * 0.35 : k * 0.55; // the outline stays dark enough that the knot keeps its shape
    c.png.data[i] = Math.round(d[i] + (tr - d[i]) * m); c.png.data[i + 1] = Math.round(d[i + 1] + (tg - d[i + 1]) * m);
    c.png.data[i + 2] = Math.round(d[i + 2] + (tb - d[i + 2]) * m); c.png.data[i + 3] = a;
  }
  return c;
}
/** The knot broken into wedges around its centre, each pushed out along its own direction (+ `up`), faded by `alpha`. */
function shattered(dst, knot, ox, oy, s, alpha, up) {
  const cx = knot.w / 2, cy = knot.h / 2;
  for (let y = 0; y < knot.h; y++) for (let x = 0; x < knot.w; x++) {
    const o = (y * knot.w + x) * 4, a = knot.png.data[o + 3];
    if (!a) continue;
    const ang = Math.atan2(y - cy, x - cx), piece = Math.floor(((ang + Math.PI) / TAU) * KNOT_PIECES) % KNOT_PIECES;
    const mid = ((piece + 0.5) / KNOT_PIECES) * TAU - Math.PI, speed = 6 + ((piece * 5) % 7); // each wedge its own speed
    const dx = Math.round(Math.cos(mid) * speed * s + up[0] * s), dy = Math.round(Math.sin(mid) * speed * s + up[1] * s);
    dst.put(ox + x + dx, oy + y + dy, '#' + [0, 1, 2].map((i) => knot.png.data[o + i].toString(16).padStart(2, '0')).join(''), Math.round(a * alpha));
  }
}
function dissolveFrame(o, f) {
  const sec = (f / (DISSOLVE_FRAMES - 1)) * 0.5, /* phase time on the 0.5-s script, played over DISSOLVE_S */ at = (a, b) => clamp01((sec - a) / (b - a));
  const flare = ease(at(0, 0.15)), brk = ease(at(0.1, 0.35)), drain = ease(at(0.05, 0.45)), line = 1 - ease(at(0.35, 0.5));
  const knotA = 1 - at(0.15, 0.35), fill = { base: RAMP.fill, over: RAMP.mid, a: 0 }; // idle frame 0: fill, not yet breathing
  // the top sinks as one slow wavy edge (neighbouring columns close together — fast variation read as a barcode); the sheet fades as it goes
  const cutAt = (full) => (u) => full * (1 - clamp01(drain * (1.3 + 0.2 * Math.sin(u * 0.29 + 0.6) + 0.1 * Math.sin(u * 0.13 + 2)))); // ≥ 1 at the end: nothing left
  const fade = 1 - 0.6 * drain;
  if (o === 'v') {
    const c = canvas(FRONT_W, FRONT_H);
    sheetFront(c, FRONT_FLOOR, FRONT_DEPTH, glowAt(FRONT_DEPTH + 11, 0), 0, cutAt(FRONT_DEPTH + 11), fade, line);
    const k = flared(knotFront(fill), flare), x = (c.w - k.w) >> 1, y = ((c.h - k.h) >> 1) - 1;
    if (knotA > 0) shattered(c, k, x, y, brk, knotA, [0, -6]);
    return c;
  }
  const c = canvas(48, 44);
  sheetSide(c, SIDE_X0, SIDE_DEPTH, glowAt(SIDE_DEPTH + 8, 0), 0, cutAt(SIDE_DEPTH + 8), fade, line);
  const k = flared(knotSide(SIDE_SQUASH, fill), flare);
  if (knotA > 0) shattered(c, k, SIDE_X0 + SIDE_KNOT, (c.h - k.h) >> 1, brk * 0.7, knotA, [4, 0]); // up = east, squished like the knot
  return c;
}

// --- gate kinds (barrier-02, owner 2026-10-14): one master, a variant per gate = another ramp + another emblem. The shortcut
// IS the approved purple master (owner: "lets go with that"); the vault is amber with an eye.
export const AMBER = { outline: '#1c1004', deep: '#3e2306', fill: '#6e420c', mid: '#865212', light: '#a2661a', rim: '#cc9238', peak: '#f2d494' };
/** The vault's eye, in the knot's language: a lens-shaped lid ring, an iris with a slit pupil, the knot's vertical star arm
 *  as spikes above and below, and its four thorns. Same 27 × 29 box and centre as the knot. */
function eyeMask(x, y) {
  const { cx, cy } = KNOT, u = (x - cx) / 13.4, lid = 1 - u * u, dy = Math.abs(y - cy);
  const outer = dy <= 10.5 * lid, inner = dy <= 10.5 * lid - 4.2 && Math.abs(u) < 0.74; // a bold lid, as heavy as the knot's ring
  const iris = ((x - cx) / 5.2) ** 2 + ((y - cy) / 5.2) ** 2 <= 1, pupil = Math.abs(x - cx) <= 0.5 && dy <= 3;
  const spike = Math.abs(x - cx) / 3.2 + dy / 14 <= 1 && dy > 8; // the knot's vertical star arm, above and below the lid
  let thorn = false; // the knot's four thorns, rooted in the lid
  for (const a of [0.62, 2.52, 3.76, 5.66]) {
    const ux = Math.cos(a), uy = Math.sin(a), px = x - cx, py = (y - cy) * 0.82;
    const along = px * ux + py * uy, across = px * uy - py * ux;
    if (along > 6.5 && along < 12.5 && Math.abs(across - (along - 6.5) * 0.35) <= 1.6 * (12.5 - along) / 6) thorn = true;
  }
  return ((outer && !inner) || (iris && !pupil) || spike || thorn);
}
const eyeCore = (x, y) => x === KNOT.cx - 2 && (y === KNOT.cy - 2 || y === KNOT.cy - 1); // the iris catchlight, beside the pupil
/** The crypt (barrier-02): bone grey, as dark as the approved purple (owner: green + a skull "looks like a poison room"). */
export const GREY = { outline: '#08080b', deep: '#18191e', fill: '#2a2b32', mid: '#34363e', light: '#42444d', rim: '#7a7c86', peak: '#c4c4ca' }; // owner: "a bit darker" (was fill #383a42, rim #9a9ca6, peak #e2e2e6)
/** The crypt's crossed femurs: two long bones in an X, a knobbed end on each of the knot's four thorn diagonals; the bone
 *  rising to the right lies on top, an outline gap where it crosses the other. Same 27 × 29 box. */
const FEMUR = { a: 0.86, half: 12.2, shaft: 1.9, knob: 2.3, knobAt: 2.1 };
function femur(x, y, a, grow = 0) {
  const ux = Math.cos(a), uy = Math.sin(a), px = x - KNOT.cx, py = y - KNOT.cy;
  const along = px * ux + py * uy, across = px * uy - py * ux, end = Math.abs(along);
  if (end <= FEMUR.half - 1 && Math.abs(across) <= FEMUR.shaft + grow) return true;
  return Math.hypot(end - FEMUR.half, across - FEMUR.knobAt) <= FEMUR.knob + grow || Math.hypot(end - FEMUR.half, across + FEMUR.knobAt) <= FEMUR.knob + grow;
}
const femursMask = (x, y) => femur(x, y, -FEMUR.a) || (femur(x, y, FEMUR.a) && !femur(x, y, -FEMUR.a, 1.2));
const femursCore = (x, y) => { // a shine down the top bone's middle
  const ux = Math.cos(-FEMUR.a), uy = Math.sin(-FEMUR.a), px = x - KNOT.cx, py = y - KNOT.cy;
  const along = px * ux + py * uy, across = px * uy - py * ux;
  return Math.abs(along) <= 5 && Math.abs(across) <= 0.5;
};
/** The challenge (barrier-02): crimson, as dark as the approved gates. */
export const CRIMSON = { outline: '#160406', deep: '#340a10', fill: '#58121c', mid: '#6c1824', light: '#86202e', rim: '#c24c56', peak: '#f0b4ae' };
/** The challenge's crossed swords: points up, hilts down (so they do not read as the crypt's femurs), each a 3-px blade
 *  with a tapered point, a wide guard, a grip and a round pommel; the sword pointing up-right lies on top. Same 27 × 29 box. */
const SWORD = { a: 0.86, tip: 13.6, taper: 4, blade: 2.1, guardAt: -7.4, guard: 4.4, grip: -11.6, pommel: -13.2, cy: 13.4 };
function sword(x, y, right, grow = 0) {
  const ux = right ? Math.cos(SWORD.a) : -Math.cos(SWORD.a), uy = -Math.sin(SWORD.a), px = x - KNOT.cx, py = y - SWORD.cy;
  const along = px * ux + py * uy, across = Math.abs(px * uy - py * ux), { tip, taper, blade } = SWORD;
  if (along >= SWORD.guardAt && along <= tip && across <= Math.min(blade, (blade * (tip - along)) / taper) + grow) return true;
  if (along >= SWORD.guardAt - 1.8 - grow && along < SWORD.guardAt + grow && across <= SWORD.guard + grow) return true;
  if (along >= SWORD.grip - grow && along < SWORD.guardAt && across <= 1.1 + grow) return true;
  return Math.hypot(along - SWORD.pommel, across) <= 2.1 + grow;
}
const swordsMask = (x, y) => sword(x, y, true) || (sword(x, y, false) && !sword(x, y, true, 1.2));
const swordsCore = (x, y) => { // the fuller down each blade
  for (const right of [true, false]) {
    const ux = right ? Math.cos(SWORD.a) : -Math.cos(SWORD.a), uy = -Math.sin(SWORD.a), px = x - KNOT.cx, py = y - SWORD.cy;
    const along = px * ux + py * uy, across = Math.abs(px * uy - py * ux);
    if (along >= SWORD.guardAt + 1 && along <= SWORD.tip - SWORD.taper && across <= 0.5) return true;
  }
  return false;
};
/** multi-room-03 (owner 2026-11-02 picked it of three: "i like c the most"): the multi-boss room's triple knot (triquetra) —
 *  three pointed loops (vesicas) pointing up, lower right and lower left, each over the next and under the one before. In
 *  the purple of the uncleared barrier (owner: "the same color but another icon"). Same 27 × 29 box. */
const LOBE = { at: 5.6, half: 8.4, wide: 5, band: 3 };
function lobe(i, x, y, grow = 0) {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3, ux = Math.cos(a), uy = Math.sin(a);
  const px = x - KNOT.cx - ux * LOBE.at, py = y - KNOT.cy - 1 - uy * LOBE.at, along = px * ux + py * uy, across = px * uy - py * ux;
  const inside = (L, W) => { const R = (L * L + W * W) / (2 * W), off = R - W; return Math.hypot(along, across - off) <= R && Math.hypot(along, across + off) <= R; };
  return inside(LOBE.half + grow, LOBE.wide + grow) && !inside(LOBE.half - LOBE.band - grow, LOBE.wide - LOBE.band - grow);
}
const triquetraMask = (x, y) => [0, 1, 2].some((i) => lobe(i, x, y) && !lobe((i + 2) % 3, x, y, 1.0));
/** `sheet: false` — an emblem only, laid over the purple sheet as a mark (the board's `mark`): the challenge's swords on the
 *  way into a CA-bonus room (its own crimson sheets went with the Challenge Doors), the triple knot into a multi-boss room. */
export const VARIANTS = {
  shortcut: { ramp: PURPLE, mask: knotMask, core: knotCore },
  vault: { ramp: AMBER, mask: eyeMask, core: eyeCore },
  crypt: { ramp: GREY, mask: femursMask, core: femursCore },
  challenge: { ramp: CRIMSON, mask: swordsMask, core: swordsCore, sheet: false },
  multi: { ramp: PURPLE, mask: triquetraMask, core: () => false, sheet: false },
};
export const emblemPreview = (kind) => withRamp(VARIANTS[kind].ramp, () => emblemFront(VARIANTS[kind], { base: RAMP.fill, over: RAMP.mid, a: 0 }));
const emblemFront = (v, fill) => emblem(KNOT.w, KNOT.h, v.mask, v.core, fill);
function emblemSide(v, fill) {
  const map = (x, y) => [y, Math.round(KNOT.h - 1 - x / SIDE_SQUASH)];
  return emblem(Math.round(KNOT.h * SIDE_SQUASH), KNOT.w, (x, y) => v.mask(...map(x, y)), (x, y) => v.core(...map(x, y)), fill);
}

// --- the layers the client composes (barrier-02): the sheet on its own (recoloured per gate in the client), and per gate
// the emblem at rest on a transparent frame of the same size, plus two breathing overlays (its fill pixels in mid / light;
// the client fades them in with the loop) and its own dissolve. The client moves the emblem layers by the bob in code
// (BOB px, the 16-fps cosine below), so the composite equals frame(o, f) of the approved master.
const FRAME_SIZE = { v: [FRONT_W, FRONT_H], h: [48, 44] };
const EMBLEM_AT = { v: (k) => [(FRONT_W - k.w) >> 1, ((FRONT_H - k.h) >> 1) - 1], h: (k) => [SIDE_X0 + SIDE_KNOT, (44 - k.h) >> 1] };
function sheetFrame(o, f) {
  const t = f / FRAMES, c = canvas(...FRAME_SIZE[o]);
  if (o === 'v') sheetFront(c, FRONT_FLOOR, FRONT_DEPTH, glowAt(FRONT_DEPTH + 11, t), t);
  else sheetSide(c, SIDE_X0, SIDE_DEPTH, glowAt(SIDE_DEPTH + 8, t), t);
  return c;
}
function sheetDissolve(o, f) {
  const sec = (f / (DISSOLVE_FRAMES - 1)) * 0.5, at = (a, b) => clamp01((sec - a) / (b - a));
  const drain = ease(at(0.05, 0.45)), line = 1 - ease(at(0.35, 0.5)), fade = 1 - 0.6 * drain;
  const cutAt = (full) => (u) => full * (1 - clamp01(drain * (1.3 + 0.2 * Math.sin(u * 0.29 + 0.6) + 0.1 * Math.sin(u * 0.13 + 2))));
  const c = canvas(...FRAME_SIZE[o]);
  if (o === 'v') sheetFront(c, FRONT_FLOOR, FRONT_DEPTH, glowAt(FRONT_DEPTH + 11, 0), 0, cutAt(FRONT_DEPTH + 11), fade, line);
  else sheetSide(c, SIDE_X0, SIDE_DEPTH, glowAt(SIDE_DEPTH + 8, 0), 0, cutAt(SIDE_DEPTH + 8), fade, line);
  return c;
}
/** The emblem at rest: 'base' (fill tone), or only its fill pixels in the 'mid' / 'light' tone (the breathing overlays). */
function emblemLayer(v, o, layer) {
  return withRamp(v.ramp, () => {
    const c = canvas(...FRAME_SIZE[o]), make = o === 'v' ? emblemFront : emblemSide;
    const base = make(v, { base: RAMP.fill, over: RAMP.mid, a: 0 });
    if (layer === 'base') { blit(c, base, ...EMBLEM_AT[o](base)); return c; }
    const tone = layer === 'mid' ? RAMP.mid : RAMP.light, [fr, fg, fb] = rgb(RAMP.fill), [x0, y0] = EMBLEM_AT[o](base);
    for (let y = 0; y < base.h; y++) for (let x = 0; x < base.w; x++) {
      const i = (y * base.w + x) * 4, d = base.png.data;
      if (d[i + 3] && d[i] === fr && d[i + 1] === fg && d[i + 2] === fb) c.put(x0 + x, y0 + y, tone);
    }
    return c;
  });
}
function emblemDissolve(v, o, f) {
  return withRamp(v.ramp, () => {
    const sec = (f / (DISSOLVE_FRAMES - 1)) * 0.5, at = (a, b) => clamp01((sec - a) / (b - a));
    const flare = ease(at(0, 0.15)), brk = ease(at(0.1, 0.35)), knotA = 1 - at(0.15, 0.35), fill = { base: RAMP.fill, over: RAMP.mid, a: 0 };
    const c = canvas(...FRAME_SIZE[o]);
    if (knotA <= 0) return c;
    const k = flared((o === 'v' ? emblemFront : emblemSide)(v, fill), flare), [x, y] = EMBLEM_AT[o](k);
    if (o === 'v') shattered(c, k, x, y, brk, knotA, [0, -6]);
    else shattered(c, k, x, y, brk * 0.7, knotA, [4, 0]);
    return c;
  });
}
/** The emblem's offset at loop time t, screen px (front: up = −y; side: up = +x) — the client mirrors this exactly. */
export const bobAt = (t) => Math.round(BOB * bobRise(t));

export const frameName = (o, f) => `barrier_master_${o}_f${String(f).padStart(3, '0')}`;
export const dissolveName = (o, f) => `barrier_master_${o}_x${String(f).padStart(2, '0')}`;
// Baked for the board (barrier-02): every BAKE_STEP-th frame of the 60-fps timeline = 30 fps, the sheet once PER GATE in its
// own colours (recolour below). The board used to recolour one purple sheet at runtime, but swapping a fresh texture in while
// the board started up stalled the (headless) renderer for minutes; baked, a gate's barrier is plain atlas art like the rest.
// 30 fps keeps the atlas at 1024 × 4096: the bob is stepped at 16 fps anyway and the bands / tongues glide by alpha.
export const BAKE_STEP = 2, BAKED_FRAMES = FRAMES / BAKE_STEP, BAKED_FPS = FPS / BAKE_STEP, BAKED_DISSOLVE = DISSOLVE_FRAMES / BAKE_STEP;
/** The sheet's used area inside its frame (1 px slack): the baked sheet frames are cropped to it and the board places them at
 *  this offset (barrier.ts SHEET_CROP), which keeps four gates in the 1024 × 4096 atlas. `crop` refuses to cut a drawn pixel. */
export const SHEET_CROP = { v: { x: 0, y: 4, w: 44, h: 42 }, h: { x: 14, y: 0, w: 29, h: 44 } };
function crop(c, r, what) {
  const d = c.png.data, W = c.png.width, out = new PNG({ width: r.w, height: r.h });
  for (let y = 0; y < c.png.height; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, inside = x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
    if (!inside) { if (d[i + 3]) throw new Error(`${what}: pixel (${x}, ${y}) outside the sheet crop`); continue; }
    d.copy(out.data, ((y - r.y) * r.w + x - r.x) * 4, i, i + 4);
  }
  return { png: out };
}
export const sheetName = (kind, o, k) => `barrier_sheet_${kind}_${o}_f${String(k).padStart(3, '0')}`;
export const sheetDissolveName = (kind, o, k) => `barrier_sheet_${kind}_${o}_x${String(k).padStart(2, '0')}`;
export const emblemName = (kind, o, layer) => `barrier_emblem_${kind}_${o}${layer === 'base' ? '' : '_' + layer}`;
export const emblemDissolveName = (kind, o, k) => `barrier_emblem_${kind}_${o}_x${String(k).padStart(2, '0')}`;

/** The composite the client draws (sheet + emblem layers at the bob) — for the check against the approved frames. */
export function composite(kind, o, f) {
  const t = f / FRAMES, p = (0.5 - 0.5 * Math.cos(TAU * t)) * 2, c = sheetFrame(o, f), v = VARIANTS[kind], b = bobAt(t);
  if (kind !== 'shortcut') recolour(c.png, v.ramp); // the sheet in the gate's colours, as baked
  const [dx, dy] = o === 'v' ? [0, -b] : [b, 0];
  const lay = (layer, a) => { const e = emblemLayer(v, o, layer); for (let y = 0; y < e.h; y++) for (let x = 0; x < e.w; x++) { const i = (y * e.w + x) * 4; if (e.png.data[i + 3]) c.put(x + dx, y + dy, '#' + [0, 1, 2].map((k) => e.png.data[i + k].toString(16).padStart(2, '0')).join(''), Math.round(e.png.data[i + 3] * a)); } };
  lay('base', 1); if (p > 0) lay('mid', Math.min(1, p)); if (p > 1) lay('light', p - 1);
  return c;
}

if (process.argv[1]?.endsWith('barrier-kit.mjs')) {
  const out = (name, c) => fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(c.png));
  const tinted = (c, kind) => { if (kind !== 'shortcut') recolour(c.png, VARIANTS[kind].ramp); return c; };
  for (const o of ['v', 'h']) for (const kind of Object.keys(VARIANTS)) {
    if (VARIANTS[kind].sheet !== false) {
      for (let k = 0; k < BAKED_FRAMES; k++) out(sheetName(kind, o, k), tinted(crop(sheetFrame(o, k * BAKE_STEP), SHEET_CROP[o], sheetName(kind, o, k)), kind));
      for (let k = 0; k < BAKED_DISSOLVE; k++) out(sheetDissolveName(kind, o, k), tinted(crop(sheetDissolve(o, k * BAKE_STEP), SHEET_CROP[o], sheetDissolveName(kind, o, k)), kind));
    }
    for (const layer of ['base', 'mid', 'light']) out(emblemName(kind, o, layer), emblemLayer(VARIANTS[kind], o, layer));
    for (let k = 0; k < BAKED_DISSOLVE; k++) out(emblemDissolveName(kind, o, k), emblemDissolve(VARIANTS[kind], o, k * BAKE_STEP));
  }
  if (process.argv.includes('--master')) for (const o of ['v', 'h']) { // the approved full 60-fps frames, for reference / the check
    for (let f = 0; f < FRAMES; f++) out(frameName(o, f), frame(o, f));
    for (let f = 0; f < DISSOLVE_FRAMES; f++) out(dissolveName(o, f), dissolveFrame(o, f));
  }
  console.log(`barrier: ${Object.keys(VARIANTS).join(', ')} — sheet v ${FRONT_W}×${FRONT_H} + h 48×44, ${BAKED_FRAMES} idle + ${BAKED_DISSOLVE} dissolve frames at ${BAKED_FPS} fps, emblem layers → art/gen/`);
}

/** A gate's sheet colours (barrier-02): a gradient map from PURPLE onto `ramp` by luminance — each pixel finds its place
 *  between two neighbouring PURPLE tones and takes the same place between the gate's tones; alpha untouched. */
export function recolour(png, ramp) {
  const keys = ['outline', 'deep', 'fill', 'mid', 'light', 'rim', 'peak'], lum = ([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b;
  const from = keys.map((k) => rgb(PURPLE[k])), to = keys.map((k) => rgb(ramp[k])), L = from.map(lum), d = png.data;
  for (let i = 0; i < d.length; i += 4) {
    if (!d[i + 3]) continue;
    const l = lum([d[i], d[i + 1], d[i + 2]]);
    let k = 0;
    while (k < L.length - 2 && l > L[k + 1]) k++;
    const t = clamp01((l - L[k]) / (L[k + 1] - L[k]));
    for (let c = 0; c < 3; c++) d[i + c] = Math.round(to[k][c] + (to[k + 1][c] - to[k][c]) * t);
  }
  return png;
}
