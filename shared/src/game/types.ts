/** Pure board + team-state model. No hidden information is stripped here: that is the server's job (fog of war). */

export type RoomId = string;
export type LabyrinthId = string;
export type ItemType = string; // inventory item: 'key:bronze', 'shield', 'dash', 'skip', …

/**
 * One requirement: reach `count` using any of `items` (exact in-game names as Dink reports them,
 * matched case-insensitively). Without `points`, every unit of every listed item counts 1;
 * with `points`, a unit of an item is worth `points[item]` (items missing from the map count 1).
 * Examples: "3x Bones" → { items: ['Bones'], count: 3 }; "2x Nex uniques" → { items: [...all], count: 2 };
 * "100p Zilyana" → { items: [...], count: 100, points: { 'Armadyl hilt': 100, 'Armadyl helmet': 50, … } }.
 */
export interface DropRequirement {
  items: string[];
  count: number;
  points?: Record<string, number>;
}

export interface DropTask {
  title: string;
  /**
   * Alternatives: the task is complete when ANY option is satisfied; an option is satisfied when
   * ALL its requirements are met. "A or B" → [[A], [B]]; "A and B" → [[A, B]].
   */
  options: DropRequirement[][];
}

/** 'teleport': no task; the only way to its labyrinth's boss room (boss-teleport-01). */
export type RoomKind = 'start' | 'task' | 'chest' | 'boss' | 'teleport';

export interface Room {
  id: RoomId;
  labyrinth: LabyrinthId;
  kind: RoomKind;
  name: string;
  /** Position within its labyrinth's grid (renderers lay labyrinths out side by side). */
  x: number;
  y: number;
  /** Required for task/boss rooms; chest and start rooms have no task. */
  task?: DropTask;
  /** Hidden until opened; first team to open takes everything (race rule). */
  chest?: { contents: ItemType[] };
}

export interface Door {
  /** Inventory item that opens it, e.g. 'key:bronze'. */
  key: ItemType;
}

export interface Edge {
  from: RoomId;
  to: RoomId;
  /** Locked doors are shortcuts only: the validator guarantees a keyless route always exists. */
  door?: Door;
  /** Traversable only from → to (trapdoor / one-way tunnel). */
  oneWay?: boolean;
  /** A teleport (teleport room → boss room): always one-way, used with the teleport action — never walked (boss-teleport-01). */
  teleport?: boolean;
}

/** Visual theme of a labyrinth: the raid that gates it (sandstone / mossy stone / vampyre gothic). */
export type LabyrinthTheme = 'toa' | 'cox' | 'tob';

export interface Labyrinth {
  id: LabyrinthId;
  name: string;
  entry: RoomId;
  boss: RoomId;
  theme?: LabyrinthTheme;
  /** Grid labyrinths: cells fill x∈[0,cols), y∈[0,rows) — or only the '#' positions of `mask` when the labyrinth has a
   * shape (board-layouts-01: L, U…); the boss room sits outside the grid (x = cols). */
  grid?: LabyrinthGrid;
}

export interface LabyrinthGrid {
  cols: number;
  rows: number;
  /** One string per row, one char per column: '#' = a room position, '.' = no room (outside the shape). */
  mask?: string[];
}

/** Whether (x, y) is a room position of the grid: inside the bounds and, with a mask, on a '#'. */
export const inShape = (grid: LabyrinthGrid, x: number, y: number): boolean =>
  x >= 0 && y >= 0 && x < grid.cols && y < grid.rows && (!grid.mask || grid.mask[y]?.[x] === '#');

export interface Board {
  id: string;
  name: string;
  /** In play order: the boss of labyrinth n gates the entry of labyrinth n+1. */
  labyrinths: Labyrinth[];
  rooms: Record<RoomId, Room>;
  edges: Edge[];
}

/** Everything the server knows about a team's run. */
export interface TeamState {
  currentRoom: RoomId;
  /** Current room's task complete (or the room has none): the team may move. */
  currentRoomDone: boolean;
  visited: RoomId[];
  /** Rooms whose task this team completed: re-entering one never asks for the drop again. */
  completed: RoomId[];
  /** Drop progress for the current room, item name (lower-case) → count. Reset on move. */
  progress: Record<string, number>;
  inventory: Record<ItemType, number>;
  /** Doors this team has unlocked, as edge keys (see edgeKey). */
  openedDoors: string[];
  /** Board-wide, not per team: chests already emptied. Kept here for pure evaluation; the server persists it per event. */
  finished: boolean;
}

export type EngineResult<T = TeamState> = { ok: true; state: T } | { ok: false; reason: string };
