// task-pool-03: each clue tier's collection log, as exact item names from the OSRS Wiki's "Collection log" page (its
// Clues tab tables) → scripts/clue-logs.json. The sim keeps its same-rate groups for the drop rates; the game counts
// these names. Hard and elite include their "(Rare)" tables (gilded, 3rd age …), as the sim does; the Shared tab (god
// pages, blessings …) is in no tier. One request a second (the wiki answers 429 to bursts).
// Usage: node scripts/clue-logs-fetch.mjs
import fs from 'node:fs';

const UA = 'RuneCrawl bingo dev (runecrawl-dev.matsv.me)';
const API = 'https://oldschool.runescape.wiki/api.php';
const TIERS = { clueb: ['Beginner Treasure Trails'], cluee: ['Easy Treasure Trails'], cluem: ['Medium Treasure Trails'], clueh: ['Hard Treasure Trails', 'Hard Treasure Trail Rewards (Rare)'], cluel: ['Elite Treasure Trails', 'Elite Treasure Trail Rewards (Rare)'] };

const get = async (params) => {
  await new Promise((r) => setTimeout(r, 1000));
  const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', ...params })}`, { headers: { 'User-Agent': UA } });
  if (!res.ok) throw new Error(`${res.status} ${params.action}`);
  return res.json();
};

const sections = (await get({ action: 'parse', page: 'Collection log', prop: 'sections' })).parse.sections;
const out = {};
for (const [tier, titles] of Object.entries(TIERS)) {
  const names = [];
  for (const title of titles) {
    const s = sections.find((x) => x.line === title);
    if (!s) throw new Error(`no section "${title}" on Collection log`);
    const text = (await get({ action: 'parse', page: 'Collection log', prop: 'wikitext', section: s.index })).parse.wikitext['*'];
    const items = [...text.matchAll(/\{\{plink\|([^}|]+)(?:\|[^}]*)?\}\}/g)].map((m) => m[1].trim());
    const stated = text.match(/total of (\d+) items/)?.[1];
    if (stated && Number(stated) !== items.length) throw new Error(`${title}: ${items.length} items, the page says ${stated}`);
    names.push(...items);
  }
  out[tier] = [...new Set(names)];
  console.log(`${tier}: ${out[tier].length} log items`);
}
fs.writeFileSync('scripts/clue-logs.json', `${JSON.stringify(out, null, 1)}\n`);
