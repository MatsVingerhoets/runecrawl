/**
 * Swap Stone (item-05, `docs/DUNGEON-SYSTEMS.md` §3 row 18): two teams trade places. Pure rules; the server applies
 * them under both row locks after the hostile chain (a Portal Anchor or Shield on the target stops it; the Mirror never
 * reflects a relocation — a reflected swap is the same swap).
 */
import { cryptHolds } from './crypt.js';
import { relocate } from './engine.js';
import type { Board, TeamState } from './types.js';

const NOT_SWAPPABLE: Record<string, string> = { boss: 'a boss room', teleport: 'a teleport room' };

/** Why `user` cannot swap places with `other` right now, or null when the swap may go ahead. */
export function swapReason(board: Board, user: TeamState, other: TeamState): string | null {
  if (user.finished) return 'your team has finished';
  if (other.finished) return 'that team has finished';
  const here = board.rooms[user.currentRoom];
  const there = board.rooms[other.currentRoom];
  if (!here || !there) return 'no room to swap';
  if (here.labyrinth !== there.labyrinth) return 'that team is in another labyrinth';
  if (here.id === there.id) return 'you are in the same room already';
  if (NOT_SWAPPABLE[here.kind]) return `not out of ${NOT_SWAPPABLE[here.kind]}`;
  if (NOT_SWAPPABLE[there.kind]) return `not into ${NOT_SWAPPABLE[there.kind]}`;
  if (cryptHolds(user)) return 'a crypt holds your team here';
  if (cryptHolds(other)) return 'a crypt holds that team where it is';
  if (here.kind === 'crypt' || there.kind === 'crypt') return 'nobody is swapped into a crypt'; // §7a: it is entered with the Bone Rune only
  if (user.trial?.room === user.currentRoom) return 'a trial holds your team here';
  if (other.trial?.room === other.currentRoom) return 'a trial holds that team where it is';
  return null;
}

/**
 * Both teams arrive in the other's room by the normal relocation rules (`relocate`: progress reset, fight abandoned,
 * `previousRoom` set, done on arrival only if that team itself completed or bypassed the room).
 */
export function swapTeams(board: Board, user: TeamState, other: TeamState): { ok: true; user: TeamState; other: TeamState } | { ok: false; reason: string } {
  const reason = swapReason(board, user, other);
  if (reason) return { ok: false, reason };
  const a = relocate(board, user, other.currentRoom);
  const b = relocate(board, other, user.currentRoom);
  if (!a.ok) return a;
  if (!b.ok) return b;
  return { ok: true, user: a.state, other: b.state };
}
