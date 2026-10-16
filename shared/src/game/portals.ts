import type { Board, EngineResult, RoomId, TeamState } from './types.js';
import { relocate } from './engine.js';
import { cryptHolds } from './crypt.js';

/**
 * Ancient Portals (room-types-15). Walking into a portal room wakes it for this team only (`TeamState.portals`, set on
 * arrival). From an awake portal the team travels to any other awake portal of the same labyrinth — free and unlimited
 * (owner 2026-10-16) — and lands by the normal arrival rules (`relocate`): it is not a walk, so edges and barriers do
 * not matter, but leaving settles exactly as walking out does (offers, Hall trial, vault on arrival).
 */
export const isPortal = (board: Board, room: RoomId): boolean => board.rooms[room]?.kind === 'ancient-portal';

export const portalAwake = (state: TeamState, room: RoomId): boolean => state.portals.includes(room);

/** The awake portals the team can travel to from where it stands (none unless it stands on an awake portal). Sorted. */
export function portalDestinations(board: Board, state: TeamState): RoomId[] {
  const here = state.currentRoom;
  if (state.finished || !isPortal(board, here) || !portalAwake(state, here)) return [];
  const lab = board.rooms[here]!.labyrinth;
  return state.portals.filter((id) => id !== here && isPortal(board, id) && board.rooms[id]!.labyrinth === lab).sort();
}

export function portalTravel(board: Board, state: TeamState, to: RoomId): EngineResult {
  const here = state.currentRoom;
  if (state.finished) return { ok: false, reason: 'your team has finished' };
  if (!isPortal(board, here)) return { ok: false, reason: 'you are not at a portal' };
  const held = cryptHolds(state);
  if (held) return { ok: false, reason: held };
  if (!isPortal(board, to)) return { ok: false, reason: 'there is no portal there' };
  if (board.rooms[to]!.labyrinth !== board.rooms[here]!.labyrinth) return { ok: false, reason: 'the portals only reach within their labyrinth' };
  if (!portalAwake(state, to)) return { ok: false, reason: 'your team has not woken that portal yet' };
  if (!portalDestinations(board, state).includes(to)) return { ok: false, reason: 'find another portal first' };
  return relocate(board, state, to);
}
