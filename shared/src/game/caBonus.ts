import type { EventRules } from './rules.js';
import { grantCaReward } from './pending.js';
import type { Board, PendingReward, RoomId, TeamState } from './types.js';

/** Where a room's optional CA stands for one team (ca-04): still open, earned, or lost by passing the room with a Cloak. */
export type CaBonusState = 'open' | 'done' | 'forfeited';

export const caBonusState = (state: Pick<TeamState, 'ca' | 'bypassed'>, room: RoomId): CaBonusState =>
  state.ca.roomBonus.includes(room) ? 'done' : state.bypassed.includes(room) ? 'forfeited' : 'open';

/**
 * A completed CA earns the Monster-room bonus (ca-04, §8, `ca.monsterBonusScope` 'in-room') when the team stands in a
 * room whose bonus is that CA and still open: the CA's tier reward is offered there (source `ca-bonus`) and the room is
 * marked done for this team. Never touches the room's own task, progress or completion. Leaving and coming back keeps
 * it open; a Cloak pass forfeits it. Pure and seeded.
 */
export function caBonusOn(board: Board, state: TeamState, caId: string, rules: Parameters<typeof grantCaReward>[1] & Pick<EventRules, 'ca'>, rng: () => number, o: { id: string; now: Date }): { state: TeamState; pending: PendingReward | null } {
  const room = state.currentRoom;
  if (board.rooms[room]?.caBonus?.caId !== caId || caBonusState(state, room) !== 'open') return { state, pending: null };
  const granted = grantCaReward(state, rules, rng, { caId, source: 'ca-bonus', id: o.id, now: o.now });
  return { state: { ...granted.state, ca: { ...granted.state.ca, roomBonus: [...granted.state.ca.roomBonus, room] } }, pending: granted.pending };
}
