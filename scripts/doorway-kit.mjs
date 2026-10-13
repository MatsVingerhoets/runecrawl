// Doorway kit (board-hd-04, owner 2026-10-13: "the doorway is an entity and different gates can be put into it").
// A doorway is a permanent piece of architecture per orientation, drawn over the wall band where a passage leaves the
// room; a gate is a SEPARATE sprite (scripts/gate-arch-hd.mjs, `gate_<kind>_<side>_<state>_01`) placed into the
// doorway's slot — so any room can reuse the doorway with another gate kind. Hand-authored at 1×, no image generation.
// One construction, all four orientations:
//   • two JAMB PILLARS at the ends of the opening, over the band: solid sandstone posts with an outline that stand
//     taller than the wall and show a cap + a south face (the kit's one depth cue: only south faces are visible);
//   • the OPENING between them = the passage floor (the untouched door strip from board-hd-passages) sunk into a
//     RECESS (translucent black, deepest at the far end of the tunnel, away from the room), with the pillars' inner
//     faces as 2-px REVEALS (a south-pointing reveal is a lit face; east-pointing = shaded; west-pointing = lit;
//     north-pointing = hidden, drawn as the underside) and the door strip's own 2-px sill kept at the room edge.
// Footprints (cell px): doorway_top_01 64×24 at (48, 0) — slot x 58–101 × y 0–23; doorway_bottom_01 64×16 at (48, 144);
//   doorway_left_01 16×68 at (0, 50) — slot y 62–105; doorway_right_01 16×68 at (144, 50).
// Usage: node scripts/doorway-kit.mjs → art/gen/doorway_{top,bottom,left,right}_01.png, then npm run art:build
import fs from 'node:fs';
import { PNG } from 'pngjs';

const P = { edge: '#966b49', lit: '#8c6444', face: '#825c3f', faceDk: '#77553a', joint: '#593f2b', base: '#634734', under: '#3d2c1e', outline: '#2c2016' };
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const read = (f) => PNG.sync.read(fs.readFileSync(f));
const canvas = (W, H) => {
  const png = new PNG({ width: W, height: H });
  const put = (x, y, h) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4; const [r, g, b] = rgb(h); png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; };
  const rect = (x0, y0, w, h, c) => { for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) put(x, y, c); };
  const copy = (src, sx, sy, w, h, dx, dy) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((sy + y) * src.width + sx + x) * 4, o = ((dy + y) * W + dx + x) * 4; if (src.data[i + 3]) png.data.set(src.data.subarray(i, i + 4), o); } };
  const darken = (x, y, a) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 4, d = png.data; if (d[o + 3] === 255) { const f = 1 - a / 255; d[o] = Math.round(d[o] * f); d[o + 1] = Math.round(d[o + 1] * f); d[o + 2] = Math.round(d[o + 2] * f); } };
  return { png, put, rect, copy, darken, W, H };
};
const save = (name, { png }) => { fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(png)); console.log(name, png.width, png.height); };

/** A pillar w×h: one solid post — outline all round, a lit top edge, a lit cap, the plain south face, a dark base row (no inner joints: small posts striped with lines read as crates). */
function pillar(c, x0, y0, w, h) {
  const cap = h >= 24 ? 4 : h >= 16 ? 3 : 2;
  c.rect(x0, y0, w, h, P.face);
  c.rect(x0 + 1, y0 + 1, w - 2, 1, P.edge);
  c.rect(x0 + 1, y0 + 2, w - 2, cap, P.lit);
  c.rect(x0 + 1, y0 + h - 2, w - 2, 1, P.base);
  c.rect(x0, y0, w, 1, P.outline); c.rect(x0, y0 + h - 1, w, 1, P.outline); c.rect(x0, y0, 1, h, P.outline); c.rect(x0 + w - 1, y0, 1, h, P.outline);
}
/** Recess over the opening floor: alpha from `near` (room end) to `far` (passage end) along the passage axis. */
function recess(c, x0, y0, w, h, axis, farIsHigh, near = 45, far = 140) {
  const n = axis === 'y' ? h : w;
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
    const k = axis === 'y' ? y - y0 : x - x0; const t = (farIsHigh ? k : n - 1 - k) / (n - 1);
    c.darken(x, y, Math.round(near + (far - near) * t));
  }
}

const JAMB = 8, SIDE_JAMB = 10, SLOT = 44, DOOR = 48;
// north: 64×24 — pillars 8 wide the band's full height, reveals at x 8–9 (east-pointing: shaded) / 54–55 (west-pointing: lit),
// the floor = door_top_01 cols 2–45 (its sill at the room edge, rows 22–23, stays undarkened); deepest at the top (the corridor)
{
  const c = canvas(DOOR + 2 * JAMB, 24), d = read('art/gen/door_top_01.png');
  c.copy(d, 2, 0, SLOT, 24, JAMB + 2, 0);
  recess(c, JAMB + 2, 0, SLOT, 22, 'y', false);
  c.rect(JAMB, 0, 2, 24, P.joint); c.rect(JAMB, 0, 1, 24, P.under); c.rect(JAMB + 2 + SLOT, 0, 2, 24, P.lit); c.rect(JAMB + 3 + SLOT, 0, 1, 24, P.face);
  pillar(c, 0, 0, JAMB, 24); pillar(c, JAMB + 2 + SLOT + 2, 0, JAMB, 24);
  save('doorway_top_01', c);
}
// south: 64×16 — the same with the band's height; the sill is at the top (room edge); deepest at the bottom (the corridor)
{
  const c = canvas(DOOR + 2 * JAMB, 16), d = read('art/gen/door_bottom_01.png');
  c.copy(d, 2, 0, SLOT, 16, JAMB + 2, 0);
  recess(c, JAMB + 2, 2, SLOT, 14, 'y', true);
  c.rect(JAMB, 0, 2, 16, P.joint); c.rect(JAMB, 0, 1, 16, P.under); c.rect(JAMB + 2 + SLOT, 0, 2, 16, P.lit); c.rect(JAMB + 3 + SLOT, 0, 1, 16, P.face);
  pillar(c, 0, 0, JAMB, 16); pillar(c, JAMB + 2 + SLOT + 2, 0, JAMB, 16);
  save('doorway_bottom_01', c);
}
// west / east: 16×68 — pillars 10 tall above and below the opening, the top pillar's inner face points south (a lit face),
// the bottom one's points north (hidden: the underside); the floor = door_left/right_01 rows 2–45 with its sill at the room
// edge (left door: cols 14–15; right door: cols 0–1); deepest at the far end (left door: x 0; right door: x 15)
for (const side of ['left', 'right']) {
  const c = canvas(16, DOOR + 2 * SIDE_JAMB), d = read(`art/gen/door_${side}_01.png`);
  const floorX = side === 'left' ? 0 : 2; // the sill (left door: cols 14–15, right door: cols 0–1) stays undarkened
  c.copy(d, 0, 2, 16, SLOT, 0, SIDE_JAMB + 2);
  recess(c, floorX, SIDE_JAMB + 2, 14, SLOT, 'x', side === 'right');
  c.rect(0, SIDE_JAMB, 16, 1, P.lit); c.rect(0, SIDE_JAMB + 1, 16, 1, P.face); // the top pillar's south face (the reveal)
  c.rect(0, SIDE_JAMB + 2 + SLOT, 16, 1, P.under); c.rect(0, SIDE_JAMB + 3 + SLOT, 16, 1, P.joint); // the bottom pillar's hidden face: its underside
  pillar(c, 0, 0, 16, SIDE_JAMB); pillar(c, 0, SIDE_JAMB + 2 + SLOT + 2, 16, SIDE_JAMB);
  save(`doorway_${side}_01`, c);
}
