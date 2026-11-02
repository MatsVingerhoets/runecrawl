/**
 * Fetches the OSRS Wiki's inventory icon of every item the task card shows one for (single-item requirements and each
 * task's pet; owner 2026-10-22, look C) into client/public/art/osrs/<Wiki_file>.png, skipping ones already there.
 * EXTRA lists the layout preview's sample items. One request a second: the wiki answers 429 to bursts.
 * Names are exact wiki / in-game names (the boards' own); a 404 is reported, never guessed around.
 * Run: npx tsx scripts/osrs-icons.ts
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { placeholderBoard } from '../server/src/game/boards/placeholder.js';
import { TASK_POOL } from '../shared/src/game/taskPool.js';
import { osrsIconFile } from '../shared/src/game/osrsIcon.js';

const OUT = 'client/public/art/osrs';
const UA = 'RuneCrawl bingo dev (runecrawl-dev.matsv.me)';
mkdirSync(OUT, { recursive: true });

const EXTRA = ["Vorkath's head", 'Dragonbone necklace', 'Vorki', 'Pet Snakeling', 'Callisto cub', 'Venenatis spiderling', "Vet'ion Jr."];
const names = new Set<string>(EXTRA);
// task-pool-02: every pool task (crypts and tasks this board did not draw too), plus the board's own rooms
const pool = [...TASK_POOL.monster, ...TASK_POOL.crypt, ...Object.values(TASK_POOL.boss)].map((task) => ({ task }));
for (const room of [...Object.values(placeholderBoard.rooms), ...pool]) {
  if (!room.task) continue;
  for (const group of room.task.options) for (const r of group) if (r.items.length === 1) names.add(r.items[0]!);
  if (room.task.pet) names.add(room.task.pet);
  for (const pet of room.task.pets ?? []) names.add(pet); // task-pool-02: a family task's pets
  for (const group of room.task.options) for (const r of group) for (const pet of [...(r.pet ? [r.pet] : []), ...(r.pets ?? [])]) names.add(pet); // multi-room-02: a boss's own pets
}

let fetched = 0;
const missing: string[] = [];
for (const name of [...names].sort()) {
  const file = osrsIconFile(name);
  if (existsSync(`${OUT}/${file}`)) continue;
  await new Promise((r) => setTimeout(r, 1000));
  const res = await fetch(`https://oldschool.runescape.wiki/w/Special:FilePath/${encodeURIComponent(file)}`, { headers: { 'User-Agent': UA } });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) { missing.push(`${name} (${res.status})`); continue; }
  writeFileSync(`${OUT}/${file}`, Buffer.from(await res.arrayBuffer()));
  fetched++;
}
console.log(`${names.size} items, fetched ${fetched}${missing.length ? `, missing: ${missing.join(', ')}` : ''}`);
