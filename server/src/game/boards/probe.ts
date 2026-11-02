import { exits, norm, otherEnd, VAULT_RUNE, type Board, type DropTask, type RoomId } from '@runecrawl/shared';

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

/**
 * task-pool-02: the Dink items that finish a task by its shortest option — per line its own items (one another line does
 * not list) up to the count: different ones for `distinct`, one per boss for `sources`, the first item's points for `points`.
 */
export function finishingItems(task: DropTask): { name: string; quantity: number }[] {
  return task.options.map(finishingOption).reduce((a, b) => (b.length < a.length ? b : a));
}

function finishingOption(group: DropTask['options'][number]): { name: string; quantity: number }[] {
  return group.flatMap((r) => {
    if (r.sources) return Object.values(r.sources).slice(0, r.count).map((items) => ({ name: items[0]!, quantity: 1 }));
    const own = r.items.filter((i) => !group.some((o) => o !== r && o.items.some((x) => norm(x) === norm(i))));
    const items = own.length ? own : r.items;
    if (r.distinct) return items.slice(0, r.count).map((name) => ({ name, quantity: 1 }));
    const weight = r.points ? (Object.entries(r.points).find(([k]) => norm(k) === norm(items[0]!))?.[1] ?? 1) : 1;
    return [{ name: items[0]!, quantity: Math.ceil(r.count / weight) }];
  });
}

/** task-pool-02: a Monster Room whose task is one item, `min`+ of it, nothing else — for tests that count drops up. */
export function countTaskRoom(board: Board, min = 3, except: RoomId[] = []): RoomId {
  const r = Object.values(board.rooms).find((x) => x.kind === 'task' && !except.includes(x.id) && x.task?.options.length === 1 && x.task.options[0]!.length === 1 && x.task.options[0]![0]!.items.length === 1 && x.task.options[0]![0]!.count >= min && !x.task.options[0]![0]!.points);
  if (!r) throw new Error(`no Monster Room asking ${min}+ of one item`);
  return r.id;
}
