import { normalizeState, type Board, type RoomId, type TeamState } from '@runecrawl/shared';

/**
 * Dev-only "free move": step along ANY passage touching the current room — task not done, locked door, one-way
 * against the arrow, finished team — so the board (fog, transitions, rooms) can be walked without drops or keys.
 * Walls still count: only rooms joined to the current one by an edge are reachable. Never used by the game API.
 */
export function freeMove(board: Board, state: TeamState, to: RoomId): { ok: true; state: TeamState } | { ok: false; reason: string } {
  const edge = board.edges.find((e) => (e.from === state.currentRoom && e.to === to) || (e.to === state.currentRoom && e.from === to));
  const room = board.rooms[to];
  if (!edge || !room) return { ok: false, reason: `${to} is not connected to ${state.currentRoom}` };
  return {
    ok: true,
    state: normalizeState(board, {
      ...state,
      currentRoom: to,
      currentRoomDone: !room.task || state.completed.includes(to),
      progress: {},
      visited: state.visited.includes(to) ? state.visited : [...state.visited, to],
    }),
  };
}
