/**
 * Cursed Shrine (room-types-10, `docs/DUNGEON-SYSTEMS.md` §7): a team may wake the shrine. Its next boss task asks
 * `shrine.bossDelta` more (a `next-boss` task modifier, bound on arrival at the boss) and that boss's reward gets
 * `shrine.reward` (a `next-boss` reward modifier: extra rolls, a minimum rarity, a legendary bonus). Only this team; one
 * curse at a time; each shrine once per team (`TeamState.specialUses[room]`). Pure.
 */
import type { EventRules } from './rules.js';
import type { Board, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'shrine'>;

/** Whether this team has woken the shrine `room` already. */
export const shrineUsed = (state: Pick<TeamState, 'specialUses'>, room: RoomId): boolean => (state.specialUses[room] ?? 0) > 0;

/** Wakes the shrine the team stands in (`POST /api/game/room-action` shrine `wake`). Any refusal changes nothing. */
export function wakeShrine(board: Board, state: TeamState, rules: Rules, id: string): { ok: true; state: TeamState } | { ok: false; reason: string } {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'shrine') return { ok: false, reason: 'there is no shrine here' };
  if (shrineUsed(state, room.id)) return { ok: false, reason: 'your team has woken this shrine already' };
  if (state.shrine) return { ok: false, reason: "your team already carries a shrine's curse" };
  const { extraRolls, minRarity, legendaryChanceBonus } = rules.shrine.reward;
  return {
    ok: true,
    state: {
      ...state,
      shrine: { room: room.id },
      taskModifiers: [...state.taskModifiers, { id: `${id}:task`, target: 'next-boss', delta: rules.shrine.bossDelta, source: 'cursed-shrine' }],
      rewardModifiers: [...state.rewardModifiers, { id: `${id}:reward`, target: 'next-boss', extraRolls, minRarity, legendaryChanceBonus, source: 'cursed-shrine' }],
      specialUses: { ...state.specialUses, [room.id]: (state.specialUses[room.id] ?? 0) + 1 },
    },
  };
}
