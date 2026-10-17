/**
 * Chests and mimics (room-types-04, `docs/DUNGEON-SYSTEMS.md` §7 chest row). Owner 2026-10-17: every team loots every
 * chest once, its own roll from the `general` pool (as many items as the chest's `contents`); a mimic is every team's
 * own fight — no race, no reservation. Opening a mimic reveals it to the team (`intel[room].mimic`) and gives nothing;
 * Fight starts the team's encounter on the chest's `mimicTask`; its drops go to the encounter before anything else
 * (sys-10); done → `mimic.fightItems` general items pop up as one offer and the chest is this team's emptied.
 * Walking out drops the fight (its progress too): the mimic waits for the next try. Pure and seeded.
 */
import { buildOffer } from './pending.js';
import { roll } from './rewards.js';
import { taskComplete } from './engine.js';
import type { EventRules } from './rules.js';
import type { Board, DropTask, ItemType, PendingReward, RoomId, TeamState } from './types.js';

/** Whether this team has emptied the chest in `room` (looted it, or beaten its mimic). */
export const chestLooted = (state: Pick<TeamState, 'specialUses'>, room: RoomId): boolean => (state.specialUses[room] ?? 0) > 0;

/** Whether this team has found out the chest in `room` is a mimic. */
export const mimicRevealed = (state: Pick<TeamState, 'intel'>, room: RoomId): boolean => state.intel[room]?.mimic === true;

const looted = (state: TeamState, room: RoomId): TeamState => ({ ...state, specialUses: { ...state.specialUses, [room]: (state.specialUses[room] ?? 0) + 1 } });

export type ChestOpening = { ok: true; state: TeamState; items: ItemType[]; mimic: boolean } | { ok: false; reason: string };

/** Open the chest in the team's room: its own roll, or the mimic revealed (nothing given). */
export function openChestFor(board: Board, state: TeamState, rules: Parameters<typeof roll>[1], rng: () => number): ChestOpening {
  const room = board.rooms[state.currentRoom]!;
  if (!room.chest) return { ok: false, reason: 'no chest here' };
  if (chestLooted(state, room.id)) return { ok: false, reason: 'your team has emptied this chest' };
  if (room.chest.mimic) {
    if (state.encounter?.room === room.id) return { ok: false, reason: 'you are fighting the mimic' };
    return { ok: true, state: { ...state, intel: { ...state.intel, [room.id]: { ...state.intel[room.id], mimic: true } } }, items: [], mimic: true };
  }
  const items: ItemType[] = [];
  for (let i = 0; i < Math.max(1, room.chest.contents.length); i++) {
    const r = roll('general', rules, rng);
    if (r.ok) items.push(r.item);
  }
  const inventory = { ...state.inventory };
  for (const item of items) inventory[item] = (inventory[item] ?? 0) + 1;
  return { ok: true, state: looted({ ...state, inventory }, room.id), items, mimic: false };
}

/** The mimic's fight task (the generator picks one per chest; a hand-made board without one gets the pool's first). */
export const mimicTask = (board: Board, room: RoomId, rules: Pick<EventRules, 'mimic'>): DropTask | null => board.rooms[room]?.chest?.mimicTask ?? rules.mimic.taskPool[0] ?? null;

/** Fight (room-types-04): the team takes on the mimic it found in its room. */
export function fightMimic(board: Board, state: TeamState, rules: Pick<EventRules, 'mimic'>): { ok: true; state: TeamState } | { ok: false; reason: string } {
  const room = board.rooms[state.currentRoom]!;
  if (!room.chest?.mimic || !mimicRevealed(state, room.id)) return { ok: false, reason: 'there is no mimic here' };
  if (chestLooted(state, room.id)) return { ok: false, reason: 'your team has beaten this mimic' };
  if (state.encounter) return { ok: false, reason: state.encounter.room === room.id ? 'you are fighting it already' : 'you are in another fight' };
  const task = mimicTask(board, room.id, rules);
  if (!task) return { ok: false, reason: 'this mimic has no fight set' };
  return { ok: true, state: { ...state, encounter: { kind: 'mimic', room: room.id, task, progress: {} } } };
}

/**
 * The step `before` → `after` (one drop routed) finished the team's mimic fight: the encounter ends, the chest is this
 * team's emptied, and `mimic.fightItems` general items wait as one offer. Anything else returns `after` unchanged.
 */
export function mimicRewardOn(before: TeamState, after: TeamState, rules: Parameters<typeof buildOffer>[3] & Pick<EventRules, 'mimic'>, rng: () => number, o: { id: string; now: Date }): { state: TeamState; pending: PendingReward | null } {
  const fight = after.encounter;
  if (!fight || fight.kind !== 'mimic' || !taskComplete(fight.task, fight.progress) || !before.encounter) return { state: after, pending: null };
  const done = looted({ ...after, encounter: null }, fight.room);
  const n = Math.max(0, Math.floor(rules.mimic.fightItems));
  if (n === 0) return { state: done, pending: null };
  const pending: PendingReward = { id: o.id, source: 'mimic', stage: 'offer', room: fight.room, items: [], mode: 'all', modifiers: [], createdAt: o.now.toISOString() };
  const built = buildOffer(done, pending, { pool: 'general', minRarity: 'common', legendaryBonus: 0, count: 1, extra: n - 1 }, rules, rng, false);
  if (!built.ok) return { state: done, pending: null };
  return { state: { ...built.state, pendingRewards: [...built.state.pendingRewards, built.pending] }, pending: built.pending };
}
