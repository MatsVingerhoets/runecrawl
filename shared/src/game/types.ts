/** Pure board + team-state model. No hidden information is stripped here: that is the server's job (fog of war). */

export type RoomId = string;
export type LabyrinthId = string;
export type ItemType = string; // inventory item: 'key:bronze', 'shield', 'dash', 'skip', …

export interface DropRequirement {
  /** Exact in-game item name as Dink reports it (case-insensitive match). */
  item: string;
  count: number;
}

export interface DropTask {
  title: string;
  /** All requirements must be met to complete the room. */
  requires: DropRequirement[];
}

export type RoomKind = 'start' | 'task' | 'chest' | 'boss';

export interface Room {
  id: RoomId;
  labyrinth: LabyrinthId;
  kind: RoomKind;
  name: string;
  /** Grid position for rendering. */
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
}

export interface Labyrinth {
  id: LabyrinthId;
  name: string;
  entry: RoomId;
  boss: RoomId;
}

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
