/**
 * Bait Chest (room-types-07, owner 2026-10-17: option B). A team leaves a fake mimic in a Monster Room it completed
 * (`TeamState.traps`). It catches **every rival team** that walks in without having done the room: that team must beat
 * the bait (an encounter on a mimic task) before its drops count for the room. Each team fights it once — beaten (or
 * blocked by a Shield) it is done for that team (`TeamState.baited`); walking out drops the fight and the bait catches
 * the team again when it comes back. It pays nothing. One trap per room. Pure: the server finds the traps.
 */
import { resolveHostile } from './hostile.js';
import { mimicTask } from './mimic.js';
import { taskComplete } from './engine.js';
import type { EventRules } from './rules.js';
import type { Board, RoomId, TeamState } from './types.js';

/** A placed trap: its room and the team that placed it. */
export interface BaitTrap {
  room: RoomId;
  team: string;
}

/** Why the team may not leave a Bait Chest in `room` (null = it may). `trapped`: rooms that already hold a trap. */
export function baitPlaceReason(board: Board, state: TeamState, room: RoomId, trapped: ReadonlySet<RoomId>): string | null {
  const r = board.rooms[room];
  if (!r || r.kind !== 'task' || !r.task) return 'pick a Monster Room';
  if (!state.completed.includes(room) || state.bypassed.includes(room)) return 'pick a Monster Room your team completed';
  if (trapped.has(room)) return 'that room already holds a Bait Chest';
  return null;
}

/** Leave the trap: the placer remembers its room (the board shows it to the placer). */
export const placeBait = (state: TeamState, room: RoomId): TeamState => ({ ...state, traps: [...state.traps, room] });

export type BaitSpring = { state: TeamState; trap: BaitTrap; outcome: 'applied' | 'blocked:shield' } | null;

/**
 * The team just arrived (`before` → `after` changed rooms): a rival's trap there catches it, unless the team did the
 * room, already fought this bait, or its Shield blocks it (spent; the bait is done for the team).
 */
export function springBait(board: Board, teamId: string, before: TeamState, after: TeamState, traps: readonly BaitTrap[], rules: Pick<EventRules, 'hostile' | 'mimic'>): BaitSpring {
  const room = after.currentRoom;
  if (room === before.currentRoom || after.finished) return null;
  const trap = traps.find((t) => t.room === room && t.team !== teamId);
  if (!trap) return null;
  if (after.completed.includes(room) || after.bypassed.includes(room) || after.baited.includes(room) || after.encounter) return null;
  const task = mimicTask(board, room, rules);
  if (!task) return null;
  const res = resolveHostile('trap', after.inventory, {}, rules);
  if (!res.lands) {
    const spent = res.spent[0]!.item;
    return { state: { ...after, inventory: { ...after.inventory, [spent]: (after.inventory[spent] ?? 0) - 1 }, baited: [...after.baited, room] }, trap, outcome: 'blocked:shield' };
  }
  return { state: { ...after, encounter: { kind: 'bait', room, task, progress: {} }, intel: { ...after.intel, [room]: { ...after.intel[room], bait: true } } }, trap, outcome: 'applied' };
}

/** The step `before` → `after` (one drop routed) beat the bait: the fight ends, the room's task counts from now on. */
export function baitDoneOn(before: TeamState, after: TeamState): TeamState {
  const fight = after.encounter;
  if (!fight || fight.kind !== 'bait' || !before.encounter || !taskComplete(fight.task, fight.progress)) return after;
  return { ...after, encounter: null, baited: after.baited.includes(fight.room) ? after.baited : [...after.baited, fight.room] };
}
