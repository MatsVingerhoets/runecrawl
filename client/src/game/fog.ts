/**
 * Fog of war (art/FOG-OF-WAR.md): the visibility model and the cover geometry, pure and tested. The renderer
 * draws a dedicated fog layer from `fogRects()`; the room sprites are never touched. Every fog parameter lives in
 * `FOG` — nothing about the fog is hardcoded in the renderer.
 */
import type { FogState, MazeLayout } from './mazeLayout';
import { GAP, PITCH, type Rect } from './roomKit';

/** Central fog configuration (fog-of-war ticket 0; tuned in ticket 4). */
export const FOG = {
  /** cover opacity (1 = nothing underneath can read) */
  opacity: 1,
  /** colour of the cover / tint of the fog textures: muted charcoal-brown from the tomb palette */
  tint: 0x1e1712,
  /** drift speed of the fog layers, screen px per second (ticket 1) */
  speed: 4,
  /** drift / noise strength, 0–1 (ticket 1) */
  drift: 0.5,
  /** number of animated fog layers (ticket 1) */
  layers: 2,
  /** reveal transition length in ms (ticket 3) */
  revealMs: 500,
} as const;

/** Visibility of a grid cell, from game data (the team's view → mazeLayout), never from the renderer. */
export type Visibility = 'undiscovered' | 'discovered' | 'known';
export interface FogCell {
  x: number;
  y: number;
  /** false → covered by fog */
  discovered: boolean;
  visibility: Visibility;
}

/** unknown → undiscovered (fogged); visited → discovered; known (adjacent, not visited) → the optional third state: visible, darker tint, no fog. */
export const visibilityOf = (state: FogState): Visibility => (state === 'unknown' ? 'undiscovered' : state === 'visited' ? 'discovered' : 'known');

/** One entry per grid position of a labyrinth. */
export function fogCells(layout: MazeLayout): FogCell[] {
  return layout.cells.map((c) => {
    const visibility = visibilityOf(c.state);
    return { x: c.x, y: c.y, discovered: visibility !== 'undiscovered', visibility };
  });
}

/**
 * Cover rects (labyrinth-local screen px) for the fog layer: every undiscovered cell plus half the gap on each
 * side, so adjacent undiscovered cells merge into one area and the fog's edge toward a discovered cell sits in the
 * middle of the gap (no corridor exists there — the server only sends edges between visible rooms).
 */
export function fogRects(cells: readonly FogCell[]): Rect[] {
  return cells.filter((c) => !c.discovered).map((c) => ({ x: c.x * PITCH - GAP / 2, y: c.y * PITCH - GAP / 2, w: PITCH, h: PITCH }));
}
