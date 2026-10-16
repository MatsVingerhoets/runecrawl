/**
 * Blood Altar (room-types-14, `docs/DUNGEON-SYSTEMS.md` §7): the team destroys one item; its rarity buys an effect from
 * `rules.altar.offerings` — common: the task of every room within `radius` of the altar; uncommon: the next Monster
 * Room's reward gets the shrine's bonus (owner 2026-10-16); rare: the next boss asks `delta` less (never below one).
 * Legendary items have no offering (owner 2026-10-16: not offerable); runes, bone items and items in the Sealed Pouch
 * cannot go on the altar. `rules.altar.usesPerTeam` offerings per altar. Nothing is ever granted. Pure.
 */
import { exits, otherEnd } from './engine.js';
import { revealContent } from './intel.js';
import { consumeUnit, isProgression, isRune, itemDef, looseUnits } from './items.js';
import type { EventRules, Rarity } from './rules.js';
import type { Board, ItemType, RoomId, TeamState } from './types.js';

type Rules = Pick<EventRules, 'altar'>;
type Offerings = EventRules['altar']['offerings'];
export type AltarEffect = Offerings[keyof Offerings]['effect'];

/** The offering an item's rarity buys, or null (a legendary, or a rarity the event left out). */
export const altarOffering = (rules: Rules, rarity: Rarity): Offerings[keyof Offerings] | null => (rules.altar.offerings as Partial<Record<Rarity, Offerings[keyof Offerings]>>)[rarity] ?? null;

/** Whether the altar takes an item: a registry item, no rune, no bone item, with an offering for its rarity. */
export const offerable = (id: ItemType, rules: Rules): boolean => {
  const def = itemDef(id);
  return !!def && !isRune(id) && !isProgression(id) && altarOffering(rules, def.rarity) !== null;
};

/** Offerings this team has left at the altar `room`. */
export const altarUsesLeft = (state: Pick<TeamState, 'specialUses'>, room: RoomId, rules: Rules): number => Math.max(0, rules.altar.usesPerTeam - (state.specialUses[room] ?? 0));

/** The rooms within `radius` steps of `room` (walkable edges, doors included; never the boss teleport), `room` itself left out. */
function roomsAround(board: Board, room: RoomId, radius: number): RoomId[] {
  const seen = new Set([room]);
  let ring = [room];
  for (let i = 0; i < radius; i++) {
    ring = ring.flatMap((r) => exits(board, r).filter((e) => !e.teleport).map((e) => otherEnd(e, r))).filter((r) => !seen.has(r) && (seen.add(r), true));
  }
  return [...seen].filter((r) => r !== room);
}

/** What one offering does to the team (a handler per effect, data-driven). */
const EFFECTS: { [K in AltarEffect]: (board: Board, state: TeamState, room: RoomId, o: Extract<Offerings[keyof Offerings], { effect: K }>, id: string) => TeamState } = {
  'reveal-neighbour-tasks': (board, state, room, o) => roomsAround(board, room, o.radius).reduce(revealContent, state),
  'better-next-monster-reward': (_board, state, _room, o, id) => ({
    ...state,
    rewardModifiers: [...state.rewardModifiers, { id, target: 'next-monster', extraRolls: o.extraRolls, minRarity: o.minRarity, legendaryChanceBonus: o.legendaryChanceBonus, source: 'blood-altar' }],
  }),
  'next-boss-delta': (_board, state, _room, o, id) => ({ ...state, taskModifiers: [...state.taskModifiers, { id, target: 'next-boss', delta: o.delta, source: 'blood-altar' }] }),
};

export type AltarResult = { ok: true; state: TeamState; gave: ItemType; effect: AltarEffect } | { ok: false; reason: string };

/** One offering (`POST /api/game/room-action` altar `offer { item }`). Any refusal changes nothing. */
export function offerAtAltar(board: Board, state: TeamState, item: unknown, rules: Rules, id: string): AltarResult {
  const room = board.rooms[state.currentRoom];
  if (room?.kind !== 'altar') return { ok: false, reason: 'there is no altar here' };
  if (altarUsesLeft(state, room.id, rules) < 1) return { ok: false, reason: 'your team has used this altar already' };
  if (typeof item !== 'string') return { ok: false, reason: 'offer one item' };
  if ((state.inventory[item] ?? 0) < 1) return { ok: false, reason: 'your team does not have that item' };
  if (!itemDef(item) || isRune(item) || isProgression(item)) return { ok: false, reason: 'runes and bone items cannot be offered' };
  const offering = altarOffering(rules, itemDef(item)!.rarity);
  if (!offering) return { ok: false, reason: `the altar takes no ${itemDef(item)!.rarity} items` };
  if (looseUnits(state, item) < 1) return { ok: false, reason: 'items in the Sealed Pouch cannot be offered' };
  const spent = { ...consumeUnit(state, item), specialUses: { ...state.specialUses, [room.id]: (state.specialUses[room.id] ?? 0) + 1 } };
  const apply = EFFECTS[offering.effect] as (board: Board, state: TeamState, room: RoomId, o: typeof offering, id: string) => TeamState;
  return { ok: true, state: apply(board, spent, room.id, offering, id), gave: item, effect: offering.effect };
}
