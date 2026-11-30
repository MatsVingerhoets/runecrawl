// Board seeds that keep the server tests' assumptions about the placeholder board (npx tsx scripts/board-seed-scan.ts [from] [to]).
// Prints seed shifts (added to the specs' current seeds) whose board has everything the tests lean on; pick one, set the seeds.
// The assumptions, and who needs them:
//  - every entrance opens two ways (scouting, sys-16 teamStates)
//  - the first Monster Room next to the first entrance holds the first task 'Giant rats: 3 Bones' and leads on to
//    another Monster Room (placeholder, dink, rewards, curse-of-burden)
//  - the CA bonus rooms 'doom-racer' and 'corrupted-gauntlet-speed-runner' exist (dink)
//  - a mimic with the task 'Mimic: 2 Bones' (mimic) and a plain chest with a shield in the first labyrinth (game routes)
//  - two linked portal pairs in the second labyrinth (portals) and in the others where possible (owner: 2 pairs)
// It also prints each labyrinth's shortest walk entrance → boss teleport (owner 2026-11-01: not too short; prefer even ones).
import { DEFAULT_RULES, validateBoard } from '@runecrawl/shared';
import { buildPlaceholder, placeholderSeeds } from '../server/src/game/boards/placeholder.js';
import { firstTaskNeighbour } from '../server/src/game/boards/probe.js';

const [from, to] = [Number(process.argv[2] ?? 0), Number(process.argv[3] ?? 400)];
for (let off = from; off < to; off++) {
  const b = buildPlaceholder(DEFAULT_RULES, off);
  if (!validateBoard(b).ok) continue;
  const nb = (id: string) => b.edges.filter((e) => !e.door && !e.teleport && !e.oneWay && (e.from === id || e.to === id)).map((e) => (e.from === id ? e.to : e.from));
  if (!b.labyrinths.every((l) => nb(l.entry).length >= 2)) continue;
  const entry = b.labyrinths[0]!.entry;
  let first: string;
  try { first = firstTaskNeighbour(b); } catch { continue; }
  if (b.rooms[first]!.task!.title !== 'Giant rats: 3 Bones') continue;
  if (!nb(first).some((x) => b.rooms[x]!.kind === 'task' && x !== entry)) continue;
  const t1 = nb(entry).find((x) => b.rooms[x]!.kind === 'task');
  if (!(t1 && nb(t1).some((x) => b.rooms[x]!.kind === 'task' && x !== entry))) continue;
  const cas = new Set(Object.values(b.rooms).map((r) => r.caBonus?.caId));
  if (!cas.has('doom-racer') || !cas.has('corrupted-gauntlet-speed-runner')) continue;
  const rooms = Object.values(b.rooms);
  if (!rooms.some((r) => r.chest?.mimic && r.chest.mimicTask?.title === 'Mimic: 2 Bones')) continue;
  if (!rooms.some((r) => r.labyrinth === b.labyrinths[0]!.id && r.chest && !r.chest.mimic && r.chest.contents.includes('shield'))) continue;
  const portals = b.labyrinths.map((l) => rooms.filter((r) => r.labyrinth === l.id && r.kind === 'ancient-portal').length);
  if (portals[1]! < 4) continue;
  const route = (l: (typeof b.labyrinths)[number]) => {
    const tele = rooms.find((r) => r.labyrinth === l.id && r.kind === 'teleport')!.id;
    const d = new Map([[l.entry, 0]]);
    const queue = [l.entry];
    while (queue.length) {
      const at = queue.shift()!;
      for (const n of nb(at)) if (!d.has(n) && b.rooms[n]!.labyrinth === l.id) { d.set(n, d.get(at)! + 1); queue.push(n); }
    }
    return d.get(tele)!;
  };
  const routes = b.labyrinths.map(route);
  if (Math.min(...routes) < Number(process.env.MIN_ROUTE ?? 0)) continue;
  console.log(`routes ${routes.join('/')} · shift ${off} (seeds ${placeholderSeeds().map((s) => s + off).join(' / ')}): ${rooms.filter((r) => r.kind === 'task').length} Monster Rooms, portals ${portals.join('/')}`);
}
