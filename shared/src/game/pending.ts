/**
 * Pending rewards (reward-02, `docs/DUNGEON-SYSTEMS.md` §6): the generic offer machinery every reward source reuses.
 * A completed Monster Room creates a `choose-pool` entry; the team picks Buff or Sabotage, the generator (`rewards.ts`)
 * rolls, Accept moves the items into the inventory. Nothing here blocks movement: `autoResolve` settles every open
 * entry when the team leaves the room (the server calls it inside the same transaction as the move). Pure and seeded.
 */
import { isKey, KEY_METALS } from './items.js';
import { RARITIES, type EventRules, type Rarity, type RewardPool } from './rules.js';
import { roll, rollDistinct } from './rewards.js';
import type { Board, ItemType, PendingReward, RewardModifier, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'rewards' | 'scavengerBag' | 'greedyHands'>;
type Rng = () => number;

export type PendingResult<T = object> = ({ ok: true; state: TeamState } & T) | { ok: false; reason: string };

export const PENDING_REASONS = {
  unknown: 'no such reward',
  answered: 'already answered',
  taken: 'already taken',
  notRolled: 'choose a pool first',
  noOption: 'no such option',
} as const;

const rank = (r: Rarity) => RARITIES.indexOf(r);
const maxRarity = (a: Rarity, b: Rarity): Rarity => (rank(a) >= rank(b) ? a : b);
const isRarity = (s: unknown): s is Rarity => typeof s === 'string' && (RARITIES as readonly string[]).includes(s);

/** Is a room completion worth a Monster reward? First completion of a `task` room the team did not bypass; bosses pay through placements. */
export function earnsMonsterReward(board: Board, before: TeamState, after: TeamState): boolean {
  const room = board.rooms[after.currentRoom];
  if (!room?.task || room.kind !== 'task') return false;
  if (before.currentRoom !== after.currentRoom) return false;
  if (before.currentRoomDone || !after.currentRoomDone) return false;
  if (before.completed.includes(room.id) || after.bypassed.includes(room.id)) return false;
  return true;
}

/** A boss room's first clear (boss placements pay their own reward; the Scavenger Bag may join with `scavengerBag.includesBoss`). */
export function earnsBossClear(board: Board, before: TeamState, after: TeamState): boolean {
  const room = board.rooms[after.currentRoom];
  if (!room?.task || room.kind !== 'boss') return false;
  if (before.currentRoom !== after.currentRoom) return false;
  if (before.currentRoomDone || !after.currentRoomDone) return false;
  return !before.completed.includes(room.id) && !after.bypassed.includes(room.id);
}

/** The metal of a dropped key: one the doors of this labyrinth take (else any metal), picked with `rng`. */
export function keyMetalFor(board: Board, room: RoomId, rng: Rng): ItemType {
  const lab = board.rooms[room]?.labyrinth;
  const metals = [...new Set(board.edges.filter((e) => e.door && !e.door.key.endsWith(':any') && (board.rooms[e.from]?.labyrinth === lab || board.rooms[e.to]?.labyrinth === lab)).map((e) => e.door!.key))];
  const pool = metals.length ? metals : KEY_METALS.map((m) => `key:${m}`);
  return pool[Math.min(pool.length - 1, Math.floor(rng() * pool.length))]!;
}

export interface CompletionRewards {
  state: TeamState;
  /** The `choose-pool` entry created, if the completion earned one. */
  pending: PendingReward | null;
  /** The key that dropped alongside (`rewards.keyDropChance`), already in the inventory. */
  key: ItemType | null;
  /** Extra offers the completion triggered (an armed Scavenger Bag, reward-06). */
  extras: PendingReward[];
}

/**
 * Scavenger Bag (reward-06, §6 Extras): an armed bag turns the next completed Monster Room (a boss clear too with
 * `scavengerBag.includesBoss`) into one extra offer of `count` items at `rarity` from `pool`, and is used up. One bag
 * per completion, however many are armed.
 */
export function scavengerOn(board: Board, before: TeamState, after: TeamState, rules: Rules, rng: Rng, id: string, now: Date): { state: TeamState; extra: PendingReward | null } {
  const at = after.armed.findIndex((a) => a.item === 'scavenger-bag');
  if (at < 0) return { state: after, extra: null };
  const fires = earnsMonsterReward(board, before, after) || (rules.scavengerBag.includesBoss && earnsBossClear(board, before, after));
  if (!fires) return { state: after, extra: null };
  const cfg = rules.scavengerBag;
  const spent: TeamState = { ...after, armed: after.armed.filter((_, i) => i !== at) };
  const built = buildOffer(spent, { id, source: 'scavenger', stage: 'offer', room: after.currentRoom, items: [], mode: 'all', modifiers: ['scavenger-bag'], createdAt: now.toISOString() }, { pool: cfg.pool, rarity: cfg.rarity, count: cfg.count, extra: 0, minRarity: 'common', legendaryBonus: 0 }, rules, rng, true);
  if (!built.ok) return { state: spent, extra: null }; // nothing to roll: the bag is still spent
  return { state: { ...built.state, pendingRewards: [...spent.pendingRewards, built.pending] }, extra: built.pending };
}

/** What one offer rolls: `count` base rolls (a forced `rarity` or `minRarity` + a legendary bonus), then `extra` modifier rolls. */
interface RollSpec {
  pool: RewardPool;
  rarity?: Rarity;
  minRarity: Rarity;
  legendaryBonus: number;
  count: number;
  extra: number;
}

const greedyIndex = (state: Pick<TeamState, 'armed'>): number => state.armed.findIndex((a) => a.item === 'greedy-hands');

/**
 * Rolls an offer's items from a spec. Greedy Hands (reward-05): when one is armed (and the offer is not an extra, or
 * `greedyHands.appliesToExtras`), the FIRST rolled item becomes `greedyHands.options` distinct items of its rarity —
 * the team picks one (`mode: 'pick-one'`, `choice` = their count) — and the armed entry is spent. Everything after the
 * alternatives (other base rolls, extra rolls) is granted as well. Fewer candidates than options → what exists.
 */
export function buildOffer(state: TeamState, pending: PendingReward, spec: RollSpec, rules: Rules, rng: Rng, isExtra: boolean): PendingResult<{ pending: PendingReward }> {
  const base = spec.rarity ? { rarity: spec.rarity } : spec.legendaryBonus > 0 && rng() < spec.legendaryBonus ? { rarity: 'legendary' as const } : { minRarity: spec.minRarity };
  const first = roll(spec.pool, rules, rng, base);
  if (!first.ok) return first;
  let items: PendingReward['items'] = [{ item: first.item, rarity: first.rarity }];
  let choice = 1;
  let armed = state.armed;
  const modifiers = [...pending.modifiers];
  const g = greedyIndex(state);
  if (g >= 0 && (!isExtra || rules.greedyHands.appliesToExtras)) {
    const many = rollDistinct(rules.greedyHands.options, spec.pool, rules, rng, { rarity: first.rarity });
    if (many.ok && many.items.length > 1) {
      items = many.items.map((item) => ({ item, rarity: many.rarity }));
      choice = items.length;
    }
    armed = armed.filter((_, i) => i !== g);
    modifiers.push('greedy-hands');
  }
  for (let i = 1; i < spec.count; i++) {
    const r = roll(spec.pool, rules, rng, spec.rarity ? { rarity: spec.rarity } : { minRarity: spec.minRarity });
    if (r.ok) items.push({ item: r.item, rarity: r.rarity });
  }
  for (let i = 0; i < spec.extra; i++) {
    const r = roll(spec.pool, rules, rng, { minRarity: spec.minRarity });
    if (r.ok) items.push({ item: r.item, rarity: r.rarity });
  }
  const offer: PendingReward = { ...pending, stage: 'offer', pool: spec.pool, items, mode: choice > 1 ? 'pick-one' : 'all', modifiers, ...(choice > 1 ? { choice } : {}) };
  return { ok: true, state: { ...state, armed }, pending: offer };
}

/**
 * The reward side of a room completion: `before` → `after` is one tracker step (a drop, an admin fix). Creates the
 * Monster Room offer and rolls the independent key drop. Never throws, never touches progress or completion.
 */
export function monsterRewardOn(board: Board, before: TeamState, after: TeamState, rules: Rules, rng: Rng, id: string, now: Date): CompletionRewards {
  const scav = scavengerOn(board, before, after, rules, rng, `${id}:scavenger`, now);
  const extras = scav.extra ? [scav.extra] : [];
  if (!earnsMonsterReward(board, before, after)) return { state: scav.state, pending: null, key: null, extras };
  const pending: PendingReward = { id, source: 'monster', stage: 'choose-pool', room: after.currentRoom, items: [], mode: 'all', modifiers: [], createdAt: now.toISOString() };
  // the pool choice is listed first: the team answers it before the extra
  let state: TeamState = { ...scav.state, pendingRewards: [...after.pendingRewards, pending, ...extras] };
  let key: ItemType | null = null;
  if (rng() < rules.rewards.keyDropChance) {
    key = keyMetalFor(board, after.currentRoom, rng);
    state = { ...state, inventory: { ...state.inventory, [key]: (state.inventory[key] ?? 0) + 1 } };
  }
  return { state, pending, key, extras };
}

/** The reward modifiers that apply to a source ('monster' → `next-monster`, 'boss' → `next-boss`). */
export const modifiersFor = (state: Pick<TeamState, 'rewardModifiers'>, source: string): RewardModifier[] =>
  state.rewardModifiers.filter((m) => (source === 'monster' && m.target === 'next-monster') || (source === 'boss' && m.target === 'next-boss'));

/**
 * Rolls the offer for a pool: the base roll (min rarity from the consumed modifiers; `legendaryChanceBonus` may force a
 * legendary) plus one more roll per `extraRolls`. Every modifier that applied is consumed and named in the entry.
 */
export function rollOffer(state: TeamState, pending: PendingReward, pool: RewardPool, rules: Rules, rng: Rng): PendingResult<{ pending: PendingReward }> {
  const mods = modifiersFor(state, pending.source);
  const minRarity = mods.reduce<Rarity>((acc, m) => (isRarity(m.minRarity) ? maxRarity(acc, m.minRarity) : acc), 'common');
  const extra = mods.reduce((n, m) => n + Math.max(0, Math.floor(m.extraRolls)), 0);
  const legendaryBonus = mods.reduce((n, m) => n + (m.legendaryChanceBonus ?? 0), 0);
  const built = buildOffer(state, { ...pending, modifiers: mods.map((m) => m.source) }, { pool, minRarity, legendaryBonus, count: 1, extra }, rules, rng, false);
  if (!built.ok) return built;
  const consumed = new Set(mods.map((m) => m.id));
  return {
    ok: true,
    pending: built.pending,
    state: { ...built.state, rewardModifiers: state.rewardModifiers.filter((m) => !consumed.has(m.id)), pendingRewards: state.pendingRewards.map((p) => (p.id === pending.id ? built.pending : p)) },
  };
}

/** The team's answer to `choose-pool`: the offer is rolled and saved (a reload shows the same offer, never a re-roll). */
export function choosePool(state: TeamState, id: string, pool: 'buff' | 'sabotage', rules: Rules, rng: Rng): PendingResult<{ pending: PendingReward }> {
  const pending = state.pendingRewards.find((p) => p.id === id);
  if (!pending) return { ok: false, reason: PENDING_REASONS.unknown };
  if (pending.stage !== 'choose-pool') return { ok: false, reason: PENDING_REASONS.answered };
  return rollOffer(state, pending, pool, rules, rng);
}

/** Accept an `offer`: its items (or the picked one) go into the inventory and the entry is gone. */
export function acceptReward(state: TeamState, id: string, pick?: number): PendingResult<{ granted: ItemType[]; pending: PendingReward }> {
  const pending = state.pendingRewards.find((p) => p.id === id);
  if (!pending) return { ok: false, reason: PENDING_REASONS.taken };
  if (pending.stage !== 'offer') return { ok: false, reason: PENDING_REASONS.notRolled };
  let granted: ItemType[];
  if (pending.mode === 'pick-one') {
    const choice = pending.choice ?? pending.items.length;
    const at = pick ?? 0;
    const chosen = at < choice ? pending.items[at] : undefined;
    if (!chosen) return { ok: false, reason: PENDING_REASONS.noOption };
    granted = [chosen.item, ...pending.items.slice(choice).map((i) => i.item)]; // the alternatives' siblings are always granted
  } else granted = pending.items.map((i) => i.item);
  const inventory = { ...state.inventory };
  for (const item of granted) inventory[item] = (inventory[item] ?? 0) + 1;
  return { ok: true, state: { ...state, inventory, pendingRewards: state.pendingRewards.filter((p) => p.id !== id) }, granted, pending };
}

export interface AutoResolved {
  pending: PendingReward;
  granted: ItemType[];
}

/**
 * Settles every open entry without asking (the team left the room): `choose-pool` takes `rewards.autoPool`, an offer
 * takes its first option. `rngFor` gives the seeded generator per entry so the result is reproducible.
 */
export function autoResolve(state: TeamState, rules: Rules, rngFor: (pending: PendingReward) => Rng): { state: TeamState; resolved: AutoResolved[] } {
  const resolved: AutoResolved[] = [];
  let next = state;
  for (const p of state.pendingRewards) {
    let cur = next.pendingRewards.find((x) => x.id === p.id);
    if (!cur) continue;
    if (cur.stage === 'choose-pool') {
      const rolled = rollOffer(next, cur, rules.rewards.autoPool, rules, rngFor(cur));
      if (!rolled.ok) {
        next = { ...next, pendingRewards: next.pendingRewards.filter((x) => x.id !== p.id) }; // nothing to roll: the entry is dropped, logged by the caller as empty
        resolved.push({ pending: cur, granted: [] });
        continue;
      }
      next = rolled.state;
      cur = rolled.pending;
    }
    const taken = acceptReward(next, cur.id, 0);
    if (!taken.ok) continue;
    next = taken.state;
    resolved.push({ pending: taken.pending, granted: taken.granted });
  }
  return { state: next, resolved };
}

/** Drops the unanswered Monster offer of a room whose completion was undone (admin). Accepted rewards stay: the admin fixes the inventory. */
export const withdrawRoomRewards = (state: TeamState, room: RoomId): TeamState => ({ ...state, pendingRewards: state.pendingRewards.filter((p) => !(p.room === room && p.source === 'monster')) });

/** Items a reward may name in words: keys read as "a bronze key", the rest by registry name (the client formats). */
export const grantedIsKey = (item: ItemType): boolean => isKey(item);
