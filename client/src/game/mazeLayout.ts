/**
 * Maze layout (room-kit ticket 11): turns the client's view of a labyrinth — rooms with grid
 * positions, the edges it knows about, which rooms count as known — into the per-cell room data the
 * renderer assembles from (owner's structure: `{ x, y, north, east, south, west, floorVariant,
 * overlays }`) plus the list of corridors to draw in the gaps. Pure, so it is unit-tested; the
 * renderer only turns cells and corridors into sprites.
 *
 * Rules: rooms never touch — connected neighbours are joined through a corridor in the 48px gap
 * (art/ROOM-KIT.md, Corridors). A side is open when the room is known and the client knows an edge
 * to that neighbour. A corridor is drawn when either end is known; its dim is the brighter of the
 * two rooms. Unknown positions are silhouettes: closed, no wear, no content.
 */
import { corridorTrickleSources, trickleSources, type TrickleSource } from './sandTrickle';
import { configParts, corridorOverlayParts, corridorParts, FLOORS, floorVariantFor, overlayParts, resolveContent, sconceParts, type Part, type RewardKind, type RoomContentConfig, type RoomKindLike, type RoomSpec, wearLevelFor, type WearLevel } from './roomKit';

export interface LayoutRoom {
  id: string;
  x: number;
  y: number;
  /** the room's label (task title, "Chest", "Entrance"…) */
  name?: string;
  kind?: RoomKindLike;
  chest?: { emptied: boolean; mimic?: object };
  bait?: { known?: true };
  /** a reward to show in the room's right lane */
  reward?: RewardKind;
  /** the enemy sprite name of a task room */
  enemy?: string;
  /** what an item revealed about a room out of view (sys-06): kind, content (kind + task / chest) or exits only */
  intel?: { kind?: true; content?: true; exits?: true };
}
export interface LayoutEdge {
  from: string;
  to: string;
  /** a door on the edge (locked while `open` is false) — drawn as its barrier (barrier-04) */
  door?: { open: boolean };
}

export type FogState = 'unknown' | 'known' | 'visited';
/** Fog tint per state (unknown = silhouette). */
export const FOG_DIM: Record<FogState, number> = { unknown: 0.34, known: 0.55, visited: 1 };

export interface MazeCell extends RoomSpec {
  x: number;
  y: number;
  /** The room at this position, if the client knows one. */
  id?: string;
  state: FogState;
  /** Intel on an unvisited room (sys-06): 'content' shows the task / chest, 'kind' the room's kind sprite, 'exits' openings only. */
  intel?: 'kind' | 'content' | 'exits';
  /** Stable key for hashes (the room id, else the grid position). */
  key: string;
  level: WearLevel;
  overlays: Part[];
  /** board-hd-05 ambience C: where sand trickles down the top wall (sandTrickle.ts), none in most rooms */
  trickles: TrickleSource[];
  /** What the room shows (content-kit 10): sprites per lane, label, marker — data, no Pixi. Empty label + no sprites for unknown positions. */
  config: RoomContentConfig;
  /** The content-layer sprite parts of `config` (each on its slot's contact point), drawn above the wear, below the label. */
  content: Part[];
}

export interface MazeCorridor {
  /** Room on the west (horizontal) / north (vertical) side; parts are relative to its cell origin. */
  from: string;
  to: string;
  x: number;
  y: number;
  dir: 'h' | 'v';
  state: FogState;
  parts: Part[];
  /** board-hd-05 ambience C: where sand trickles down its wall (horizontal corridors only), none in most */
  trickles: TrickleSource[];
}

export interface MazeLayout {
  cells: MazeCell[];
  corridors: MazeCorridor[];
}

const brighter = (a: FogState, b: FogState): FogState => (FOG_DIM[a] >= FOG_DIM[b] ? a : b);

/**
 * @param labId      the labyrinth (used in position keys so two labyrinths never share a hash)
 * @param cols,rows  the grid
 * @param rooms      the rooms the client knows, with positions
 * @param edges      the edges the client knows (either direction)
 * @param visited    room id → whether the team has visited it (a known-but-unvisited room is 'known')
 * @param available  atlas frame names that exist (floors and overlays are only picked from these)
 * @param inShape    whether a grid position is part of the labyrinth's shape (board-layouts-01); positions outside it
 *                   get no cell at all — no room, no mist (default: the whole rectangle)
 */
export function mazeLayout(
  labId: string,
  cols: number,
  rows: number,
  rooms: readonly LayoutRoom[],
  edges: readonly LayoutEdge[],
  visited: (id: string) => boolean,
  available: readonly string[],
  inShape: (x: number, y: number) => boolean = () => true,
): MazeLayout {
  const byPos = new Map<string, LayoutRoom>();
  for (const r of rooms) byPos.set(`${r.x},${r.y}`, r);
  const linked = new Set<string>();
  for (const e of edges) { linked.add(`${e.from}>${e.to}`); linked.add(`${e.to}>${e.from}`); }
  const connected = (a: LayoutRoom | undefined, b: LayoutRoom | undefined) => !!a && !!b && linked.has(`${a.id}>${b.id}`);
  const stateOf = (r: LayoutRoom | undefined): FogState => (!r ? 'unknown' : visited(r.id) ? 'visited' : 'known');
  const floors = FLOORS.filter((f) => available.includes(f));
  const overlayNames = available.filter((n) => n.startsWith('overlay_'));

  const cells: MazeCell[] = [];
  const corridors: MazeCorridor[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!inShape(x, y)) continue;
      const r = byPos.get(`${x},${y}`);
      const state = stateOf(r);
      const key = r?.id ?? `${labId}:${x},${y}`;
      const open = (dx: number, dy: number) => state !== 'unknown' && connected(r, byPos.get(`${x + dx},${y + dy}`));
      const intel = r && state !== 'visited' && r.intel ? (r.intel.content ? 'content' : r.intel.kind ? 'kind' : r.intel.exits ? 'exits' : undefined) : undefined;
      // a bare position or exits-only room has no kind: nothing to draw inside (sys-06)
      const config: RoomContentConfig = r && state !== 'unknown' && (r.kind || r.name || r.enemy)
        ? resolveContent({ kind: r.kind ?? 'task', chestEmptied: r.chest?.emptied, chestMimic: !!r.chest?.mimic, baitMimic: !!r.bait?.known, reward: r.reward, enemy: r.enemy }, available, r.name ?? '', state === 'known' ? 'unknown' : undefined)
        : { type: 'empty', label: '' };
      const doors = { north: open(0, -1), east: open(1, 0), south: open(0, 1), west: open(-1, 0) };
      const content = configParts(config);
      const sconces = sconceParts(key, available, doors);
      cells.push({
        x, y, id: r?.id, state, key, ...(intel ? { intel } : {}),
        ...doors,
        floorVariant: floorVariantFor(key, floors) ?? FLOORS[0],
        level: wearLevelFor(key),
        // room-types-17: no wear under a room's props (a rubble pile under the tool rack)
        // board-hd-05: the wall sconces first, and no wear under them either
        overlays: state === 'unknown' ? [] : [...sconces, ...overlayParts(key, overlayNames, doors).filter((o) => ![...content, ...sconces].some((c) => o.x < c.x + c.w && c.x < o.x + o.w && o.y < c.y + c.h && c.y < o.y + o.h))],
        trickles: state === 'unknown' ? [] : trickleSources(key, doors, sconces.length > 0),
        config,
        content,
      });
      if (!r) continue;
      for (const [dx, dy, dir] of [[1, 0, 'h'], [0, 1, 'v']] as const) {
        const n = byPos.get(`${x + dx},${y + dy}`);
        if (!n || !connected(r, n)) continue;
        const s = brighter(stateOf(r), stateOf(n));
        if (s === 'unknown') continue;
        corridors.push({ from: r.id, to: n.id, x, y, dir, state: s, parts: [...corridorParts(dir), ...corridorOverlayParts(`${r.id}:${dir}`, dir, overlayNames)], trickles: corridorTrickleSources(`${r.id}:${dir}`, dir) });
      }
    }
  }
  return { cells, corridors };
}
