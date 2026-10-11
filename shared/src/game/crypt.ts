/**
 * Crypts (`docs/DUNGEON-SYSTEMS.md` §7a): Bone Fragments drop in Monster Rooms of a labyrinth with a crypt and forge
 * into the Bone Key (crypt-01). Pure and seeded; the server calls `boneDropOn` next to the Monster reward. Fragments and
 * key vanish when the team enters another labyrinth (`dropLabyrinthItems`, in the engine's arrival).
 */
import { exits, otherEnd } from './engine.js';
import { BONE_FRAGMENT, BONE_KEY } from './items.js';
import { earnsMonsterReward } from './pending.js';
import type { EventRules, RelicId } from './rules.js';
import type { Board, LabyrinthId, PendingReward, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'crypt'>;

/** The relic of the crypt in `labyrinth`, or null when it has none (`crypt.relics` follows the board's labyrinth order). */
export function cryptRelic(board: Board, labyrinth: LabyrinthId | undefined, rules: Rules): RelicId | null {
  const at = board.labyrinths.findIndex((l) => l.id === labyrinth);
  return at < 0 ? null : (rules.crypt.relics[at] ?? null);
}

/**
 * A completed Monster Room's Bone Fragment roll (`before` → `after`, one tracker step). Only in a crypt labyrinth, and
 * never once the team holds the Bone Key or opened that crypt: a team holds at most `fragmentsPerKey - 1` fragments or
 * one key, because the last fragment forges the key at once. `dropped` says what changed: a fragment, or the forged key.
 */
export function boneDropOn(board: Board, before: TeamState, after: TeamState, rules: Rules, rng: () => number): { state: TeamState; dropped: typeof BONE_FRAGMENT | typeof BONE_KEY | null } {
  const none = { state: after, dropped: null };
  if (!earnsMonsterReward(board, before, after)) return none;
  const labyrinth = board.rooms[after.currentRoom]?.labyrinth;
  if (!labyrinth || !cryptRelic(board, labyrinth, rules) || after.crypts.includes(labyrinth)) return none;
  if ((after.inventory[BONE_KEY] ?? 0) > 0) return none;
  if (rng() >= rules.crypt.fragmentChance) return none;
  const fragments = (after.inventory[BONE_FRAGMENT] ?? 0) + 1;
  if (fragments < rules.crypt.fragmentsPerKey) return { state: { ...after, inventory: { ...after.inventory, [BONE_FRAGMENT]: fragments } }, dropped: BONE_FRAGMENT };
  const inventory: Record<string, number> = { ...after.inventory, [BONE_KEY]: 1 };
  delete inventory[BONE_FRAGMENT];
  return { state: { ...after, inventory }, dropped: BONE_KEY };
}

/** "100k", "1.5m", "750": a gp amount the way OSRS players write it. */
export const gp = (n: number): string => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}m` : n >= 1e3 ? `${+(n / 1e3).toFixed(1)}k` : `${n}`);

/** A relic's passive in the event's own numbers (the pouch threshold is a rule). */
export const relicDescription = (relic: RelicId, rules: Rules): string =>
  relic === 'foragers-pouch' ? `Drops worth ${gp(rules.crypt.pouchMinValue)}+ that count toward no task fill the pouch; ${rules.crypt.pouchSize} of them give a Monster Room reward.` : RELIC_TEXT[relic].description;

/** Relic names and their passive with the dev defaults, in the words the team panel shows (§7a table). */
export const RELIC_TEXT: Readonly<Record<RelicId, { name: string; description: string }>> = {
  'tomb-seers-eye': { name: "Tomb-Seer's Eye", description: 'Rooms two steps from where you have been show what kind of room they are.' },
  'foragers-pouch': { name: "Forager's Pouch", description: 'Drops worth 100k+ that count toward no task fill the pouch; a full pouch gives a Monster Room reward.' },
};

/** A relic joins the team for good (a cleared crypt; until crypt-04, the admin). Holding it already changes nothing. */
export const grantRelic = (state: TeamState, relic: RelicId): TeamState => (state.relics.includes(relic) ? state : { ...state, relics: [...state.relics, relic] });

/**
 * Tomb-Seer's Eye (§7a): the ring one step beyond the normal fog — rooms reached by one more exit from a room the team
 * sees (`fog`: visited + their neighbours), never across a teleport, not already in the fog. The view shows their KIND only.
 */
export function seerRing(board: Board, fog: ReadonlySet<RoomId>): Set<RoomId> {
  const ring = new Set<RoomId>();
  for (const id of fog) for (const e of exits(board, id)) {
    if (e.teleport) continue;
    const next = otherEnd(e, id);
    if (!fog.has(next)) ring.add(next);
  }
  return ring;
}

/**
 * Forager's Pouch payout (crypt-03, §7a): every full pouch (`crypt.pouchSize`) becomes one normal Monster Room reward —
 * a `choose-pool` offer with `source: 'pouch'`, answered like any other (pool choice, normal odds, Greedy Hands /
 * Lucky Coin as usual, auto-resolved on leaving the room) — and the count starts over. `ids` names each offer.
 */
export function pouchRewardOn(state: TeamState, rules: Rules, ids: () => string, now: Date): { state: TeamState; pending: PendingReward[] } {
  const size = rules.crypt.pouchSize;
  if (!state.relics.includes('foragers-pouch') || state.pouch < size) return { state, pending: [] };
  const pending: PendingReward[] = [];
  let pouch = state.pouch;
  while (pouch >= size) {
    pouch -= size;
    pending.push({ id: ids(), source: 'pouch', stage: 'choose-pool', room: state.currentRoom, items: [], mode: 'all', modifiers: [], createdAt: now.toISOString() });
  }
  return { state: { ...state, pouch, pendingRewards: [...state.pendingRewards, ...pending] }, pending };
}
