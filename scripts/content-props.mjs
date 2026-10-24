// room-types-17: RD special-room sprites and props (owner 2026-10-17: "use RD for this too"), installed EXACTLY as generated — never redrawn or recoloured. The only steps:
// the white background becomes transparent (flood fill from every edge pixel, plus enclosed pockets of the exact
// background colour), and the canvas is trimmed so it stands on its slot's contact point.
// Usage: node scripts/content-props.mjs → art/gen/content_<prop>.png
import fs from 'node:fs';
import { PNG } from 'pngjs';

/** prop sprite → the picked take in art/gen/candidates (art/PROMPTS.md batch 19), and how far (summed RGB) from the take's own
 * background colour still counts as background — wider for takes with near-white specks on the outline. */
const PICKED = {
  // the smith's tool rack and forge cooler were removed, owner 2026-10-17: "it really does not fit. just keep the anvil"
  content_joker_01: { take: 'content_jester-take2.png', tol: 90, pocket: 1 },
  content_anvil_02: { take: 'content_anvil-take4.png', tol: 30, pocket: 4 }, // the Smith's Anvil redone like the shrine (owner: "we need to do the same as with the shrine") — IN REVIEW
  content_altar_01: { take: 'content_altar-take3.png', tol: 30, pocket: 4 }, // the Blood Altar, shrine recipe + the shrine as a reference (owner OK'd) — IN REVIEW
  content_vault_02: { take: 'content_vault-take2.png', tol: 30, pocket: 4, inner: 'fdfdfd' }, // RD painted a stone-brown frame round the white background // the Vault's treasure on the floor in stacks (owner: "just put it on the floor and add more treasure stacks") — APPROVED
  content_hall_01: { take: 'content_hall-take1.png', tol: 30, pocket: 4 }, // the Hall of Champions' trophy pedestal (owner OK'd the prompt) — APPROVED
  content_crypt_02: { take: 'content_crypt-take2.png', tol: 30, pocket: Infinity }, // the sarcophagus in cold grey granite (owner: the room "feels lackluster"); RD painted the background grey — the same grey as the coffin's face, so no pocket removal (the outline closes it)
  content_crypt_01: { take: 'content_crypt-take1.png', tol: 30, pocket: 4 }, // the crypt's upright sarcophagus (crypt-06, owner OK'd the prompt)
  content_chest_02: { take: 'content_chest-take2.png', tol: 30, pocket: 4 }, // board-hd-06: the HD closed chest, shrine/vault recipe (owner OK'd the prompt 2026-10-23) — IN REVIEW
  content_chest_03: { take: 'content_chest-take3.png', tol: 30, pocket: 4 }, // board-hd-06: the HD chest straight on (owner: take 2 "too big", "not sure about the angle" → A) — IN REVIEW
  content_chest_04: { take: 'content_chest-take7.png', tol: 30, pocket: 4 }, // board-hd-06: reddish oak + bright brass (owner: "blending in the floor") — IN REVIEW
  content_chest_05: { take: 'content_chest-take12.png', tol: 30, pocket: 4, outline: '1e1610' }, // board-hd-06: half the hero's height (owner: "atleast twice as small"), rd_tile__tile_object 32 × 24, a 1-px outline (owner: "make it a bit clearer" → "yes i like this alot") — APPROVED
  content_mimic_06: { take: 'content_mimic-small-take1.png', tol: 30, pocket: 4, outline: '1e1610' }, // board-hd-06: the HD mimic (owner's reference → rd_pro → tile_object at chest size; owner: "take 1 is indeed better"), the chest's 1-px outline — APPROVED
  content_shrine_01: { take: 'content_shrine-take6.png', tol: 30, pocket: 4 }, // the Cursed Shrine, front-on in the room's darker stone (take 6: wall reference + room palette with white) — IN REVIEW
};

for (const [name, { take, tol, pocket = 4, inner, outline }] of Object.entries(PICKED)) {
  const png = PNG.sync.read(fs.readFileSync(`art/gen/candidates/${take}`));
  const { width: W, height: H } = png;
  const ch = png.data.length / (W * H);
  const rgba = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) { for (let c = 0; c < 3; c++) rgba[i * 4 + c] = png.data[i * ch + c]; rgba[i * 4 + 3] = 255; }
  // the take's own background colour (its corner, e.g. #fdfdfd) within `tol`; enclosed near-white art (a pale face) is never reached
  let bg = [rgba[0], rgba[1], rgba[2]];
  const isBg = (j) => Math.abs(rgba[j * 4] - bg[0]) + Math.abs(rgba[j * 4 + 1] - bg[1]) + Math.abs(rgba[j * 4 + 2] - bg[2]) <= tol;
  const seen = new Uint8Array(W * H);
  const fill = (starts) => {
    const region = [], stack = starts.filter((j) => !seen[j] && isBg(j));
    for (const j of stack) seen[j] = 1;
    while (stack.length) {
      const j = stack.pop(); region.push(j);
      const x = j % W, y = (j / W) | 0;
      for (const [nx, ny] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) {
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const n = ny * W + nx; if (seen[n] || !isBg(n)) continue;
        seen[n] = 1; stack.push(n);
      }
    }
    return region;
  };
  const edge = [];
  for (let x = 0; x < W; x++) edge.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) edge.push(y * W, y * W + W - 1);
  for (const j of fill(edge)) rgba[j * 4 + 3] = 0;
  // `inner` (e.g. 'fdfdfd'): RD sometimes paints a frame round the canvas with the real white background inside it — once the
  // frame is gone, the inner background is flooded from every pixel touching it (background only; the art is untouched)
  if (inner) {
    bg = [0, 2, 4].map((k) => parseInt(inner.slice(k, k + 2), 16));
    const next = [];
    for (let j = 0; j < W * H; j++) if (rgba[j * 4 + 3]) {
      const x = j % W, y = (j / W) | 0;
      if ([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([nx, ny]) => nx >= 0 && ny >= 0 && nx < W && ny < H && !rgba[(ny * W + nx) * 4 + 3])) next.push(j);
    }
    for (const j of fill(next)) rgba[j * 4 + 3] = 0;
  }
  // enclosed pockets of the exact background colour (±6), `pocket` px or more (e.g. between a rack's posts, a speck by a shoe)
  const isExact = (j) => Math.abs(rgba[j * 4] - bg[0]) + Math.abs(rgba[j * 4 + 1] - bg[1]) + Math.abs(rgba[j * 4 + 2] - bg[2]) <= 6;
  for (let j = 0; j < W * H; j++) if (!seen[j] && isExact(j)) { const r = fill([j]).filter(isExact); if (r.length >= pocket) for (const k of r) rgba[k * 4 + 3] = 0; }
  // takes that come back transparent already (rd_tile__tile_object) keep RD's alpha: their clear pixels still carry colours
  // (an olive patch beside the chest, dark specks) that must never show
  if (ch === 4) for (let i = 0; i < W * H; i++) if (png.data[i * 4 + 3] < 128) rgba[i * 4 + 3] = 0;
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (rgba[(y * W + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  // `outline` (e.g. '1e1610', the kit's outline brown): a 1-px border round the art, 4-connected, so a small prop reads
  // against the floor (owner 2026-10-23 on the chest: "yes i like this alot"); RD's own pixels stay untouched
  const pad = outline ? 1 : 0;
  const out = new PNG({ width: x1 - x0 + 1 + 2 * pad, height: y1 - y0 + 1 + 2 * pad });
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) out.data.set(rgba.subarray((y * W + x) * 4, (y * W + x) * 4 + 4), ((y - y0 + pad) * out.width + x - x0 + pad) * 4);
  if (outline) {
    const oc = [0, 2, 4].map((k) => parseInt(outline.slice(k, k + 2), 16)), OW = out.width, OH = out.height;
    const solid = (x, y) => x >= 0 && y >= 0 && x < OW && y < OH && out.data[(y * OW + x) * 4 + 3] > 0;
    const ring = [];
    for (let y = 0; y < OH; y++) for (let x = 0; x < OW; x++) if (!solid(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => solid(x + dx, y + dy))) ring.push((y * OW + x) * 4);
    for (const i of ring) out.data.set([...oc, 255], i);
  }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log('wrote', name, `${out.width} × ${out.height}`, 'from', take);
}

/** Clear every opaque pixel not 8-connected to the largest body (loose specks of an animation frame). */
function dropLoose(png) {
  const { width: W, height: H, data } = png, op = (x, y) => x >= 0 && y >= 0 && x < W && y < H && data[(y * W + x) * 4 + 3] >= 128;
  const comp = new Int32Array(W * H).fill(-1), sizes = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!op(x, y) || comp[y * W + x] >= 0) continue;
    const id = sizes.length, stack = [[x, y]];
    comp[y * W + x] = id; sizes.push(0);
    while (stack.length) {
      const [a, b] = stack.pop(); sizes[id]++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (op(a + dx, b + dy) && comp[(b + dy) * W + a + dx] < 0) { comp[(b + dy) * W + a + dx] = id; stack.push([a + dx, b + dy]); }
    }
  }
  const main = sizes.indexOf(Math.max(...sizes));
  for (let i = 0; i < W * H; i++) if (comp[i] >= 0 && comp[i] !== main) data[i * 4 + 3] = 0;
}

/** RD animation sheets (cols × rows of n × n frames, transparent already): sliced in reading order, all frames cropped to their
 * shared bounding box so the loop never jitters, written as <base>_f00… (art/PROMPTS.md batch 19). */
const SHEETS = {
  content_joker: { take: 'content_jester-idle-take1.png', n: 56, cols: 4, rows: 2 }, // the jester's idle (owner: "make him animate a bit") — IN REVIEW
  content_shrine: { take: 'anim/content_shrine-idle-take1.png', n: 56, cols: 4, rows: 2 }, // the shrine's candle flames (owner: "animate the shrine a bit like the flames") — APPROVED
  // anim-01 (owner 2026-10-23: "yea take 3 is definatly the best one"): the golden-rays opening of the approved chest; a fixed
  // box centred on the chest (columns 11–36, floor row 44 in every frame) so it lines up with content_chest_05 — APPROVED
  content_chest_rays: { take: 'anim/content_chest-fx-rays-take3.png', n: 48, cols: 4, rows: 2, box: [4, 3, 43, 44] },
  // board-hd-06 (owner 2026-10-23: "yea this is workable"): the HD mimic's RD breathing loop, teeth held still by
  // scripts/mimic-breathe-fix.mjs; `pick` skips frame 3 (the only 2-px lid lift), the box = content_mimic_06's columns, floor
  // row 43, one row of headroom for the lid — APPROVED
  content_mimic_06: { take: 'anim/content_mimic-breathe-take1-fixed.png', n: 48, cols: 4, rows: 2, box: [8, 15, 38, 43], pick: [0, 1, 2, 4, 5, 6, 7] },
  // board-hd-05 ambience A (owner 2026-10-24: "normal is good, i like it"): the wall sconce's RD flame loop (take 2 of the still,
  // no outline); the box = the sconce's columns, the flame's highest row to the stick's foot — APPROVED
  // `loose`: drop specks not touching the flame (owner 2026-10-24: a pixel "lost" in one frame — frame 7's spark at its top)
  // `fix`: frame 2's wisp above the flame has one pale #fff1b8 pixel that read as a white speck (owner 2026-10-24: "i can still
  // see the white pixel on top of the sconce in one frame") → the wisp's own red
  ambience_sconce: { take: 'anim/ambience-sconce-flame-take1-0.png', n: 32, cols: 4, rows: 2, box: [12, 5, 19, 27], loose: true, fix: [{ frame: 2, x: 4, y: 2, from: 'fff1b8', to: 'c2401c' }] },
};
for (const [base, { take, n, cols, rows, box, pick, loose, fix = [] }] of Object.entries(SHEETS)) {
  const png = PNG.sync.read(fs.readFileSync(`art/gen/candidates/${take}`));
  const frames = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) frames.push([c * n, r * n]);
  if (pick) frames.splice(0, frames.length, ...pick.map((i) => frames[i]));
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (const [fx, fy] of frames) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (png.data[((fy + y) * png.width + fx + x) * 4 + 3] < 128) continue;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (box) { // a fixed crop (e.g. centred on a prop that must line up with its still), covering every frame's art
    if (x0 < box[0] || y0 < box[1] || x1 > box[2] || y1 > box[3]) throw new Error(`${base}: art outside the box`);
    [x0, y0, x1, y1] = box;
  }
  frames.forEach(([fx, fy], i) => {
    const out = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const o = ((fy + y) * png.width + fx + x) * 4;
      const a = png.data[o + 3] < 128 ? 0 : 255; // hard pixel-art alpha
      out.data.set([png.data[o], png.data[o + 1], png.data[o + 2], a], ((y - y0) * out.width + x - x0) * 4);
    }
    if (loose) dropLoose(out); // only the art connected to the frame's main body (8-connected); the art itself is untouched
    for (const f of fix.filter((f) => f.frame === i)) { // a one-pixel detail fix, checked against the colour it replaces
      const o = (f.y * out.width + f.x) * 4, was = [0, 1, 2].map((k) => out.data[o + k].toString(16).padStart(2, '0')).join('');
      if (was !== f.from) throw new Error(`${base} f${i} (${f.x}, ${f.y}) is #${was}, not #${f.from}`);
      out.data.set([0, 2, 4].map((k) => parseInt(f.to.slice(k, k + 2), 16)), o);
    }
    fs.writeFileSync(`art/gen/${base}_f${String(i).padStart(2, '0')}.png`, PNG.sync.write(out));
  });
  console.log('wrote', base, `${frames.length} frames`, `${x1 - x0 + 1} × ${y1 - y0 + 1}`, 'from', take);
}

/** A still from an RD sheet: one frame, only the art connected to its main body (8-connected; loose sparkles of a fading
 * effect dropped), cropped. The art itself is untouched. */
const STILLS = {
  // anim-01: the open chest after the golden rays — the rays sheet's last frame without its fading sparkles — APPROVED
  // `ray`: the rays' colour; its pixels on the body's outer edge are ray stubs still touching it, dropped too (the gold
  // inside the chest is enclosed, so it stays)
  content_chest_open_06: { take: 'anim/content_chest-fx-rays-take3.png', n: 48, cols: 4, frame: 7, ray: 'f8e27a' },
};
for (const [name, { take, n, cols, frame, ray }] of Object.entries(STILLS)) {
  const png = PNG.sync.read(fs.readFileSync(`art/gen/candidates/${take}`));
  const fx = (frame % cols) * n, fy = Math.floor(frame / cols) * n;
  const solid = (x, y) => x >= 0 && y >= 0 && x < n && y < n && png.data[((fy + y) * png.width + fx + x) * 4 + 3] >= 128;
  const comp = new Int32Array(n * n).fill(-1), sizes = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (!solid(x, y) || comp[y * n + x] >= 0) continue;
    const id = sizes.length, stack = [[x, y]]; comp[y * n + x] = id; let size = 0;
    while (stack.length) {
      const [cx, cy] = stack.pop(); size++;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = cx + dx, ny = cy + dy;
        if (solid(nx, ny) && comp[ny * n + nx] < 0) { comp[ny * n + nx] = id; stack.push([nx, ny]); }
      }
    }
    sizes.push(size);
  }
  const main = sizes.indexOf(Math.max(...sizes));
  if (ray) {
    const rc = [0, 2, 4].map((k) => parseInt(ray.slice(k, k + 2), 16));
    const isRay = (x, y) => rc.every((c, k) => png.data[((fy + y) * png.width + fx + x) * 4 + k] === c);
    const kept = (x, y) => x >= 0 && y >= 0 && x < n && y < n && comp[y * n + x] === main;
    for (let changed = true; changed;) {
      changed = false;
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        if (kept(x, y) && isRay(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !kept(x + dx, y + dy))) { comp[y * n + x] = -2; changed = true; }
      }
    }
  }
  let x0 = n, y0 = n, x1 = -1, y1 = -1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (comp[y * n + x] === main) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const out = new PNG({ width: x1 - x0 + 1, height: y1 - y0 + 1 });
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (comp[y * n + x] === main) {
    const o = ((fy + y) * png.width + fx + x) * 4;
    out.data.set([png.data[o], png.data[o + 1], png.data[o + 2], 255], ((y - y0) * out.width + x - x0) * 4);
  }
  fs.writeFileSync(`art/gen/${name}.png`, PNG.sync.write(out));
  console.log('wrote', name, `${out.width} × ${out.height}`, `at ${x0},${y0}`, `(${sizes.length - 1} loose bits dropped)`, 'from', take, 'frame', frame);
}
