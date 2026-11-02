// multi-room-03 (owner 2026-10-31: "not too different but slightly — the same color but another icon"): MOCK emblems for the
// purple barrier in front of a multi-boss room. Each is a mask in the knot's 27 × 29 box, drawn by the barrier kit itself
// (outline, rim-lit edge, flat fill, the breathing and the bob) over the unchanged purple sheet — scripts/barrier-kit.mjs
// `composite`, the exact frames the board draws:
//   A  two linked rings — two bosses bound together
//   B  three linked rings — each over one and under the next (a three-boss room reads the same)
//   C  a triple knot (triquetra) — three loops woven into one
// Not game art: strips for the preview page only. Usage: node scripts/barrier-multi-mocks.mjs → client/public/barrier-multi/
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { BAKE_STEP, BAKED_FRAMES, BAKED_FPS, PURPLE, VARIANTS, composite } from './barrier-kit.mjs';

const KNOT = { cx: 13, cy: 14 }; // the knot's box centre (barrier-kit.mjs KNOT, 27 × 29)
const none = () => false;

/** A: two upright rings side by side, linked: the left one on top at the upper crossing, the right one at the lower. */
const ring2 = (x, y, ox, grow = 0) => {
  const px = x - (KNOT.cx + ox), py = y - KNOT.cy;
  return (px / (7.9 + grow)) ** 2 + (py / (11 + grow)) ** 2 <= 1 && (px / (4.1 - grow)) ** 2 + (py / (7 - grow)) ** 2 > 1;
};
const linked2 = (x, y) => {
  const L = ring2(x, y, -4.6), R = ring2(x, y, 4.6);
  const rings = y < KNOT.cy ? L || (R && !ring2(x, y, -4.6, 1.2)) : R || (L && !ring2(x, y, 4.6, 1.2));
  return rings;
};

/** B: three rings round the centre (top, lower left, lower right); each lies over the next and under the one before. */
const RING3 = [-Math.PI / 2, Math.PI / 6, (5 * Math.PI) / 6].map((a) => ({ x: KNOT.cx + 5.4 * Math.cos(a), y: KNOT.cy + 1 + 5.4 * Math.sin(a) }));
const ring3 = (i, x, y, grow = 0) => { const d = Math.hypot(x - RING3[i].x, y - RING3[i].y); return d <= 6.9 + grow && d > 3.9 - grow; };
const linked3 = (x, y) => [0, 1, 2].some((i) => ring3(i, x, y) && !ring3((i + 2) % 3, x, y, 1.2));

/** C: a triquetra — three pointed loops (vesicas) pointing up, lower right and lower left, woven over / under. */
const LOBE = { at: 5.6, half: 8.4, wide: 5, band: 3 };
const lobe = (i, x, y, grow = 0) => {
  const a = -Math.PI / 2 + (i * 2 * Math.PI) / 3, ux = Math.cos(a), uy = Math.sin(a);
  const px = x - KNOT.cx - ux * LOBE.at, py = y - KNOT.cy - 1 - uy * LOBE.at, along = px * ux + py * uy, across = px * uy - py * ux;
  const inside = (L, W) => { const R = (L * L + W * W) / (2 * W), off = R - W; return Math.hypot(along, across - off) <= R && Math.hypot(along, across + off) <= R; };
  return inside(LOBE.half + grow, LOBE.wide + grow) && !inside(LOBE.half - LOBE.band - grow, LOBE.wide - LOBE.band - grow);
};
const triquetra = (x, y) => [0, 1, 2].some((i) => lobe(i, x, y) && !lobe((i + 2) % 3, x, y, 1.0));

Object.assign(VARIANTS, {
  'multi-a': { ramp: PURPLE, mask: linked2, core: none },
  'multi-b': { ramp: PURPLE, mask: linked3, core: none },
  'multi-c': { ramp: PURPLE, mask: triquetra, core: none },
});

const dir = 'client/public/barrier-multi';
fs.mkdirSync(dir, { recursive: true });
const meta = { fps: BAKED_FPS, frames: BAKED_FRAMES };
for (const kind of ['shortcut', 'multi-a', 'multi-b', 'multi-c']) for (const o of ['v', 'h']) {
  const first = composite(kind, o, 0).png, w = first.width, h = first.height, strip = new PNG({ width: w * BAKED_FRAMES, height: h });
  for (let k = 0; k < BAKED_FRAMES; k++) {
    const fr = composite(kind, o, k * BAKE_STEP).png;
    for (let y = 0; y < h; y++) fr.data.copy(strip.data, (y * strip.width + k * w) * 4, y * w * 4, (y + 1) * w * 4);
  }
  fs.writeFileSync(`${dir}/${kind}_${o}.png`, PNG.sync.write(strip));
  meta[`${kind}_${o}`] = { w, h };
}
// the corridor pieces from the board atlas, for the page's background
const atlas = PNG.sync.read(fs.readFileSync('client/public/tiles/runecrawl-32.png'));
const frames = JSON.parse(fs.readFileSync('client/public/tiles/runecrawl-32.json', 'utf8')).frames;
for (const name of ['corridor_vertical_01', 'corridor_horizontal_01']) {
  const f = frames[name].frame, out = new PNG({ width: f.w, height: f.h });
  for (let y = 0; y < f.h; y++) atlas.data.copy(out.data, y * f.w * 4, ((f.y + y) * atlas.width + f.x) * 4, ((f.y + y) * atlas.width + f.x + f.w) * 4);
  fs.writeFileSync(`${dir}/${name}.png`, PNG.sync.write(out));
}
fs.writeFileSync(`${dir}/options.json`, JSON.stringify(meta, null, 1));
console.log(`wrote ${Object.keys(meta).filter((k) => k.includes('_')).join(', ')} → ${dir}/`);
