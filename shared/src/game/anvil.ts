/**
 * Smith's Anvil (room-types-08, `docs/DUNGEON-SYSTEMS.md` §7): the team lays two items of the same rarity on the anvil
 * and gets one random item of the next rarity from the general pool, straight into the inventory (no offer, so Greedy
 * Hands does not apply). Legendary items, runes and progression items cannot be forged. `rules.anvil.usesPerTeam`
 * forges per anvil, counted in `TeamState.specialUses[room]`. Pure and seeded.
 */
import { addUnit, consumeUnit, isProgression, isRune, itemDef, nextRarity } from './items.js';
import { roll } from './rewards.js';
import type { EventRules, Rarity } from './rules.js';
import type { Board, ItemType, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'anvil' | 'rewards'>;

/** Whether an item may go on the anvil: a registry item below legendary that is no rune and no progression item. */
export const forgeable = (id: ItemType): boolean => {
  const def = itemDef(id);
  return !!def && def.rarity !== 'legendary' && !isRune(id) && !isProgression(id);
};

/** Forges this team has left at the anvil `room`. */
export const anvilUsesLeft = (state: Pick<TeamState, 'specialUses'>, room: RoomId, rules: Pick<EventRules, 'anvil'>): number =>
  Math.max(0, rules.anvil.usesPerTeam - (state.specialUses[room] ?? 0));

export type ForgeResult = { ok: true; state: TeamState; gave: [ItemType, ItemType]; item: ItemType; rarity: Rarity } | { ok: false; reason: string };

/**
 * One forge (`POST /api/game/room-action` anvil `forge { items: [a, b] }`): only in an anvil with a use left; two
 * owned units (two of the same id need two units), both forgeable and of one rarity. Any refusal spends nothing.
 */
export function forgeAtAnvil(board: Board, state: TeamState, items: unknown, rules: Rules, rng: () => number): ForgeResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'anvil') return { ok: false, reason: 'there is no anvil here' };
  if (anvilUsesLeft(state, room.id, rules) < 1) return { ok: false, reason: 'your team has used this anvil already' };
  if (!Array.isArray(items) || items.length !== 2 || !items.every((i) => typeof i === 'string')) return { ok: false, reason: 'lay two items on the anvil' };
  const [a, b] = items as [ItemType, ItemType];
  const need = a === b ? 2 : 1;
  if ((state.inventory[a] ?? 0) < need || (state.inventory[b] ?? 0) < need) return { ok: false, reason: 'your team does not have those items' };
  if (!forgeable(a) || !forgeable(b)) return { ok: false, reason: 'legendary items, runes and bone items cannot be forged' };
  const rarity = itemDef(a)!.rarity;
  if (itemDef(b)!.rarity !== rarity) return { ok: false, reason: 'both items must be of the same rarity' };
  const next = nextRarity(rarity)!;
  const rolled = roll('general', rules, rng, { rarity: next, minRarity: next, maxRarity: next });
  if (!rolled.ok) return { ok: false, reason: `the smith has no ${next} item to forge` };
  const spent = consumeUnit(consumeUnit(state, a), b);
  const forged = addUnit(spent, rolled.item);
  return { ok: true, state: { ...forged, specialUses: { ...forged.specialUses, [room.id]: (forged.specialUses[room.id] ?? 0) + 1 } }, gave: [a, b], item: rolled.item, rarity: next };
}
