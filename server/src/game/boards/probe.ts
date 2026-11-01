import { exits, otherEnd, VAULT_RUNE, type Board, type RoomId } from '@runecrawl/shared';

/** Test helpers: find interesting cells on a (generated) board instead of hardcoding ids. */
export function firstTaskNeighbour(board: Board, from: RoomId = board.labyrinths[0]!.entry): RoomId {
  const cell = exits(board, from)
    .map((e) => otherEnd(e, from))
    .find((id) => board.rooms[id]!.kind === 'task' && !exits(board, from).find((e) => otherEnd(e, from) === id)!.door);
  if (!cell) throw new Error('no task neighbour');
  return cell;
}

/** A vault barrier (the only gate a Vault Rune / Null Shard opens; the shortcut barriers are gone, 2026-10-15); `from` is outside, `to` the vault. */
export function lockedDoor(board: Board, labyrinth?: string): { from: RoomId; to: RoomId; key: string } {
  const e = board.edges.find((x) => x.door?.key === VAULT_RUNE && (!labyrinth || board.rooms[x.from]!.labyrinth === labyrinth));
  if (!e) throw new Error('no vault barrier');
  const [from, to] = board.rooms[e.from]!.kind === 'vault' ? [e.to, e.from] : [e.from, e.to];
  return { from, to, key: e.door!.key };
}

export function chestCell(board: Board, containing: string, labyrinth = board.labyrinths[0]!.id): RoomId {
  const r = Object.values(board.rooms).find((x) => x.labyrinth === labyrinth && !x.chest?.mimic && x.chest?.contents.includes(containing));
  if (!r) throw new Error(`no chest with ${containing}`);
  return r.id;
}

/** Any open (non-door) neighbour of a cell that is not `except`. */
export function openNeighbour(board: Board, from: RoomId, except?: RoomId): RoomId {
  const e = exits(board, from).find((x) => !x.door && otherEnd(x, from) !== except);
  if (!e) throw new Error('no open neighbour');
  return otherEnd(e, from);
}
