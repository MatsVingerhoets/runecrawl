import { availableMoves, edgeKey, exits, otherEnd, type MoveOption } from './engine.js';
import type { Board, DropTask, LabyrinthGrid, LabyrinthTheme, Room, RoomId, TeamState } from './types.js';

/** A room as a team is allowed to see it. Never carries chest contents. */
export interface RoomView {
  id: RoomId;
  labyrinth: string;
  kind: Room['kind'];
  name: string;
  x: number;
  y: number;
  visited: boolean;
  /** Passed with a Cloak (item-02): the task was never done, the room never rewards; drawn apart from completed rooms. */
  bypassed?: true;
  task?: DropTask;
  /** Chest present (contents unknown until opened); emptied = already taken by some team. */
  chest?: { emptied: boolean };
  /** A reward sprite to show in the room's right lane (content kit). Not sent by the server yet: which rooms carry one is decided in content-kit-10. */
  reward?: 'key';
  /** The room holds a portal (art/PORTAL.md): a teleport room (boss-teleport-01). */
  portal?: boolean;
  /** Boss rooms: the hidden exit in the back wall (boss-exit-door) — sealed until this team has beaten the boss. The
   * client plays the 'opening' sequence itself when it sees sealed → open. */
  exitDoor?: 'sealed' | 'open';
}

export interface EdgeView {
  from: RoomId;
  to: RoomId;
  oneWay?: boolean;
  /** A teleport (teleport room → boss room); only sent once the team has been to both ends. */
  teleport?: boolean;
  door?: { key: string; open: boolean };
}

export interface TeamToken {
  teamId: string;
  name: string;
  color: string;
  room: RoomId;
  finished: boolean;
  roomsVisited: number;
}

export interface TeamView {
  /** Labyrinth names + grid size only: entry/boss room ids would reveal unexplored rooms. */
  board: { id: string; name: string; labyrinths: { id: string; name: string; theme?: LabyrinthTheme; grid?: LabyrinthGrid }[] };
  rooms: RoomView[];
  edges: EdgeView[];
  state: {
    currentRoom: RoomId;
    currentRoomDone: boolean;
    progress: Record<string, number>;
    inventory: Record<string, number>;
    finished: boolean;
    moves: MoveOption[];
    /** The team state's write counter; sent back with every action so a stale click is refused (sys-16). */
    rev: number;
  };
}

/** Rooms a team knows about: everything visited plus every room adjacent to a visited one. A teleport does not
 * reveal where it leads: the boss room stays blacked out until the team arrives (owner, 2026-09-30). */
export function visibleRooms(board: Board, state: TeamState): Set<RoomId> {
  const seen = new Set<RoomId>(state.visited);
  for (const id of state.visited) for (const e of exits(board, id)) if (!e.teleport) seen.add(otherEnd(e, id));
  return seen;
}

/**
 * Fog-of-war projection of the authoritative state. This is the ONLY shape that may leave the server.
 * `revealAll` (admin preview only) exposes every room and edge; chest contents stay hidden even then.
 */
export function buildTeamView(board: Board, state: TeamState, emptiedChests: readonly RoomId[], revealAll = false): TeamView {
  const visible = revealAll ? new Set<RoomId>(Object.keys(board.rooms)) : visibleRooms(board, state);
  const rooms: RoomView[] = [...visible].map((id) => {
    const r = board.rooms[id]!;
    const view: RoomView = { id, labyrinth: r.labyrinth, kind: r.kind, name: r.name, x: r.x, y: r.y, visited: state.visited.includes(id) };
    if (r.task) view.task = r.task;
    if (state.bypassed.includes(id)) view.bypassed = true;
    if (r.chest) view.chest = { emptied: emptiedChests.includes(id) };
    if (r.kind === 'teleport') view.portal = true;
    if (r.kind === 'boss') view.exitDoor = state.completed.includes(id) ? 'open' : 'sealed';
    return view;
  });
  // Only openings of VISITED cells are known: an edge between two merely-adjacent cells would reveal a wall layout.
  const edges: EdgeView[] = board.edges
    .filter((e) => visible.has(e.from) && visible.has(e.to) && (revealAll || state.visited.includes(e.from) || state.visited.includes(e.to)))
    .map((e) => {
      const v: EdgeView = { from: e.from, to: e.to };
      if (e.oneWay) v.oneWay = true;
      if (e.teleport) v.teleport = true;
      if (e.door) v.door = { key: e.door.key, open: state.openedDoors.includes(edgeKey(e.from, e.to)) };
      return v;
    });
  return {
    board: { id: board.id, name: board.name, labyrinths: board.labyrinths.map(({ id, name, theme, grid }) => ({ id, name, ...(theme ? { theme } : {}), ...(grid ? { grid } : {}) })) },
    rooms,
    edges,
    state: {
      currentRoom: state.currentRoom,
      currentRoomDone: state.currentRoomDone,
      progress: state.progress,
      inventory: state.inventory,
      finished: state.finished,
      moves: availableMoves(board, state),
      rev: state.rev,
    },
  };
}
