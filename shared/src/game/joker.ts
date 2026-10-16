/**
 * Joker's Room (room-types-09, `docs/DUNGEON-SYSTEMS.md` §7): the team hands the joker one item and gets one different
 * random item of exactly the same rarity from the general pool, offered like a reward (owner 2026-10-16), leaning toward
 * items the team does not have (`joker.ownedWeight`). Runes, progression items and items in the Sealed Pouch cannot be
 * swapped (owner 2026-10-16). `rules.joker.usesPerTeam` swaps per room, counted in `TeamState.specialUses[room]`. Pure and seeded.
 */
import { ownedItems } from './anvil.js';
import { consumeUnit, isProgression, isRune, itemDef, looseUnits } from './items.js';
import { roll } from './rewards.js';
import type { EventRules, Rarity } from './rules.js';
import type { Board, ItemType, PendingReward, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'joker' | 'rewards'>;

/** Whether the joker takes an item: a registry item that is no rune and no progression item (legendaries too). */
export const swappable = (id: ItemType): boolean => {
  const def = itemDef(id);
  return !!def && !isRune(id) && !isProgression(id);
};

/** Swaps this team has left at the Joker's Room `room`. */
export const jokerUsesLeft = (state: Pick<TeamState, 'specialUses'>, room: RoomId, rules: Pick<EventRules, 'joker'>): number =>
  Math.max(0, rules.joker.usesPerTeam - (state.specialUses[room] ?? 0));

export type JokerResult = { ok: true; state: TeamState; gave: ItemType; pending: PendingReward; item: ItemType; rarity: Rarity } | { ok: false; reason: string };

/**
 * One swap (`POST /api/game/room-action` joker `swap { item }`): only in a Joker's Room with a use left; one owned unit
 * outside the Sealed Pouch of a swappable item. The new item is a `general` item of exactly the same rarity, never the
 * one handed over, an item the team already has weighted by `joker.ownedWeight`, offered like any reward with no roll
 * spec (no Lucky Coin reroll, no Greedy Hands). No other item of that rarity → refused. Any refusal spends nothing.
 */
export function swapAtJoker(board: Board, state: TeamState, item: unknown, rules: Rules, rng: () => number, o: { id: string; now: Date }): JokerResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'joker') return { ok: false, reason: 'there is no joker here' };
  if (jokerUsesLeft(state, room.id, rules) < 1) return { ok: false, reason: 'your team has used this room already' };
  if (typeof item !== 'string') return { ok: false, reason: 'hand the joker one item' };
  if ((state.inventory[item] ?? 0) < 1) return { ok: false, reason: 'your team does not have that item' };
  if (!swappable(item)) return { ok: false, reason: 'runes and bone items cannot be swapped' };
  if (looseUnits(state, item) < 1) return { ok: false, reason: 'items in the Sealed Pouch cannot be swapped' };
  const rarity = itemDef(item)!.rarity;
  const spent = consumeUnit(state, item);
  const rolled = roll('general', rules, rng, { rarity, minRarity: rarity, maxRarity: rarity, excludeIds: [item], owned: { ids: ownedItems(spent), factor: rules.joker.ownedWeight } });
  if (!rolled.ok) return { ok: false, reason: `the joker has no other ${rarity} item` };
  const pending: PendingReward = { id: o.id, source: 'joker', stage: 'offer', room: room.id, items: [{ item: rolled.item, rarity }], mode: 'all', modifiers: [], createdAt: o.now.toISOString() };
  return {
    ok: true,
    state: { ...spent, pendingRewards: [...spent.pendingRewards, pending], specialUses: { ...spent.specialUses, [room.id]: (spent.specialUses[room.id] ?? 0) + 1 } },
    gave: item,
    pending,
    item: rolled.item,
    rarity,
  };
}
