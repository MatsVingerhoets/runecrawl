import { addHint, knownRooms, revealKind, walkFrom, type RoomId } from '@runecrawl/shared';
import { emptiedChests } from '../service.js';
import type { ItemHandler, ItemUse } from './types.js';
import type { TeamStatesTx } from '../service.js';

/**
 * Treasure Map (item-11): marks one chest room of the current labyrinth nobody has opened yet (`chest_openings`),
 * preferring chests this team has not seen (not visited, not next to a visited room, no intel), then the nearest by walking distance (unreachable last), lower id on
 * a tie. The room becomes kind-only intel: never its contents or a mimic flag. Refused (kept) when none is left.
 */
async function pick({ ctx }: ItemUse, { tx, get }: TeamStatesTx): Promise<RoomId | null> {
  const state = get(ctx.team.id);
  const here = ctx.board.rooms[state.currentRoom]!;
  const opened = new Set(await emptiedChests(tx, ctx.event.id));
  const dist = walkFrom(ctx.board, state.currentRoom, state.openedDoors);
  const known = knownRooms(ctx.board, state); // visited, fog-adjacent or intel: the map prefers a chest the team has not seen at all
  const candidates = Object.values(ctx.board.rooms)
    .filter((r) => r.labyrinth === here.labyrinth && r.kind === 'chest' && !opened.has(r.id))
    .map((r) => ({ id: r.id, unknown: known.has(r.id) ? 0 : 1, dist: dist.get(r.id)?.dist ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => b.unknown - a.unknown || a.dist - b.dist || (a.id < b.id ? -1 : 1));
  return candidates[0]?.id ?? null;
}

export const treasureMapHandler: ItemHandler = {
  async validate(use, states) {
    if (use.ctx.board.rooms[states.get(use.ctx.team.id).currentRoom]!.kind === 'boss') return 'no way back from the boss room';
    return (await pick(use, states)) ? null : 'no unopened chest left in this labyrinth';
  },
  async apply(use, states) {
    const room = await pick(use, states);
    if (!room) throw new Error('no unopened chest left in this labyrinth'); // validated in the same transaction
    const { ctx, now } = use;
    const state = states.get(ctx.team.id);
    states.set(ctx.team.id, addHint(revealKind(state, room), { item: 'treasure-map', from: state.currentRoom, text: 'Treasure Map: an unopened chest is marked on your map.', room, at: now.toISOString() }));
    return { outcome: 'applied', detail: { room } };
  },
};
