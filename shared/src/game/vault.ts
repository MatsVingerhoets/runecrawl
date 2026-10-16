/**
 * Sealed Vault (room-types-11, `docs/DUNGEON-SYSTEMS.md` §7): a dead end behind the vault barrier (Vault Rune / Null
 * Shard, barrier-03). Walking in the first time pays `rules.vault.reward` — one item per `guaranteed` rarity plus
 * `rolls` general rolls — as one offer that pops up like any reward; every team loots its own copy, once
 * (`TeamState.specialUses[room]`). Greedy Hands and the Lucky Coin apply as to every rolled offer. Pure and seeded.
 */
import { buildOffer } from './pending.js';
import type { EventRules } from './rules.js';
import type { Board, PendingReward, RoomId, TeamState } from './types.js';

/** Whether this team has emptied the vault `room`. */
export const vaultLooted = (state: Pick<TeamState, 'specialUses'>, room: RoomId): boolean => (state.specialUses[room] ?? 0) > 0;

/**
 * The step `before` → `after` walked the team into a vault it has not looted: the vault's offer is added and the vault
 * counted as looted. Anything else (no move, another room, looted already, an empty reward) returns `after` unchanged.
 */
export function lootVaultOn(board: Board, before: TeamState, after: TeamState, rules: Parameters<typeof buildOffer>[3] & Pick<EventRules, 'vault'>, rng: () => number, o: { id: string; now: Date }): TeamState {
  const room = board.rooms[after.currentRoom];
  if (after.currentRoom === before.currentRoom || room?.kind !== 'vault' || vaultLooted(after, room.id)) return after;
  const [first, ...more] = rules.vault.reward.guaranteed;
  const rolls = Math.max(0, Math.floor(rules.vault.reward.rolls));
  if (!first && rolls === 0) return after;
  const pending: PendingReward = { id: o.id, source: 'vault', stage: 'offer', room: room.id, items: [], mode: 'all', modifiers: [], createdAt: o.now.toISOString() };
  const spec = first ? { pool: 'general' as const, rarity: first, minRarity: 'common' as const, legendaryBonus: 0, count: 1, extra: rolls, more } : { pool: 'general' as const, minRarity: 'common' as const, legendaryBonus: 0, count: 1, extra: rolls - 1 };
  const built = buildOffer(after, pending, spec, rules, rng, false);
  const looted = { ...after, specialUses: { ...after.specialUses, [room.id]: (after.specialUses[room.id] ?? 0) + 1 } };
  if (!built.ok) return looted;
  return { ...built.state, specialUses: looted.specialUses, pendingRewards: [...built.state.pendingRewards, built.pending] };
}
