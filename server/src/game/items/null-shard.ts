import { lockedDoorTo, openDoor, SHORTCUT_RUNE, VAULT_RUNE } from '@runecrawl/shared';
import type { ItemHandler } from './types.js';

/**
 * Null Shard (item-01 as the Lockpick Set; barrier-03): tries to break an adjacent shortcut or vault barrier. The seeded
 * server RNG rolls `rules.nullShard.successChance`; the shard is spent either way (`applied` broke it, `no-effect` it held).
 */
export const nullShardHandler: ItemHandler = {
  validate({ ctx, target }, { get }) {
    const door = lockedDoorTo(ctx.board, get(ctx.team.id), target.to!);
    if (door.ok && door.key !== SHORTCUT_RUNE && door.key !== VAULT_RUNE) return 'a Null Shard does not work on this barrier'; // §7a: only the Bone Rune opens a crypt
    return door.ok ? null : door.reason;
  },
  apply({ ctx, target, rng }, { get, set }) {
    const state = get(ctx.team.id);
    const door = lockedDoorTo(ctx.board, state, target.to!);
    if (!door.ok) throw new Error(door.reason); // validated in the same transaction
    const picked = rng() < ctx.rules.nullShard.successChance;
    if (picked) set(ctx.team.id, openDoor(state, door.edge));
    return { outcome: picked ? 'applied' : 'no-effect', detail: { to: target.to, picked } };
  },
};
