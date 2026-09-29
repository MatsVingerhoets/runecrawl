/**
 * Fog of war (art/FOG-OF-WAR.md, v2): the visibility model and the cover geometry, pure and tested. The renderer
 * draws two dedicated layers from it — the adjacent-room veil and the cloud fog over hidden cells — and never
 * touches the room sprites. Every fog parameter lives in `FOG`; nothing about the fog is hardcoded in the renderer.
 */
import type { MazeLayout } from './mazeLayout';
import { GAP, PITCH, type Rect } from './roomKit';

/** Central fog configuration (tuned with the owner in fog-of-war-05). */
export const FOG = {
  /** cloud fog over HIDDEN cells: opacity of the stacked layers (hidden cells are not drawn at all, so nothing leaks) */
  cloudOpacity: 1,
  /** cloud tint: muted charcoal-brown from the tomb palette */
  cloudTint: 0x1e1712,
  /** cloud drift speed, screen px per second (ticket 2) */
  cloudSpeed: 4,
  /** cloud drift / noise strength, 0–1 (ticket 2) */
  cloudDrift: 0.5,
  /** number of animated cloud layers (ticket 2) */
  cloudLayers: 3,
  /** veil over ADJACENT rooms: dark semi-opaque tint, no animation (owner: ≈ 0.55–0.75) */
  veilOpacity: 0.65,
  veilTint: 0x1e1712,
  /** transition lengths, ms (ticket 4) */
  hiddenToAdjacentMs: 500,
  adjacentToVisibleMs: 350,
} as const;

/**
 * VISIBLE = the team's current room · ADJACENT = a room directly N/E/S/W of it that is not visited yet (veil) ·
 * DISCOVERED = visited before (no fog) · HIDDEN = everything else, including rooms the client knows about that are
 * not adjacent to the current room, and empty grid positions (clouds).
 */
export type Visibility = 'visible' | 'adjacent' | 'discovered' | 'hidden';
export interface FogCell {
  x: number;
  y: number;
  visibility: Visibility;
}

/** One entry per grid position of a labyrinth, relative to the current room (which may be in another labyrinth). */
export function fogCells(layout: MazeLayout, currentRoom: string | undefined): FogCell[] {
  const cur = layout.cells.find((c) => c.id !== undefined && c.id === currentRoom);
  const adjacent = (x: number, y: number) => !!cur && Math.abs(cur.x - x) + Math.abs(cur.y - y) === 1;
  return layout.cells.map((c) => {
    const visibility: Visibility =
      cur && c === cur ? 'visible' : c.state === 'visited' ? 'discovered' : c.id !== undefined && adjacent(c.x, c.y) ? 'adjacent' : 'hidden';
    return { x: c.x, y: c.y, visibility };
  });
}

/** A cell plus half the gap around it (labyrinth-local screen px): covers merge seamlessly and reach the far half of a corridor. */
const cellCover = (c: FogCell): Rect => ({ x: c.x * PITCH - GAP / 2, y: c.y * PITCH - GAP / 2, w: PITCH, h: PITCH });
/** Cloud cover rects: every HIDDEN cell (+ half gaps, so a corridor into a hidden cell disappears into the fog). */
export const cloudRects = (cells: readonly FogCell[]): Rect[] => cells.filter((c) => c.visibility === 'hidden').map(cellCover);
/** Veil rects: every ADJACENT cell (+ half gaps, so the corridor into it is dimmed near the destination). */
export const veilRects = (cells: readonly FogCell[]): Rect[] => cells.filter((c) => c.visibility === 'adjacent').map(cellCover);
