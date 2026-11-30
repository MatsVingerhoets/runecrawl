// board-size-15x: room counts per labyrinth of the placeholder board, over many seeds (npx tsx scripts/board-measure.ts [seeds]).
// Monster Rooms = kind 'task'; "path" = Monster Rooms on the shortest walk entrance → teleport.
import { DEFAULT_RULES } from '@runecrawl/shared';
import { buildPlaceholder } from '../server/src/game/boards/placeholder.js';

const SEEDS = Number(process.argv[2] ?? 20);
const base = buildPlaceholder(DEFAULT_RULES);
type Tally = Record<string, number[]>;
const per: Record<string, Tally> = {};
const add = (lab: string, k: string, v: number) => (((per[lab] ??= {})[k] ??= []).push(v));

for (let s = 0; s < SEEDS; s++) {
  const board = s === 0 ? base : buildPlaceholder(DEFAULT_RULES, s * 7919);
  for (const lab of board.labyrinths) {
    const rooms = Object.values(board.rooms).filter((r) => r.labyrinth === lab.id && r.id !== lab.boss);
    const kinds: Record<string, number> = {};
    for (const r of rooms) kinds[r.kind] = (kinds[r.kind] ?? 0) + 1;
    add(lab.id, 'rooms', rooms.length);
    for (const [k, n] of Object.entries(kinds)) add(lab.id, k, n);
    // shortest walk entrance → teleport over the board's edges (inside this labyrinth)
    const adj = new Map<string, string[]>();
    for (const e of board.edges) {
      (adj.get(e.from) ?? adj.set(e.from, []).get(e.from)!).push(e.to);
      (adj.get(e.to) ?? adj.set(e.to, []).get(e.to)!).push(e.from);
    }
    const tele = rooms.find((r) => r.kind === 'teleport');
    const prev = new Map<string, string | null>([[lab.entry, null]]);
    const queue = [lab.entry];
    while (queue.length) {
      const at = queue.shift()!;
      for (const n of adj.get(at) ?? []) if (!prev.has(n) && board.rooms[n]?.labyrinth === lab.id) { prev.set(n, at); queue.push(n); }
    }
    let monsters = 0;
    for (let at = tele?.id ?? null; at; at = prev.get(at) ?? null) if (board.rooms[at]?.kind === 'task') monsters++;
    add(lab.id, 'path monsters', monsters);
  }
}
const avg = (xs: number[]) => (xs.reduce((a, c) => a + c, 0) / xs.length).toFixed(1);
const totals: Record<string, number> = {};
for (const [lab, t] of Object.entries(per)) {
  console.log(lab, Object.entries(t).map(([k, xs]) => `${k} ${avg(xs)} (${Math.min(...xs)}–${Math.max(...xs)})`).join(' · '));
  for (const [k, xs] of Object.entries(t)) totals[k] = (totals[k] ?? 0) + Number(avg(xs));
}
console.log('board', Object.entries(totals).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(' · '));
