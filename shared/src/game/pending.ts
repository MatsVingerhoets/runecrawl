/**
 * Pending rewards (reward-02, `docs/DUNGEON-SYSTEMS.md` §6): the generic offer machinery every reward source reuses.
 * A completed Monster Room creates a `choose-pool` entry; the team picks Buff or Sabotage, the generator (`rewards.ts`)
 * rolls, Accept moves the items into the inventory. Nothing here blocks movement: `autoResolve` settles every open
 * entry when the team leaves the room (the server calls it inside the same transaction as the move). Pure and seeded.
 */
import { caById } from './ca.js';
import { consumeUnit, isGateRune, VAULT_RUNE } from './items.js';
import { RARITIES, type EventRules, type Rarity, type RewardPool } from './rules.js';
import { roll, rollDistinct } from './rewards.js';
import type { Board, ItemType, PendingReward, RewardModifier, RewardRollSpec, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'rewards' | 'scavengerBag' | 'greedyHands' | 'luckyCoin' | 'bossPlacement'>;
type Rng = () => number;

export type PendingResult<T = object> = ({ ok: true; state: TeamState } & T) | { ok: false; reason: string };

export const PENDING_REASONS = {
  unknown: 'no such reward',
  answered: 'already answered',
  taken: 'already taken',
  notRolled: 'choose a pool first',
  noOption: 'no such option',
  noCoin: 'no Lucky Coin to spend',
  nothingToReroll: 'nothing has been rolled yet',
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

/**
 * The rune a rune drop gives (barrier-03): while this labyrinth holds a vault barrier the team has not opened, a Vault
 * Rune with `rewards.vaultRuneChance` (owner 2026-10-14: "some key drops become a Vault Rune"); otherwise nothing — the
 * Shortcut Rune is gone (2026-10-15), so the Vault Rune keeps its old rate.
 */
export function runeDropFor(board: Board, state: TeamState, room: RoomId, rules: Rules, rng: Rng): ItemType | null {
  const lab = board.rooms[room]?.labyrinth;
  const vaultShut = board.edges.some((e) => e.door?.key === VAULT_RUNE && board.rooms[e.to]?.labyrinth === lab && !state.openedDoors.includes(e.from < e.to ? `${e.from}|${e.to}` : `${e.to}|${e.from}`)); // edgeKey (engine imports this module's importers)
  return vaultShut && rng() < rules.rewards.vaultRuneChance ? VAULT_RUNE : null;
}

export interface CompletionRewards {
  state: TeamState;
  /** The Monster Room offer (pool drawn, items rolled), if the completion earned one. */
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

type RollSpec = RewardRollSpec;

const greedyIndex = (state: Pick<TeamState, 'armed'>): number => state.armed.findIndex((a) => a.item === 'greedy-hands');

/** The items of one roll spec: the first roll (or its `greedy` alternatives), the other base rolls, the extra rolls. */
function rollItems(spec: RollSpec, rules: Rules, rng: Rng): { items: PendingReward['items']; choice: number } | null {
  // a legendary bonus (Cursed Shrine) may lift even a forced rarity (a boss place): rolled before the force applies
  const base = spec.legendaryBonus > 0 && rng() < spec.legendaryBonus ? { rarity: 'legendary' as const } : spec.rarity ? { rarity: spec.rarity } : { minRarity: spec.minRarity };
  const first = roll(spec.pool, rules, rng, base);
  if (!first.ok) return null;
  let items: PendingReward['items'] = [{ item: first.item, rarity: first.rarity }];
  let choice = 1;
  if (spec.greedy && spec.greedy > 1) {
    const many = rollDistinct(spec.greedy, spec.pool, rules, rng, { rarity: first.rarity });
    if (many.ok && many.items.length > 1) {
      items = many.items.map((item) => ({ item, rarity: many.rarity }));
      choice = items.length;
    }
  }
  for (let i = 1; i < spec.count; i++) {
    const r = roll(spec.pool, rules, rng, spec.rarity ? { rarity: spec.rarity } : { minRarity: spec.minRarity });
    if (r.ok) items.push({ item: r.item, rarity: r.rarity });
  }
  for (const rarity of spec.more ?? []) {
    const r = roll(spec.pool, rules, rng, { rarity });
    if (r.ok) items.push({ item: r.item, rarity: r.rarity });
  }
  for (let i = 0; i < spec.extra; i++) {
    const r = roll(spec.pool, rules, rng, { minRarity: spec.extraMinRarity ?? spec.minRarity });
    if (r.ok) items.push({ item: r.item, rarity: r.rarity });
  }
  return { items, choice };
}

const withItems = (pending: PendingReward, spec: RollSpec, rolled: { items: PendingReward['items']; choice: number }): PendingReward => ({
  ...pending,
  stage: 'offer',
  pool: spec.pool,
  items: rolled.items,
  mode: rolled.choice > 1 ? 'pick-one' : 'all',
  ...(rolled.choice > 1 ? { choice: rolled.choice } : {}),
  roll: spec,
});

/**
 * Rolls an offer's items from a spec and remembers the spec on the offer. Greedy Hands (reward-05): when one is armed
 * (and the offer is not an extra, or `greedyHands.appliesToExtras`), the FIRST roll becomes `greedyHands.options`
 * distinct items of its rarity — the team picks one (`mode: 'pick-one'`, `choice` = their count) — and the armed entry
 * is spent. Everything after the alternatives (other base rolls, extra rolls) is granted as well. Fewer candidates than
 * options → what exists.
 */
export function buildOffer(state: TeamState, pending: PendingReward, spec: RollSpec, rules: Rules, rng: Rng, isExtra: boolean): PendingResult<{ pending: PendingReward }> {
  const g = greedyIndex(state);
  const greedy = g >= 0 && (!isExtra || rules.greedyHands.appliesToExtras);
  const full: RollSpec = greedy ? { ...spec, greedy: rules.greedyHands.options } : spec;
  const rolled = rollItems(full, rules, rng);
  if (!rolled) return { ok: false, reason: `nothing left to roll in the ${spec.pool} pool` };
  const offer = withItems({ ...pending, modifiers: greedy ? [...pending.modifiers, 'greedy-hands'] : pending.modifiers }, full, rolled);
  return { ok: true, state: greedy ? { ...state, armed: state.armed.filter((_, i) => i !== g) } : state, pending: offer };
}

/**
 * Lucky Coin (reward-04, §6 step 2): spends one coin to repeat the offer's own roll — same pool, same bounds, same
 * number of alternatives and extras. The rarity is rolled again unless `luckyCoin.keepRarity`; a forced rarity (boss
 * placement, Scavenger extra) always stays. Validates before consuming: an unrolled entry or an empty purse keeps the coin.
 */
export function rerollOffer(state: TeamState, id: string, rules: Rules, rng: Rng): PendingResult<{ pending: PendingReward; replaced: PendingReward['items'] }> {
  const pending = state.pendingRewards.find((p) => p.id === id);
  if (!pending) return { ok: false, reason: PENDING_REASONS.unknown };
  if (pending.stage !== 'offer' || !pending.roll) return { ok: false, reason: PENDING_REASONS.nothingToReroll };
  if ((state.inventory['lucky-coin'] ?? 0) < 1) return { ok: false, reason: PENDING_REASONS.noCoin };
  const spec: RollSpec = pending.roll.rarity || !rules.luckyCoin.keepRarity ? pending.roll : { ...pending.roll, rarity: pending.items[0]?.rarity ?? pending.roll.minRarity };
  const rolled = rollItems(spec, rules, rng);
  if (!rolled) return { ok: false, reason: `nothing left to roll in the ${spec.pool} pool` };
  const offer: PendingReward = { ...withItems(pending, pending.roll, rolled), rerolls: (pending.rerolls ?? 0) + 1 };
  const spent = consumeUnit(state, 'lucky-coin');
  return { ok: true, state: { ...spent, pendingRewards: state.pendingRewards.map((p) => (p.id === id ? offer : p)) }, pending: offer, replaced: pending.items };
}

/**
 * The pool is drawn, not chosen (owner 2026-10-16: "i dont like that the user can choose"): a `choose-pool` entry gets
 * Buff with `rewards.buffChance` (0.7), else Sabotage, and its offer is rolled at once — the team only takes it. Nothing
 * to roll drops the entry (null).
 */
export function drawPoolOffer(state: TeamState, pending: PendingReward, rules: Rules, rng: Rng): { state: TeamState; pending: PendingReward | null } {
  const pool: RewardPool = rng() < rules.rewards.buffChance ? 'buff' : 'sabotage';
  const rolled = rollOffer(state, pending, pool, rules, rng);
  return rolled.ok ? rolled : { state: { ...state, pendingRewards: state.pendingRewards.filter((p) => p.id !== pending.id) }, pending: null };
}

/**
 * The reward side of a room completion: `before` → `after` is one tracker step (a drop, an admin fix). Creates the
 * Monster Room offer, the Scavenger extra and rolls the independent rune drop. Never throws, never touches progress or completion.
 */
export function monsterRewardOn(board: Board, before: TeamState, after: TeamState, rules: Rules, rng: Rng, id: string, now: Date): CompletionRewards {
  const scav = scavengerOn(board, before, after, rules, rng, `${id}:scavenger`, now);
  const extras = scav.extra ? [scav.extra] : [];
  if (!earnsMonsterReward(board, before, after)) return { state: scav.state, pending: null, key: null, extras };
  const entry: PendingReward = { id, source: 'monster', stage: 'choose-pool', room: after.currentRoom, items: [], mode: 'all', modifiers: [], createdAt: now.toISOString() };
  // the room's reward is listed first, before the extra; its pool is drawn and the offer rolled at once (owner 2026-10-16)
  const drawn = drawPoolOffer({ ...scav.state, pendingRewards: [...after.pendingRewards, entry, ...extras] }, entry, rules, rng);
  let state: TeamState = drawn.state;
  const pending = drawn.pending;
  let key: ItemType | null = null;
  if (rng() < rules.rewards.keyDropChance) {
    key = runeDropFor(board, after, after.currentRoom, rules, rng);
    if (key) state = { ...state, inventory: { ...state.inventory, [key]: (state.inventory[key] ?? 0) + 1 } };
  }
  return { state, pending, key, extras };
}

/** The rarity a boss place earns (`bossPlacement.rewards`, dev legendary / rare / common); null beyond the list. */
export const placementReward = (place: number, rules: Pick<EventRules, 'bossPlacement'>): Rarity | null => rules.bossPlacement.rewards[place - 1] ?? null;

/** English ordinal: 1st, 2nd, 3rd, 4th, 11th … */
export const ordinal = (n: number): string => {
  const mod100 = n % 100;
  const suffix = mod100 >= 11 && mod100 <= 13 ? 'th' : n % 10 === 1 ? 'st' : n % 10 === 2 ? 'nd' : n % 10 === 3 ? 'rd' : 'th';
  return `${n}${suffix}`;
};

/**
 * Boss placement reward (boss-reward-01, §6): the team's place at a boss decides a forced rarity from the placement pool;
 * `next-boss` reward modifiers (Cursed Shrine) add their extra rolls / minimum / legendary bonus and are consumed. Beyond
 * the list only those extra rolls pay (room-types-10: a 4th-place cursed team still gets its shrine bonus); the place
 * is recorded by the server either way. The boss falling lifts the team's shrine curse. Greedy Hands and the Lucky Coin apply as usual.
 */
export function bossRewardOn(state: TeamState, room: RoomId, place: number, rules: Rules, rng: Rng, id: string, now: Date): { state: TeamState; pending: PendingReward | null } {
  const rarity = placementReward(place, rules);
  const mods = modifiersFor(state, 'boss');
  const lifted = state.shrine ? { ...state, shrine: null } : state; // room-types-10: the boss fell, the shrine's curse is spent
  const extra = mods.reduce((n, m) => n + Math.max(0, Math.floor(m.extraRolls)), 0);
  if (!rarity && extra === 0) return { state: lifted, pending: null };
  const minRarity = mods.reduce<Rarity>((acc, m) => (isRarity(m.minRarity) ? maxRarity(acc, m.minRarity) : acc), 'common');
  const legendaryBonus = mods.reduce((n, m) => n + (m.legendaryChanceBonus ?? 0), 0);
  const pending: PendingReward = { id, source: 'boss', stage: 'offer', room, items: [], mode: 'all', modifiers: mods.map((m) => m.source), createdAt: now.toISOString(), place };
  // no placement reward (4th+): the shrine's extra rolls still pay, each at least its minimum (room-types-10)
  const spec = rarity ? { pool: rules.bossPlacement.pool, rarity, minRarity, legendaryBonus, count: 1, extra } : { pool: rules.bossPlacement.pool, minRarity, legendaryBonus, count: 1, extra: extra - 1 };
  const built = buildOffer(lifted, pending, spec, rules, rng, false);
  if (!built.ok) return { state: lifted, pending: null };
  const consumed = new Set(mods.map((m) => m.id));
  return { state: { ...built.state, rewardModifiers: state.rewardModifiers.filter((m) => !consumed.has(m.id)), pendingRewards: [...state.pendingRewards, built.pending] }, pending: built.pending };
}

/** Where a Combat Achievement reward came from (reward_log.source). */
export type CaRewardSource = 'ca-bonus' | 'ca-hall' | 'ca-door' | 'ca-prestige';
export const CA_REWARD_SOURCES: readonly CaRewardSource[] = ['ca-bonus', 'ca-hall', 'ca-door', 'ca-prestige'];

/**
 * A completed Combat Achievement's reward (ca-02, §8 Tier rewards): its tier's `ca.tierRewards` entry — `items` items of
 * exactly that rarity from the general pool — as an offer in the room the team stands in, like any other reward: no
 * Buff / Sabotage choice, Greedy Hands and Lucky Coin apply, leaving the room accepts it. Pure and seeded; numbers come
 * only from the rules. An unknown CA or an empty pool grants nothing.
 */
export function grantCaReward(state: TeamState, rules: Rules & Pick<EventRules, 'ca'>, rng: Rng, o: { caId: string; source: CaRewardSource; id: string; now: Date }): { state: TeamState; pending: PendingReward | null } {
  const def = caById(o.caId);
  if (!def) return { state, pending: null };
  const tier = rules.ca.tierRewards[def.dungeonTier];
  const pending: PendingReward = { id: o.id, source: o.source, stage: 'offer', room: state.currentRoom, items: [], mode: 'all', modifiers: [], createdAt: o.now.toISOString(), ca: def.id };
  const built = buildOffer(state, pending, { pool: 'general', rarity: tier.rarity, minRarity: 'common', legendaryBonus: 0, count: tier.items, extra: 0 }, rules, rng, false);
  if (!built.ok) return { state, pending: null };
  return { state: { ...built.state, pendingRewards: [...built.state.pendingRewards, built.pending] }, pending: built.pending };
}

/** The reward modifiers that apply to a source ('monster' → `next-monster`, 'boss' → `next-boss`). */
export const modifiersFor = (state: Pick<TeamState, 'rewardModifiers'>, source: string): RewardModifier[] =>
  state.rewardModifiers.filter((m) => (source === 'monster' && m.target === 'next-monster') || (source === 'boss' && m.target === 'next-boss'));

/**
 * Rolls the offer for a pool: the base roll (`legendaryChanceBonus` may force a legendary) plus one more roll per
 * `extraRolls`, each at least the modifiers' `minRarity` — the room's own item is not lifted (room-types-14, owner
 * 2026-10-16: the Blood Altar's bonus is the shrine's, one extra item ≥ rare). Every modifier that applied is consumed
 * and named in the entry.
 */
export function rollOffer(state: TeamState, pending: PendingReward, pool: RewardPool, rules: Rules, rng: Rng): PendingResult<{ pending: PendingReward }> {
  const mods = modifiersFor(state, pending.source);
  const minRarity = mods.reduce<Rarity>((acc, m) => (isRarity(m.minRarity) ? maxRarity(acc, m.minRarity) : acc), 'common');
  const extra = mods.reduce((n, m) => n + Math.max(0, Math.floor(m.extraRolls)), 0);
  const legendaryBonus = mods.reduce((n, m) => n + (m.legendaryChanceBonus ?? 0), 0);
  const built = buildOffer(state, { ...pending, modifiers: mods.map((m) => m.source) }, { pool, minRarity: 'common', ...(minRarity !== 'common' ? { extraMinRarity: minRarity } : {}), legendaryBonus, count: 1, extra }, rules, rng, false);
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

/** Drops the unanswered offers of a room whose completion was undone (admin): Monster pool, Scavenger extra, boss place. Accepted rewards stay: the admin fixes the inventory. */
export const withdrawRoomRewards = (state: TeamState, room: RoomId): TeamState => ({ ...state, pendingRewards: state.pendingRewards.filter((p) => p.room !== room) });

/** Items a reward may name in words: the gate runes (the client formats). */
export const grantedIsRune = (item: ItemType): boolean => isGateRune(item);
