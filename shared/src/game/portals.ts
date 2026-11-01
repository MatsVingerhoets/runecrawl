import type { Board, EngineResult, RoomId, TeamState } from './types.js';
import { relocate } from './engine.js';
import { cryptHolds } from './crypt.js';

/**
 * Ancient Portals (room-types-15, linked pairs since portal-links-01). Every portal has one partner in its labyrinth
 * (`Room.portalLink`); standing on a portal the team may travel to its partner — free, unlimited, both ways, even if the
 * partner was never visited (owner 2026-11-01; the old "any portal you have woken" travel is gone). Travel lands by the
 * normal arrival rules (`relocate`): it is not a walk, so edges and barriers do not matter, but leaving settles exactly as
 * walking out does (offers, Hall trial, vault on arrival). Walking into a portal still wakes it (`TeamState.portals`,
 * the sprite's glow).
 */
export const isPortal = (board: Board, room: RoomId): boolean => board.rooms[room]?.kind === 'ancient-portal';

export const portalAwake = (state: TeamState, room: RoomId): boolean => state.portals.includes(room);

/** Where the portal the team stands on leads: its partner, or nothing. */
export function portalDestinations(board: Board, state: TeamState): RoomId[] {
  const here = state.currentRoom;
  const link = board.rooms[here]?.portalLink;
  if (state.finished || !isPortal(board, here) || !link || !isPortal(board, link)) return [];
  return [link];
}

export function portalTravel(board: Board, state: TeamState, to: RoomId): EngineResult {
  const here = state.currentRoom;
  if (state.finished) return { ok: false, reason: 'your team has finished' };
  if (!isPortal(board, here)) return { ok: false, reason: 'you are not at a portal' };
  const held = cryptHolds(state);
  if (held) return { ok: false, reason: held };
  if (!isPortal(board, to)) return { ok: false, reason: 'there is no portal there' };
  if (!portalDestinations(board, state).includes(to)) return { ok: false, reason: 'this portal leads elsewhere' };
  return relocate(board, state, to);
}
