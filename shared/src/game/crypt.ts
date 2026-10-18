/**
 * Crypts (`docs/DUNGEON-SYSTEMS.md` §7a): Bone Rune Shards drop in Monster Rooms of a labyrinth with a crypt and forge
 * into the Bone Rune (crypt-01). Pure and seeded; the server calls `boneDropOn` next to the Monster reward. Fragments and
 * key vanish when the team enters another labyrinth (`dropLabyrinthItems`, in the engine's arrival).
 */
import { exits, norm, otherEnd, taskComplete, taskWants } from './engine.js';
import { BONE_FRAGMENT, BONE_RUNE } from './items.js';
import { drawPoolOffer, earnsMonsterReward } from './pending.js';
import type { EventRules, RelicId } from './rules.js';
import type { Board, EngineResult, LabyrinthId, PendingReward, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'crypt'>;

/** The relic of the crypt in `labyrinth`, or null when it has none (`crypt.relics` follows the board's labyrinth order). */
export function cryptRelic(board: Board, labyrinth: LabyrinthId | undefined, rules: Rules): RelicId | null {
  const at = board.labyrinths.findIndex((l) => l.id === labyrinth);
  return at < 0 ? null : (rules.crypt.relics[at] ?? null);
}

/**
 * A completed Monster Room's Bone Rune Shard roll (`before` → `after`, one tracker step). Only in a crypt labyrinth, and
 * never once the team holds the Bone Rune or opened that crypt: a team holds at most `fragmentsPerKey - 1` fragments or
 * one key, because the last fragment forges the key at once. `dropped` says what changed: a fragment, or the forged key.
 */
export function boneDropOn(board: Board, before: TeamState, after: TeamState, rules: Rules, rng: () => number): { state: TeamState; dropped: typeof BONE_FRAGMENT | typeof BONE_RUNE | null } {
  const none = { state: after, dropped: null };
  if (!earnsMonsterReward(board, before, after)) return none;
  const labyrinth = board.rooms[after.currentRoom]?.labyrinth;
  if (!labyrinth || !cryptRelic(board, labyrinth, rules) || after.crypts.includes(labyrinth)) return none;
  if ((after.inventory[BONE_RUNE] ?? 0) > 0) return none;
  if (rng() >= rules.crypt.fragmentChance) return none;
  const fragments = (after.inventory[BONE_FRAGMENT] ?? 0) + 1;
  if (fragments < rules.crypt.fragmentsPerKey) return { state: { ...after, inventory: { ...after.inventory, [BONE_FRAGMENT]: fragments } }, dropped: BONE_FRAGMENT };
  const inventory: Record<string, number> = { ...after.inventory, [BONE_RUNE]: 1 };
  delete inventory[BONE_FRAGMENT];
  return { state: { ...after, inventory }, dropped: BONE_RUNE };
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

/** Why the team cannot leave right now (§7a: after Start, no way out until the crypt's task is done), or null. */
export const CRYPT_HOLDS = 'the crypt holds you until its task is done';
export const cryptHolds = (state: TeamState): string | null => (state.cryptRun && state.cryptRun.room === state.currentRoom ? CRYPT_HOLDS : null);

/** Has this team cleared the crypt in `room` (it holds that crypt's relic)? */
export const cryptCleared = (board: Board, state: TeamState, room: RoomId, rules: Rules): boolean => {
  const relic = cryptRelic(board, board.rooms[room]?.labyrinth, rules);
  return !!relic && state.relics.includes(relic);
};

/**
 * Start (crypt-04, §7a): the team commits to the crypt's task. From here the room counts as not done — no move, no
 * teleport — and Smoke Bomb, Recall Stone, Random Teleport and Swap Stone are refused (`cryptHolds`) until the task is
 * done. Refused while a Blood Contract runs (no dungeon task would progress) or when this crypt is cleared already.
 */
export function startCrypt(board: Board, state: TeamState, rules: Rules): EngineResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'crypt' || !room.crypt) return { ok: false, reason: 'there is no crypt here' };
  if (state.cryptRun) return { ok: false, reason: 'the crypt has started already' };
  if (!cryptRelic(board, room.labyrinth, rules)) return { ok: false, reason: 'this crypt holds no relic' };
  if (cryptCleared(board, state, room.id, rules)) return { ok: false, reason: 'you have cleared this crypt already' };
  if (state.contract) return { ok: false, reason: 'finish your Blood Contract first' };
  return { ok: true, state: { ...state, cryptRun: { room: room.id, progress: {} }, currentRoomDone: false } };
}

/**
 * The crypt tracker (progress router, crypt-04): while a crypt run holds the team, only the crypt's task counts. The
 * unit that completes it grants the labyrinth's relic, ends the run and frees the team. Null: no run here.
 */
export function routeCrypt(board: Board, state: TeamState, item: string, quantity: number, rules: Rules): { state: TeamState; tracker: 'crypt'; relic?: RelicId } | { state: TeamState; tracker: null; reason: string } | null {
  if (!cryptHolds(state)) return null;
  const run = state.cryptRun!;
  const task = board.rooms[run.room]?.crypt?.task;
  if (!task || !taskWants(task, item)) return { state, tracker: null, reason: `${item} is not needed for the crypt` };
  const progress = { ...run.progress, [norm(item)]: (run.progress[norm(item)] ?? 0) + quantity };
  if (!taskComplete(task, progress)) return { state: { ...state, cryptRun: { ...run, progress } }, tracker: 'crypt' };
  const relic = cryptRelic(board, board.rooms[run.room]!.labyrinth, rules);
  const freed: TeamState = { ...state, cryptRun: null, currentRoomDone: true };
  return { state: relic ? grantRelic(freed, relic) : freed, tracker: 'crypt', ...(relic ? { relic } : {}) };
}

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
 * an offer with `source: 'pouch'`, like any other (the pool drawn — owner 2026-10-16 — normal odds, Greedy Hands /
 * Lucky Coin as usual, auto-resolved on leaving the room) — and the count starts over. `ids` names each offer, `rngFor`
 * seeds its roll.
 */
export function pouchRewardOn(state: TeamState, rules: Rules & Parameters<typeof drawPoolOffer>[2], ids: () => string, now: Date, rngFor: (id: string) => () => number): { state: TeamState; pending: PendingReward[] } {
  const size = rules.crypt.pouchSize;
  if (!state.relics.includes('foragers-pouch') || state.pouch < size) return { state, pending: [] };
  const pending: PendingReward[] = [];
  let pouch = state.pouch;
  while (pouch >= size) {
    pouch -= size;
    pending.push({ id: ids(), source: 'pouch', stage: 'choose-pool', room: state.currentRoom, items: [], mode: 'all', modifiers: [], createdAt: now.toISOString() });
  }
  let next: TeamState = { ...state, pouch, pendingRewards: [...state.pendingRewards, ...pending] };
  const offers: PendingReward[] = [];
  for (const p of pending) {
    const drawn = drawPoolOffer(next, p, rules, rngFor(p.id));
    next = drawn.state;
    if (drawn.pending) offers.push(drawn.pending);
  }
  return { state: next, pending: offers };
}
