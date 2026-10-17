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
import type { EventRules, Rarity } from './rules.js';
import type { Board, DropTask, ItemType, PendingReward, RoomId, TeamState } from './types.js';

/** Whether this team has emptied the chest in `room` (looted it, or beaten its mimic). */
export const chestLooted = (state: Pick<TeamState, 'specialUses'>, room: RoomId): boolean => (state.specialUses[room] ?? 0) > 0;

/** Whether this team has found out the chest in `room` is a mimic. */
export const mimicRevealed = (state: Pick<TeamState, 'intel'>, room: RoomId): boolean => state.intel[room]?.mimic === true;

/**
 * room-types-06 (owner 2026-10-17: "B but only for the team that used the lure"): a chest this team's Mimic Lure turned
 * into a mimic. It is this team's mimic only — every other team still loots a normal chest — and it waits for the team
 * when it walks away, like a natural one.
 */
export const mimicLured = (state: Pick<TeamState, 'intel'>, room: RoomId): boolean => state.intel[room]?.lured === true;

/** The chest in `room` is a mimic for this team: the board's own mimic, or one its lure made. */
export const mimicFor = (board: Board, state: Pick<TeamState, 'intel'>, room: RoomId): boolean => board.rooms[room]?.chest?.mimic === true || mimicLured(state, room);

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
  if (mimicLured(state, room.id)) return { ok: true, state, items: [], mimic: true }; // the team's lured mimic, still waiting
  // room-types-06: an armed Mimic Lure turns this normal chest into the team's own mimic (the lure is spent; a natural mimic above keeps it armed)
  const lure = state.armed.findIndex((a) => a.item === 'mimic-lure');
  if (lure >= 0) return { ok: true, state: { ...state, armed: state.armed.filter((_, i) => i !== lure), intel: { ...state.intel, [room.id]: { ...state.intel[room.id], mimic: true, lured: true } } }, items: [], mimic: true };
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
export const mimicTask = (board: Board, room: RoomId, rules: Pick<EventRules, 'mimic'>): DropTask | null => {
  const own = board.rooms[room]?.chest?.mimicTask;
  if (own) return own;
  // a lured chest (room-types-06) has none of its own: a pick from the pool by the room id, the same for every team
  const pool = rules.mimic.taskPool;
  let h = 0;
  for (const ch of room) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool.length ? pool[h % pool.length]! : null;
};

/** Fight (room-types-04): the team takes on the mimic it found in its room. */
export function fightMimic(board: Board, state: TeamState, rules: Pick<EventRules, 'mimic'>): { ok: true; state: TeamState } | { ok: false; reason: string } {
  const room = board.rooms[state.currentRoom]!;
  if (!room.chest || !mimicFor(board, state, room.id) || !mimicRevealed(state, room.id)) return { ok: false, reason: 'there is no mimic here' };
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
/** What beating the mimic in `room` pays this team: a lured one `mimicLure.fightItems + extraRolls` of at least `minRarity`, a natural one `mimic.fightItems`. */
export function mimicPrize(board: Board, state: Pick<TeamState, 'intel'>, room: RoomId, rules: Pick<EventRules, 'mimic' | 'mimicLure'>): { items: number; minRarity: Rarity; lured: boolean } {
  if (!mimicLured(state, room) || board.rooms[room]?.chest?.mimic) return { items: Math.max(0, Math.floor(rules.mimic.fightItems)), minRarity: 'common', lured: false };
  const l = rules.mimicLure;
  const contents = l.includeContents ? Math.max(1, board.rooms[room]?.chest?.contents.length ?? 0) : 0; // the chest's own roll on top, when the event says so
  return { items: Math.max(0, Math.floor(l.fightItems) + Math.floor(l.extraRolls) + contents), minRarity: l.minRarity, lured: true };
}

export function mimicRewardOn(board: Board, before: TeamState, after: TeamState, rules: Parameters<typeof buildOffer>[3] & Pick<EventRules, 'mimic' | 'mimicLure'>, rng: () => number, o: { id: string; now: Date }): { state: TeamState; pending: PendingReward | null } {
  const fight = after.encounter;
  if (!fight || fight.kind !== 'mimic' || !taskComplete(fight.task, fight.progress) || !before.encounter) return { state: after, pending: null };
  const done = looted({ ...after, encounter: null }, fight.room);
  const prize = mimicPrize(board, after, fight.room, rules);
  const n = prize.items;
  if (n === 0) return { state: done, pending: null };
  const pending: PendingReward = { id: o.id, source: prize.lured ? 'mimic-lure' : 'mimic', stage: 'offer', room: fight.room, items: [], mode: 'all', modifiers: prize.lured ? ['mimic-lure'] : [], createdAt: o.now.toISOString() };
  const built = buildOffer(done, pending, { pool: 'general', minRarity: prize.minRarity, legendaryBonus: 0, count: 1, extra: n - 1 }, rules, rng, false);
  if (!built.ok) return { state: done, pending: null };
  return { state: { ...built.state, pendingRewards: [...built.state.pendingRewards, built.pending] }, pending: built.pending };
}

/** room-types-05: whether the Mimic Detector answered for the chest in `room` (a detected mimic may be stolen from). */
export const mimicDetected = (state: Pick<TeamState, 'intel'>, room: RoomId): boolean => state.intel[room]?.detected === true;

/**
 * Mimic Detector (room-types-05): asks one chest the team knows (visited, in sight, or on its map) and has not emptied
 * whether it is a mimic; the answer is this team's intel. A chest already answered — detected, or a mimic found by
 * opening it — is refused (the item kept).
 */
export function detectMimic(board: Board, state: TeamState, room: RoomId, known: ReadonlySet<RoomId>): { ok: true; state: TeamState; mimic: boolean } | { ok: false; reason: string } {
  const r = board.rooms[room];
  if (!r?.chest || !known.has(room)) return { ok: false, reason: 'pick a chest you know' };
  if (chestLooted(state, room)) return { ok: false, reason: 'your team has emptied that chest' };
  if (mimicDetected(state, room) || mimicRevealed(state, room)) return { ok: false, reason: 'you know that chest already' };
  const mimic = r.chest.mimic === true;
  return { ok: true, state: { ...state, intel: { ...state.intel, [room]: { ...state.intel[room], kind: true, mimic, detected: true } } }, mimic };
}

/** Steal (room-types-05): at a detected mimic, take `mimic.stealItems` general items without the fight; the chest is the team's emptied. */
export function stealFromMimic(board: Board, state: TeamState, rules: Parameters<typeof buildOffer>[3] & Pick<EventRules, 'mimic'>, rng: () => number, o: { id: string; now: Date }): { ok: true; state: TeamState; pending: PendingReward | null } | { ok: false; reason: string } {
  const room = board.rooms[state.currentRoom]!;
  if (!room.chest?.mimic || !mimicRevealed(state, room.id)) return { ok: false, reason: 'there is no mimic here' };
  if (!mimicDetected(state, room.id)) return { ok: false, reason: 'only a Mimic Detector shows you how to steal from it' };
  if (chestLooted(state, room.id)) return { ok: false, reason: 'your team has emptied this chest' };
  if (state.encounter?.room === room.id) return { ok: false, reason: 'you are fighting it' };
  const done = looted(state, room.id);
  const n = Math.max(0, Math.floor(rules.mimic.stealItems));
  if (n === 0) return { ok: true, state: done, pending: null };
  const pending: PendingReward = { id: o.id, source: 'mimic-steal', stage: 'offer', room: room.id, items: [], mode: 'all', modifiers: [], createdAt: o.now.toISOString() };
  const built = buildOffer(done, pending, { pool: 'general', minRarity: 'common', legendaryBonus: 0, count: 1, extra: n - 1 }, rules, rng, false);
  if (!built.ok) return { ok: true, state: done, pending: null };
  return { ok: true, state: { ...built.state, pendingRewards: [...built.state.pendingRewards, built.pending] }, pending: built.pending };
}
