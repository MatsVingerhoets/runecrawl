/**
 * Crypts (`docs/DUNGEON-SYSTEMS.md` §7a): Bone Fragments drop in Monster Rooms of a labyrinth with a crypt and forge
 * into the Bone Key (crypt-01). Pure and seeded; the server calls `boneDropOn` next to the Monster reward. Fragments and
 * key vanish when the team enters another labyrinth (`dropLabyrinthItems`, in the engine's arrival).
 */
import { BONE_FRAGMENT, BONE_KEY } from './items.js';
import { earnsMonsterReward } from './pending.js';
import type { EventRules, RelicId } from './rules.js';
import type { Board, LabyrinthId, TeamState } from './types.js';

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
