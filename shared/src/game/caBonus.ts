import type { EventRules } from './rules.js';
import { grantCaReward } from './pending.js';
import type { Board, PendingReward, RoomId, TeamState } from './types.js';

/**
 * Where a room's optional CA stands for one team (ca-04): still open, earned, or missed — the room's task was done
 * first. Owner 2026-10-15: the CA must be done during the task; once the room is cleared the extra is gone. Owner
 * 2026-10-16: skipping the room (Cloak, Smoke Bomb) does not close it; only clearing the room does.
 */
export type CaBonusState = 'open' | 'done' | 'missed';

export const caBonusState = (state: Pick<TeamState, 'ca' | 'completed'>, room: RoomId): CaBonusState =>
  state.ca.roomBonus.includes(room) ? 'done' : state.completed.includes(room) ? 'missed' : 'open';

/**
 * A completed CA earns the Monster-room bonus (ca-04, §8, `ca.monsterBonusScope` 'in-room') when the team stands in a
 * room whose bonus is that CA and still open: the CA's tier reward is offered there (source `ca-bonus`) and the room is
 * marked done for this team. Never touches the room's own task, progress or completion. Leaving, skipping (Cloak) and coming back keep
 * it open while the task is not done; a done task closes it ('missed') — except `o.justCleared`:
 * the drop that cleared the room landed inside `ca.clearGraceSeconds` (the caller checks), so the same kill's CA still
 * counts. Pure and seeded.
 */
export function caBonusOn(
  board: Board,
  state: TeamState,
  caId: string,
  rules: Parameters<typeof grantCaReward>[1] & Pick<EventRules, 'ca'>,
  rng: () => number,
  /**
   * `claim` (manual-upload-review, owner 2026-11-30): an admin accepted a screenshot claim of this bonus, sent while it
   * was open in `claim.room`: it pays even if the team cleared the room or walked on meanwhile (never twice).
   */
  o: { id: string; now: Date; justCleared?: boolean; claim?: { room: RoomId } },
): { state: TeamState; pending: PendingReward | null } {
  const room = o.claim?.room ?? state.currentRoom, at = caBonusState(state, room);
  if (board.rooms[room]?.caBonus?.caId !== caId || !(at === 'open' || (at === 'missed' && (o.justCleared || o.claim)))) return { state, pending: null };
  const granted = grantCaReward(state, rules, rng, { caId, source: 'ca-bonus', id: o.id, now: o.now });
  return { state: { ...granted.state, ca: { ...granted.state.ca, roomBonus: [...granted.state.ca.roomBonus, room] } }, pending: granted.pending };
}
