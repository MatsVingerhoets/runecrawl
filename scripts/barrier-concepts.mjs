// Barrier concepts, round 3 (barrier-01; owner 2026-10-14: "does not look like it belongs here — look at the barriers on
// https://oldschool.runescape.wiki/w/Barrier, come up with some designs you would think fit here"). OSRS barriers are a
// BOLD FLAT EMBLEM (Gauntlet / Zalcano knot sigil, Temple of the Eye eye + blades, Nex cross, GotR diamond + sword) with a
// thick dark outline and a lighter glowing rim, sometimes over a flat sheet of stepped colour bands (Ferox, Sepulchre);
// one emblem recoloured per place (Gauntlet red / Corrupted cyan). Four concepts in that language, still frames for the
// owner to pick from; motion comes after the pick. Shapes are geometry masks → outline + rim passes, quantised to one
// ramp (no dither, no blur). The emblem stays upright in both corridor directions; only the sheet turns.
// Usage: node scripts/barrier-concepts.mjs → art/gen/barrier_concept_<n>_<v|h>.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

let RAMP = { outline: '#0c2a31', deep: '#14505a', fill: '#1e7a82', light: '#3faeaa', rim: '#8fe0d2', peak: '#d6f7ee' };
/** Colourways for the owner's pick, concept 2 (owner 2026-10-14: "i like the gauntlet + ferox one! i would adjust the color"). */
const COLOURWAYS = {
  a: { outline: '#2a0a0c', deep: '#5c1418', fill: '#9c2224', light: '#d4483a', rim: '#f08a6a', peak: '#ffd2b8' }, // Gauntlet crimson
  b: { outline: '#2c1a06', deep: '#6a400e', fill: '#a8681a', light: '#dc9a32', rim: '#f4c866', peak: '#fff0bc' }, // tomb amber (ToA sand-gold)
  c: { outline: '#1c0c2a', deep: '#3e1c5e', fill: '#6a2f94', light: '#9a52c4', rim: '#c88ce6', peak: '#f0d6fa' }, // ancient violet (Nex)
  d: { outline: '#0a2626', deep: '#0f5552', fill: '#16867c', light: '#2cbca6', rim: '#7ef0d2', peak: '#dcfff2' }, // corrupted cyan-green (the Corrupted Gauntlet)
};
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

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

/** A mask (w × h booleans) → an emblem: dark outline around it, rim-lit inner edge, flat fill, optional light core. */
function emblem(w, h, inside, core = () => false) {
  const m = (x, y) => x >= 0 && y >= 0 && x < w && y < h && inside(x, y);
  const c = canvas(w + 2, h + 2);
  for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) {
    const X = x + 1, Y = y + 1;
    if (m(x, y)) {
      const edge = !m(x - 1, y) || !m(x + 1, y) || !m(x, y - 1) || !m(x, y + 1);
      const upper = !m(x, y - 1) || !m(x - 1, y); // the rim catches the light on its upper-left edges
      c.put(X, Y, edge ? (upper ? RAMP.peak : RAMP.rim) : core(x, y) ? RAMP.light : RAMP.fill);
    } else if (m(x - 1, y) || m(x + 1, y) || m(x, y - 1) || m(x, y + 1)) c.put(X, Y, RAMP.outline);
  }
  return c;
}
const blit = (dst, src, ox, oy) => { for (let y = 0; y < src.h; y++) for (let x = 0; x < src.w; x++) { const o = (y * src.w + x) * 4; if (src.png.data[o + 3]) dst.put(ox + x, oy + y, '#' + [0, 1, 2].map((i) => src.png.data[o + i].toString(16).padStart(2, '0')).join(''), src.png.data[o + 3]); } };

// --- emblems -------------------------------------------------------------------------------------------------------
/** 1 · Seal knot (the Gauntlet / Zalcano sigil): an oval ring pierced by a four-point star, thorns on the diagonals. 27 × 29. */
const KNOT = { w: 27, h: 29, cx: 13, cy: 14 };
function knotMask(x, y, side = false) {
  const { cx, cy } = KNOT;
  const e = ((x - cx) / 9.6) ** 2 + ((y - cy) / 11.8) ** 2, e2 = ((x - cx) / 6.4) ** 2 + ((y - cy) / 8.2) ** 2;
  const ring = e <= 1 && e2 > 1;
  // edge-on (side) the vertical star arm and the hub would fill the squashed centre: only the cross-arm stays (owner: "remove from the center if needed")
  const star = (!side && Math.abs(x - cx) / 3.2 + Math.abs(y - cy) / 13.5 <= 1) || Math.abs(x - cx) / 11.5 + Math.abs(y - cy) / 2.6 <= 1;
  const hub = !side && ((x - cx) / 2.6) ** 2 + ((y - cy) / 2.6) ** 2 <= 1;
  let thorn = false; // thorns curling off the ring on the diagonals (the Gauntlet sigil's brambles)
  for (const a of [0.8, 2.35, 3.95, 5.5]) {
    const ux = Math.cos(a), uy = Math.sin(a), px = x - cx, py = (y - cy) * 0.82;
    const along = px * ux + py * uy, across = px * uy - py * ux;
    if (along > 7 && along < 12.5 && Math.abs(across - (along - 7) * 0.35) <= 1.5 * (12.5 - along) / 5.5) thorn = true;
  }
  return ring || star || hub || thorn;
}
const knotCore = (x, y) => Math.abs(x - KNOT.cx) <= 1 && Math.abs(y - KNOT.cy) <= 1;
function knot() { return emblem(KNOT.w, KNOT.h, knotMask, knotCore); }
/** The knot as seen from the side, lying in the angled sheet (owner: "add the icon back, just make it look like it's from the
 *  side"): the sheet's height runs east, so the knot's vertical axis does too (its top → east, away from the floor line),
 *  foreshortened by the sheet's own ratio (`squash` = side depth / face-on height); its horizontal axis runs along the
 *  corridor (screen y). Sampled per SCREEN pixel, then outlined and rim-lit in screen space, so the edges stay crisp. */
function knotSide(squash) {
  const w = Math.round(KNOT.h * squash), h = KNOT.w;
  const map = (x, y) => [y, Math.round(KNOT.h - 1 - x / squash)]; // screen (x east, y down) → knot (x across, y down)
  return emblem(w, h, (x, y) => knotMask(...map(x, y), true), () => false);
}
/** 3 · Ancient cross (Nex's barrier): a cross pattée with a ring hole. 23 × 23. */
function cross() {
  const W = 23, H = 23, c = 11;
  return emblem(W, H, (x, y) => {
    const dx = Math.abs(x - c), dy = Math.abs(y - c);
    const arm = (a, b) => b <= 11 && a <= 2 + b * 0.45; // flares toward its end
    const hole = (dx ** 2 + dy ** 2) <= 3.2 ** 2 && (dx ** 2 + dy ** 2) > 1.4 ** 2;
    return (arm(dx, dy) || arm(dy, dx) || dx ** 2 + dy ** 2 <= 5.5 ** 2) && !hole;
  });
}
/** 4 · Eye of the tomb (Temple of the Eye, in ToA's Egyptian tongue): an almond eye with rays, a tear-spike below, two blades. 31 × 27. */
function eye() {
  const W = 31, H = 27, cx = 15, ey = 10;
  const eyeMask = (x, y) => {
    const dx = (x - cx) / 9.5, t = 1 - dx * dx;
    if (t <= 0) return false;
    const half = 5.2 * t; // almond
    const inAlmond = Math.abs(y - ey) <= half;
    const iris = (x - cx) ** 2 + (y - ey) ** 2 <= 2.4 ** 2 && (x - cx) ** 2 + (y - ey) ** 2 > 1.1 ** 2;
    return inAlmond && !iris;
  };
  const rays = (x, y) => { // five short spikes fanning above the eye
    for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) {
      const ux = Math.sin(a), uy = -Math.cos(a), px = x - cx, py = y - ey;
      const along = px * ux + py * uy, across = Math.abs(px * uy - py * ux);
      if (along > 6.2 && along < 10 && across <= 1.6 * (10 - along) / 3.8) return true;
    }
    return false;
  };
  const spike = (x, y) => y >= 17 && y <= 24 && Math.abs(x - cx) <= (24 - y) * 0.42 + 0.3;
  const blade = (x, y, side) => { // a short blade, tip up and outward
    const bx = cx + side * 11.5, by = 15, ang = side * 0.42;
    const px = x - bx, py = y - by, ux = Math.sin(ang), uy = -Math.cos(ang);
    const along = px * ux + py * uy, across = Math.abs(px * uy - py * ux);
    if (along > -7 && along < 5 && across <= 1.2) return true; // the blade
    if (along >= 5 && along < 8 && across <= 1.2 * (8 - along) / 3) return true; // the tip
    if (along > -5 && along < -3.6 && across <= 3) return true; // the guard
    return false;
  };
  return emblem(W, H, (x, y) => eyeMask(x, y) || rays(x, y) || spike(x, y) || blade(x, y, -1) || blade(x, y, 1), (x, y) => Math.abs(y - ey) <= 1 && Math.abs(x - cx) <= 4);
}

// --- sheets ----------------------------------------------------------------------------------------------------------
/** A flat sheet of stepped bands (Ferox): opaque at the floor line, fading up in clean steps. Face-on, w × h. */
function sheet(w, h, alphas = [200, 150, 115, 85, 62, 44, 30, 18]) {
  const c = canvas(w, h), tones = [RAMP.light, RAMP.fill, RAMP.fill, RAMP.fill, RAMP.light, RAMP.light, RAMP.light, RAMP.light];
  const band = Math.ceil(h / alphas.length);
  for (let y = 0; y < h; y++) {
    const k = Math.min(alphas.length - 1, Math.floor((h - 1 - y) / band));
    for (let x = 0; x < w; x++) c.put(x, y, tones[k], alphas[k]);
  }
  for (let x = 0; x < w; x++) { c.put(x, h - 1, RAMP.rim); c.put(x, h - 2, RAMP.light, 200); } // the bright floor line
  return c;
}
/** The same sheet seen edge-on from above (a horizontal corridor): a lit strip down the corridor's middle. Owner (concept 2):
 *  the west one is the line alone, no icon, a bit thicker → 12 px, the sheet's stepped bands mirrored around a 2-px core. */
function sheetEdge(len, thick = false) {
  const cols = thick
    ? [[RAMP.deep, 50], [RAMP.deep, 90], [RAMP.fill, 130], [RAMP.fill, 180], [RAMP.light, 225], [RAMP.peak, 255]]
    : [[RAMP.deep, 90], [RAMP.fill, 170], [RAMP.rim, 255]];
  const strip = [...cols, ...cols.slice().reverse()];
  if (thick) strip[5] = [RAMP.rim, 255]; // the core: rim | peak
  const c = canvas(strip.length, len);
  for (let y = 0; y < len; y++) strip.forEach(([hex, a], x) => c.put(x, y, hex, a));
  return c;
}
/** The sheet in a horizontal corridor, seen at an angle (owner 2026-10-14: the edge-on line "looks like a laser beam … maybe
 *  angle it a bit and make the top more translucent"; then: no rise — "make the beam go straight back … lower the right
 *  edges so it all aligns"): the base stands on the corridor floor's centre line (a bright floor line down the 44-px floor)
 *  and the sheet's height runs straight east, its top and bottom edges level with the floor's, in the face-on sheet's
 *  stepped bands fading toward its far edge. 48 × 44 like the corridor floor. */
function sheetAngled(alphas = [200, 150, 115, 85, 62, 44, 30, 18], lean = 18) {
  const c = canvas(48, 44), x0 = 15, len = 44;
  const tones = [RAMP.light, RAMP.fill, RAMP.fill, RAMP.fill, RAMP.light, RAMP.light, RAMP.light, RAMP.light];
  const band = lean / alphas.length;
  for (let k = lean - 1; k >= 0; k--) { // back to front, so the bright base sits on top
    const b = Math.min(alphas.length - 1, Math.floor(k / band));
    for (let y = 0; y < len; y++) c.put(x0 + k, y, tones[b], alphas[b]);
  }
  for (let y = 0; y < len; y++) { c.put(x0, y, RAMP.rim); c.put(x0 + 1, y, RAMP.light, 200); } // the bright floor line
  return c;
}
const floorGlint = (c, cx, y, rx) => { for (let x = -rx; x <= rx; x++) { const k = 1 - Math.abs(x) / (rx + 1); c.put(cx + x, y, k > 0.7 ? RAMP.rim : RAMP.fill, Math.round(60 + 140 * k)); } };

// --- the four concepts, as placed in a vertical corridor (v: 44 × 48, the corridor floor) and a horizontal one (h: 48 × 44)
const CONCEPTS = {
  1: (o) => { const c = canvas(...(o === 'v' ? [44, 48] : [48, 44])), k = knot(); floorGlint(c, c.w >> 1, c.h - 9, 9); blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 3); return c; },
  2: (o) => {
    const c = canvas(...(o === 'v' ? [44, 48] : [48, 44]));
    if (o === 'v') blit(c, sheet(44, 26), 0, 11); else blit(c, sheetEdge(44), 21, 0);
    const k = knot(); // the sigil, small, on the sheet
    blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 1);
    return c;
  },
  3: (o) => {
    const c = canvas(...(o === 'v' ? [44, 48] : [48, 44]));
    if (o === 'v') blit(c, sheet(44, 34, [140, 105, 80, 60, 44, 32, 22, 14]), 0, 4); else blit(c, sheetEdge(44), 21, 0);
    const k = cross(); blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 2); return c;
  },
  4: (o) => { const c = canvas(...(o === 'v' ? [44, 48] : [48, 44])), k = eye(); floorGlint(c, c.w >> 1, c.h - 8, 11); blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 3); return c; },
};

/** Concept 2 as picked: the knot over the banded sheet in a vertical corridor; in a horizontal one the angled sheet with the knot seen from the side. */
const picked = (o) => {
  const c = canvas(...(o === 'v' ? [44, 48] : [48, 44]));
  if (o === 'h') { // the angled sheet with the knot in its plane, seen from the side (owner)
    const c = sheetAngled(), k = knotSide(0.36); // owner: squished well past the sheet's own 18/26 so it reads as edge-on (0.7 → 0.5 → 0.36)
    blit(c, k, 15 + ((18 - k.w) >> 1), (c.h - k.h) >> 1);
    return c;
  }
  blit(c, sheet(44, 26), 0, 11);
  const k = knot();
  blit(c, k, (c.w - k.w) >> 1, ((c.h - k.h) >> 1) - 1);
  return c;
};

for (const [n, make] of Object.entries(CONCEPTS)) for (const o of ['v', 'h']) fs.writeFileSync(`art/gen/barrier_concept_${n}_${o}.png`, PNG.sync.write(make(o).png));
for (const [k, ramp] of Object.entries(COLOURWAYS)) {
  RAMP = ramp;
  for (const o of ['v', 'h']) fs.writeFileSync(`art/gen/barrier_concept_2${k}_${o}.png`, PNG.sync.write(picked(o).png));
}
console.log('barrier concepts 1–4 + concept 2 colourways a–d (v 44×48, h 48×44) → art/gen/');
