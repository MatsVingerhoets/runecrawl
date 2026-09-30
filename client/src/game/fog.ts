/**
 * Fog of war (art/FOG-OF-WAR.md, v2): the visibility model and the cover geometry, pure and tested. The renderer
 * draws two dedicated layers from it — the adjacent-room veil and the cloud fog over hidden cells — and never
 * touches the room sprites. Every fog parameter lives in `FOG`; nothing about the fog is hardcoded in the renderer.
 */
import type { MazeCorridor, MazeLayout } from './mazeLayout';
import { CELL, CORRIDOR_H, CORRIDOR_V, GAP, PITCH, type Rect } from './roomKit';

/** Central fog configuration (tuned with the owner in fog-of-war-05). */
export const FOG = {
  /** cloud fog over HIDDEN cells: opacity of the dense body (hidden cells are not drawn at all, so nothing leaks) */
  cloudOpacity: 1,
  /** cloud tones from the tomb palette: [shadow under a puff, back layer, front puffs, lit top of a puff, outer rim] (owner tried greyer and kept these) */
  cloudTones: [0x1e1712, 0x271e16, 0x33291d, 0x4a4236, 0x3b2f1f],
  /** drift speed of the mist, screen px per second: the edge moves at this speed, the body at a third of it */
  cloudSpeed: 10, // owner, 2026-09-29: quicker than the first 6; the curl of the edge scales with it
  /** how far the edge wanders in and out of the mass, 0–1 (≈ 0.5 → ± 30 px) */
  cloudDrift: 0.55,
  /** front-puff threshold on the dome noise: lower = fewer dark gaps between the puffs of the body (0.5 → 30 % of the
   * body, 0.473 → 24 %; owner, 2026-09-29: "a bit less, like 20 %") */
  cloudPuffCut: 0.473,
  /** softness of the mass outline before the noise acts, screen px: hidden cells + gaps are blurred by this much, so
   * neighbouring cells merge and the corners of the region round off (room shapes stop being readable) */
  cloudSoftness: 64,
  /** apparent pixel size of the mist, screen px: 4 = two kit art pixels (the kit is authored ½ and shown ×2) */
  cloudPixel: 4,
  /** how often the mist is redrawn, like a pixel-art animation; faster while it retreats / closes in */
  cloudFps: 12,
  transitionFps: 20,
  /** the mist never creeps onto a non-hidden room: its rect + this margin (px) is kept clear */
  cloudClearance: 8,
  /** veil over ADJACENT rooms: dark semi-opaque tint, no animation (owner: ≈ 0.55–0.75) */
  veilOpacity: 0.65,
  /** darker veil over REVEALED rooms: shown before, not entered, not next to the current room (owner, 2026-09-29) */
  revealedOpacity: 0.82,
  veilTint: 0x1e1712,
  /** transition lengths, ms: the mist retreats from / closes over a room · the veil lifts off the room entered · a veil
   * darkens / lightens as a room leaves / joins the rooms next to you (slower: a quick small change reads as a flicker) */
  hiddenToAdjacentMs: 650,
  adjacentToVisibleMs: 350,
  veilChangeMs: 700,
} as const;

/**
 * VISIBLE = the team's current room · ADJACENT = an unvisited room joined to it by a corridor (veil) ·
 * REVEALED = any other room the client knows about but the team has not entered (darker veil, no mist) ·
 * DISCOVERED = visited before (no fog) · HIDDEN = grid positions the client knows nothing about (mist).
 */
export type Visibility = 'visible' | 'adjacent' | 'revealed' | 'discovered' | 'hidden';
export interface FogCell {
  x: number;
  y: number;
  visibility: Visibility;
}

/** One entry per grid position of a labyrinth, relative to the current room (which may be in another labyrinth). */
export function fogCells(layout: MazeLayout, currentRoom: string | undefined): FogCell[] {
  const cur = layout.cells.find((c) => c.id !== undefined && c.id === currentRoom);
  // a neighbour is only "next to you" when you can see into it: a corridor joins it to the current room (a room on the
  // other side of a wall is not; owner, 2026-09-29)
  const linked = new Set(cur?.id ? layout.corridors.filter((k) => k.from === cur.id || k.to === cur.id).map((k) => (k.from === cur.id ? k.to : k.from)) : []);
  const adjacent = (id: string) => linked.has(id);
  return layout.cells.map((c) => {
    const visibility: Visibility =
      cur && c === cur ? 'visible' : c.state === 'visited' ? 'discovered' : c.id === undefined ? 'hidden' : adjacent(c.id) ? 'adjacent' : 'revealed';
    return { x: c.x, y: c.y, visibility };
  });
}

/** A cell plus half the gap around it (labyrinth-local screen px): the area a HIDDEN cell hands to the mist. */
const cellCover = (c: FogCell): Rect => ({ x: c.x * PITCH - GAP / 2, y: c.y * PITCH - GAP / 2, w: PITCH, h: PITCH });
/** Cloud cover rects: every HIDDEN cell (+ half gaps, so a corridor into a hidden cell disappears into the fog). */
export const cloudRects = (cells: readonly FogCell[]): Rect[] => cells.filter((c) => c.visibility === 'hidden').map(cellCover);

/** How dark the veil over a room in this state is (0 = none; HIDDEN is covered by the mist instead). */
export const veilAlpha = (v: Visibility): number => (v === 'adjacent' ? FOG.veilOpacity : v === 'revealed' ? FOG.revealedOpacity : 0);

/** Whether a room's content sprites and label show (1) or not (0): a room out of view (REVEALED) keeps only its shape under
 * the darker veil — enemy / chest / key and the label are gone (owner, 2026-09-29). */
export const contentAlpha = (v: Visibility): number => (v === 'revealed' || v === 'hidden' ? 0 : 1);

/** One piece of veil and the cell it belongs to (the renderer tweens each cell's pieces when its state changes). */
export interface VeilPiece {
  x: number;
  y: number;
  rect: Rect;
}

/**
 * Veil pieces: every ADJACENT or REVEALED room (its CELL square, not the gaps around it — a veiled gap is a dark block
 * on the plate) plus the near half of each corridor leading into it, so the corridor darkens toward the destination.
 * `veiled` picks the cells that get one (default: every cell with a veil).
 */
export function veilPieces(
  cells: readonly FogCell[],
  corridors: readonly Pick<MazeCorridor, 'x' | 'y' | 'dir'>[] = [],
  veiled: (c: FogCell) => boolean = (c) => veilAlpha(c.visibility) > 0,
): VeilPiece[] {
  const own = new Set(cells.filter(veiled).map((c) => `${c.x},${c.y}`));
  const pieces: VeilPiece[] = cells.filter(veiled).map((c) => ({ x: c.x, y: c.y, rect: { x: c.x * PITCH, y: c.y * PITCH, w: CELL, h: CELL } }));
  for (const k of corridors) {
    const ox = k.x * PITCH, oy = k.y * PITCH, half = GAP / 2;
    const [ex, ey] = k.dir === 'h' ? [k.x + 1, k.y] : [k.x, k.y + 1];
    if (k.dir === 'h') {
      if (own.has(`${k.x},${k.y}`)) pieces.push({ x: k.x, y: k.y, rect: { x: ox + CELL, y: oy + CORRIDOR_H.y, w: half, h: CORRIDOR_H.h } });
      if (own.has(`${ex},${ey}`)) pieces.push({ x: ex, y: ey, rect: { x: ox + CELL + half, y: oy + CORRIDOR_H.y, w: half, h: CORRIDOR_H.h } });
    } else {
      if (own.has(`${k.x},${k.y}`)) pieces.push({ x: k.x, y: k.y, rect: { x: ox + CORRIDOR_V.x, y: oy + CELL, w: CORRIDOR_V.w, h: half } });
      if (own.has(`${ex},${ey}`)) pieces.push({ x: ex, y: ey, rect: { x: ox + CORRIDOR_V.x, y: oy + CELL + half, w: CORRIDOR_V.w, h: half } });
    }
  }
  return pieces;
}

/** Veil rects of every veiled cell (adjacent + revealed). */
export const veilRects = (cells: readonly FogCell[], corridors: readonly Pick<MazeCorridor, 'x' | 'y' | 'dir'>[] = []): Rect[] =>
  veilPieces(cells, corridors).map((p) => p.rect);

/**
 * The mist mass of one labyrinth as a density field (fog-of-war ticket 3): 1 = deep inside the mist, 0 = clear,
 * sampled every `texel` px over the grid plus a margin. Built from the hidden cells AND the gaps between them in one
 * pass, then blurred by FOG.cloudSoftness — so connected hidden cells are one mass, there are no seams at cell
 * boundaries and the corners of the region are rounded; non-hidden rooms are cut back out (+ FOG.cloudClearance) so
 * the mist never lies on the current or an adjacent room. The renderer thresholds this field against animated noise
 * to get the drifting edge; blending two fields (`blendFogField`) makes the mass retreat and reshape.
 *
 * Off the grid the field is 0: the covers of the outer cells reach half a gap past the grid, so the mass ends in the
 * same drifting cloud edge along the plate frame and toward the boss alcove as everywhere else — except over `hidden`
 * rects (labyrinth-local px): areas off the grid that are hidden too, i.e. the boss room before the team has teleported
 * in (owner, 2026-09-30: blacked out like the unvisited rooms). The field grows to cover them.
 */
export interface FogField {
  /** top-left of the field, labyrinth-local screen px */
  x0: number;
  y0: number;
  /** size in texels */
  w: number;
  h: number;
  texel: number;
  data: Float32Array;
}

/** Field margins around the grid, px (multiples of the texel): room for the edge to bulge past the outer covers. */
export const FOG_FIELD = { texel: 8, margin: 40, right: 48 } as const;

export function fogField(cells: readonly FogCell[], cols: number, rows: number, hidden: readonly Rect[] = []): FogField {
  const { texel, margin, right } = FOG_FIELD;
  const gridW = cols * PITCH - GAP, gridH = rows * PITCH - GAP;
  const pad = GAP / 2; // a hidden rect is covered like a cell: half a gap past its edges
  const x0 = Math.min(-margin, ...hidden.map((r) => Math.floor((r.x - pad - margin) / texel) * texel));
  const y0 = Math.min(-margin, ...hidden.map((r) => Math.floor((r.y - pad - margin) / texel) * texel));
  const xEnd = Math.max(gridW + GAP / 2 + right, ...hidden.map((r) => r.x + r.w + pad + margin));
  const yEnd = Math.max(gridH + margin, ...hidden.map((r) => r.y + r.h + pad + margin));
  const w = Math.ceil((xEnd - x0) / texel), h = Math.ceil((yEnd - y0) / texel);
  const vis = new Map(cells.map((c) => [`${c.x},${c.y}`, c.visibility]));
  const mask = new Float32Array(w * h);
  const clear = new Float32Array(w * h);
  const clearance = FOG.cloudClearance;
  for (let j = 0; j < h; j++) {
    const py = y0 + (j + 0.5) * texel;
    for (let i = 0; i < w; i++) {
      const px = x0 + (i + 0.5) * texel;
      if (hidden.some((r) => px >= r.x - pad && py >= r.y - pad && px <= r.x + r.w + pad && py <= r.y + r.h + pad)) { mask[j * w + i] = 1; continue; }
      const cx = Math.floor((px + GAP / 2) / PITCH), cy = Math.floor((py + GAP / 2) / PITCH);
      const v = vis.get(`${cx},${cy}`);
      // off the grid or outside the labyrinth's shape (no cell there): clear, so the mass has a cloud edge along the frame
      // and around a shape's empty corners too (its covers reach half a gap past the cells)
      if (v === undefined || cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue;
      if (v === 'hidden') mask[j * w + i] = 1;
      else {
        const lx = px - cx * PITCH, ly = py - cy * PITCH; // inside the cell's cover: is this on the room (+ clearance)?
        if (lx >= -clearance && ly >= -clearance && lx <= CELL + clearance && ly <= CELL + clearance) clear[j * w + i] = 1;
      }
    }
  }
  const r = Math.max(1, Math.round(FOG.cloudSoftness / texel / 1.7)); // three box passes of radius r ≈ a gaussian of σ ≈ 1.7 r
  for (let k = 0; k < 3; k++) boxBlur(mask, w, h, r);
  boxBlur(clear, w, h, 1);
  boxBlur(clear, w, h, 1);
  const data = new Float32Array(w * h);
  for (let n = 0; n < data.length; n++) data[n] = mask[n]! * (1 - Math.min(1, clear[n]! * 1.4));
  return { x0, y0, w, h, texel, data };
}

/** a → b by t (0–1): the in-between shape of a mass that is retreating from, or closing over, some rooms. */
export function blendFogField(a: FogField, b: FogField, t: number): FogField {
  if (a.w !== b.w || a.h !== b.h) return b;
  const data = new Float32Array(b.data.length);
  for (let n = 0; n < data.length; n++) data[n] = a.data[n]! + (b.data[n]! - a.data[n]!) * t;
  return { ...b, data };
}

/** Separable box blur in place, edges clamped (so the field stays 1 where the mass runs off the field). */
export function boxBlur(f: Float32Array, w: number, h: number, r: number) {
  const tmp = new Float32Array(Math.max(w, h));
  const d = 2 * r + 1;
  for (let j = 0; j < h; j++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += f[j * w + Math.min(w - 1, Math.max(0, k))]!;
    for (let i = 0; i < w; i++) {
      tmp[i] = acc / d;
      acc += f[j * w + Math.min(w - 1, i + r + 1)]! - f[j * w + Math.max(0, i - r)]!;
    }
    for (let i = 0; i < w; i++) f[j * w + i] = tmp[i]!;
  }
  for (let i = 0; i < w; i++) {
    let acc = 0;
    for (let k = -r; k <= r; k++) acc += f[Math.min(h - 1, Math.max(0, k)) * w + i]!;
    for (let j = 0; j < h; j++) {
      tmp[j] = acc / d;
      acc += f[Math.min(h - 1, j + r + 1) * w + i]! - f[Math.max(0, j - r) * w + i]!;
    }
    for (let j = 0; j < h; j++) f[j * w + i] = tmp[j]!;
  }
}
