// room-types-17 (owner 2026-10-17: the anvil on "a square slab that sits on the floor", approved: "ooh thats nice"): the low
// square stone slab every special-room prop stands on, so the props read as one kit. Wall-stone browns (the floor's own browns
// vanish at board scale: the board draws rooms at ~0.9× at 1280 px, so 1-px detail drops out), a 2-px mortar outline and edges, a loose speckle,
// one crack, a chipped front-right corner, a darker patch where the prop stands and a see-through floor shadow.
import { PNG } from 'pngjs';

const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
const C = { outline: hex('2c1f10'), top: hex('825c3f'), topLo: hex('6d4e35'), edge: hex('966b49'), edgeLo: hex('8c6444'),
  front: hex('523a2a'), frontLo: hex('4b3524'), crack: hex('593f2b'), foot: hex('634630') };
const speck = (x, y) => ((x * 73856093) ^ (y * 19349663)) % 11 === 0; // a loose speckle like the floor stones', never stripes

/**
 * The slab on a W × H canvas: x 5..42, top face rows sy..sy+11, front face the 6 rows below it.
 * `patch` = the darker contact patch under the prop: rows y0..y1, an ellipse at (cx, cy) with radii rx, ry.
 */
export function makeSlab(W, H, sy, patch) {
  const slab = new PNG({ width: W, height: H });
  slab.data.fill(0);
  const sput = (x, y, rgb) => { const o = (y * W + x) * 4; slab.data[o] = rgb[0]; slab.data[o + 1] = rgb[1]; slab.data[o + 2] = rgb[2]; slab.data[o + 3] = 255; };
  const SX = 5, SW = 38, TH = 12, FH = 6;
  const X0 = SX, X1 = SX + SW - 1, Y0 = sy, YF = sy + TH, Y1 = sy + TH + FH - 1;
  for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
    const border = x <= X0 + 1 || x >= X1 - 1 || y <= Y0 + 1 || y >= Y1 - 1;
    if (border) { sput(x, y, C.outline); continue; }
    if (y < YF) sput(x, y, y <= Y0 + 3 ? C.edgeLo : speck(x, y) ? C.topLo : C.top); // top face, back edge a touch lighter
    else if (y <= YF + 1) sput(x, y, C.edge); // the lit front edge of the top face
    else sput(x, y, speck(x + 5, y) ? C.frontLo : C.front);
  }
  // rounded corners (the floor stones have none square) and a chipped front-right corner
  for (const [x, y] of [[X0, Y0], [X1, Y0], [X0, Y1], [X1, Y1]]) slab.data[(y * W + x) * 4 + 3] = 0;
  for (const [x, y] of [[X1 - 2, YF], [X1 - 3, YF], [X1 - 2, YF + 1], [X1 - 3, YF + 1]]) sput(x, y, C.top);
  // one hairline crack across the top face's right front, like the floor stones
  for (const [x, dy] of [[34, 10], [35, 10], [36, 9], [37, 9], [38, 8], [39, 8], [34, 9], [36, 8], [38, 7]]) sput(x, Y0 + dy, C.crack);
  // the darker patch where the prop stands, so it sits on the slab rather than floating in front of it
  for (let y = patch.y0; y <= patch.y1; y++) for (let x = 12; x <= 39; x++) {
    if (((x + 0.5 - patch.cx) / patch.rx) ** 2 + ((y + 0.5 - patch.cy) / patch.ry) ** 2 <= 1) sput(x, y, C.foot);
  }
  // the shadow on the floor under the slab's front, drawn only where the slab is not
  for (let y = Y1 - 1; y < H; y++) for (let x = 0; x < W; x++) {
    const o = (y * W + x) * 4; if (slab.data[o + 3]) continue;
    if (((x + 0.5 - 24.5) / 20) ** 2 + ((y + 0.5 - (Y1 + 0.5)) / 3.5) ** 2 <= 1) slab.data.set([0, 0, 0, 90], o);
  }
  return slab;
}

/** The prop (opaque pixels of `prop`, same size) over the slab, into a new PNG. */
export function overSlab(slab, prop) {
  const out = new PNG({ width: slab.width, height: slab.height });
  out.data.set(slab.data);
  for (let o = 0; o < prop.data.length; o += 4) if (prop.data[o + 3]) out.data.set(prop.data.subarray(o, o + 4), o);
  return out;
}
