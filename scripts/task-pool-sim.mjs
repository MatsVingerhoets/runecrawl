// task-pool-01 (owner 2026-10-29): sizes the Monster Room boss-unique tasks. Every task is simulated kill by kill from the
// OSRS Wiki drop rates; its expected time = kills ÷ Wise Old Man's EHB kills-per-hour (main accounts, a maxed efficient
// player), × REAL for event players. Target (owner): 10–12 player-hours per room. Writes art/TASK-POOL.md.
// Rates: OSRS Wiki boss pages (fetched 2026-10-29); kph: wise-old-man server/src/api/modules/efficiency/configs/ehb/main.ehb.ts.
// node scripts/task-pool-sim.mjs
import fs from 'node:fs';

const REAL = 1.5; // assumption, to agree with the owner: event players take ~1.5× the EHB time (EHB = maxed + efficient)
const TARGET = [10, 12]; // player-hours per room (owner 2026-10-29)
const RUNS = 4000;
const STEADY = 1.6; // a task is 'steady' when even the unlucky 10 % of teams need at most 1.6× the average; else 'luck'

/** Per boss: kills per hour (EHB) and each unique's chance per kill (per chest for Barrows). */
const BOSSES = {
  zulrah: { name: 'Zulrah', kph: 46, drops: { 'Tanzanite fang': 1 / 512, 'Magic fang': 1 / 512, 'Serpentine visage': 1 / 512, 'Uncut onyx': 1 / 512, 'Tanzanite mutagen': 1 / 13107, 'Magma mutagen': 1 / 13107, 'Jar of Swamp': 1 / 3000 }, pet: 'Pet Snakeling' },
  vorkath: { name: 'Vorkath', kph: 34, drops: { "Vorkath's head": 1 / 50, 'Dragonbone necklace': 1 / 1000, 'Jar of Decay': 1 / 3000, 'Draconic visage': 1 / 5000, 'Skeletal visage': 1 / 5000 }, pet: 'Vorki' },
  graardor: { name: 'General Graardor', kph: 58, drops: { 'Bandos chestplate': 1 / 381, 'Bandos tassets': 1 / 381, 'Bandos boots': 1 / 381, 'Bandos hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: 'Pet General Graardor' },
  kq: { name: 'Kalphite Queen', kph: 55, drops: { 'Dragon chainbody': 1 / 128, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 400, 'Kq head': 1 / 128, 'Jar of Sand': 1 / 2000 }, pet: 'Kalphite Princess' },
  muspah: { name: 'Phantom Muspah', kph: 30, drops: { 'Venator shard': 1 / 100, 'Ancient icon': 2 / 100 }, pet: 'Muphin' },
  vardorvis: { name: 'Vardorvis', kph: 39, drops: { 'Ultor vestige': 1 / 1088, 'Chromium ingot': 3 / 1088, "Executioner's axe head": 1 / 1088, 'Virtus mask': 1 / 3264, 'Virtus robe top': 1 / 3264, 'Virtus robe bottom': 1 / 3264, 'Blood quartz': 1 / 204 }, pet: 'Butch' },
  duke: { name: 'Duke Sucellus', kph: 39, drops: { 'Magus vestige': 1 / 720, 'Chromium ingot': 3 / 720, 'Eye of the Duke': 1 / 720, 'Virtus mask': 1 / 2160, 'Virtus robe top': 1 / 2160, 'Virtus robe bottom': 1 / 2160, 'Ice quartz': 1 / 206.6 }, pet: 'Baron' },
  rex: { name: 'Dagannoth Rex', kph: 105, drops: { 'Berserker ring': 1 / 128, 'Warrior ring': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Rex' },
  barrows: { name: 'Barrows', kph: 22, unit: 'chests', drops: Object.fromEntries(["Ahrim's hood", "Ahrim's robetop", "Ahrim's robeskirt", "Ahrim's staff", "Dharok's helm", "Dharok's platebody", "Dharok's platelegs", "Dharok's greataxe", "Guthan's helm", "Guthan's platebody", "Guthan's chainskirt", "Guthan's warspear", "Karil's coif", "Karil's leathertop", "Karil's leatherskirt", "Karil's crossbow", "Torag's helm", "Torag's platebody", "Torag's platelegs", "Torag's hammers", "Verac's helm", "Verac's brassard", "Verac's plateskirt", "Verac's flail"].map((n) => [n, 1 / 350.14])) },
  araxxor: { name: 'Araxxor', kph: 40, drops: { 'Araxyte fang': 1 / 600, 'Araxyte head': 1 / 250, 'Jar of Venom': 1 / 1500 }, halberd: { pieces: ['Noxious point', 'Noxious blade', 'Noxious pommel'], any: 1 / 200 }, pet: 'Nid' },
};
const all = (b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].halberd?.pieces ?? [])];
const without = (b, ...x) => all(b).filter((n) => !x.includes(n));
const BARROWS_SETS = (who) => all('barrows').filter((n) => n.startsWith(who));

/**
 * The draft tasks. An option is done when ALL its requirements are; the task when ANY option is (DropTask.options).
 * Requirement: { items, count } (that many of them), + `points` (sum of points ≥ count) or `distinct` (that many different).
 */
const TASKS = [
  { boss: 'zulrah', title: 'Zulrah: 3 uniques', options: [[{ items: all('zulrah'), count: 3 }]] },
  { boss: 'zulrah', title: 'Zulrah: 2 uniques, no onyx', options: [[{ items: without('zulrah', 'Uncut onyx'), count: 2 }]] },
  { boss: 'vorkath', title: "Vorkath: 5 Vorkath's heads", options: [[{ items: ["Vorkath's head"], count: 5 }]] },
  { boss: 'vorkath', title: 'Vorkath: 7 heads, or a Dragonbone necklace and a head, or a visage or the jar', options: [[{ items: ["Vorkath's head"], count: 7 }], [{ items: ['Dragonbone necklace'], count: 1 }, { items: ["Vorkath's head"], count: 1 }], [{ items: ['Draconic visage', 'Skeletal visage', 'Jar of Decay'], count: 1 }]] },
  { boss: 'graardor', title: 'Bandos: 6 uniques', options: [[{ items: all('graardor'), count: 6 }]] },
  { boss: 'graardor', title: 'Bandos: 2 different armour pieces and a godsword shard', options: [[{ items: ['Bandos chestplate', 'Bandos tassets', 'Bandos boots'], count: 2, distinct: true }, { items: ['Godsword shard 1', 'Godsword shard 2', 'Godsword shard 3'], count: 1 }]] },
  { boss: 'kq', title: 'Kalphite Queen: 9 uniques', options: [[{ items: all('kq'), count: 9 }]] },
  { boss: 'kq', title: 'Kalphite Queen: a Dragon pickaxe or 6 Dragon 2h swords', options: [[{ items: ['Dragon pickaxe'], count: 1 }], [{ items: ['Dragon 2h sword'], count: 6 }]] },
  { boss: 'muspah', title: 'Phantom Muspah: 2 Venator shards and an Ancient icon', options: [[{ items: ['Venator shard'], count: 2 }, { items: ['Ancient icon'], count: 1 }]] },
  { boss: 'muspah', title: 'Phantom Muspah: 7 uniques', options: [[{ items: all('muspah'), count: 7 }]] },
  { boss: 'vardorvis', title: 'Vardorvis: 1 big unique or 2 Chromium ingots', options: [[{ items: ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }], [{ items: ['Chromium ingot'], count: 2 }]] },
  { boss: 'vardorvis', title: 'Vardorvis: 3 Blood quartz, or a big unique', options: [[{ items: ['Blood quartz'], count: 3 }], [{ items: ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }]] },
  { boss: 'duke', title: 'Duke Sucellus: a big unique and an Ice quartz, or 2 Chromium ingots and 2 Ice quartz', options: [[{ items: ['Magus vestige', 'Eye of the Duke', 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }, { items: ['Ice quartz'], count: 1 }], [{ items: ['Chromium ingot'], count: 2 }, { items: ['Ice quartz'], count: 2 }]] },
  { boss: 'duke', title: 'Duke Sucellus: a Magus vestige or the Eye of the Duke, or 3 Chromium ingots', options: [[{ items: ['Magus vestige', 'Eye of the Duke'], count: 1 }], [{ items: ['Chromium ingot'], count: 3 }]] },
  { boss: 'rex', title: 'Dagannoth Rex: 4 of each ring + axe', options: [[{ items: ['Berserker ring'], count: 4 }, { items: ['Warrior ring'], count: 4 }, { items: ['Dragon axe'], count: 4 }]] },
  { boss: 'rex', title: 'Dagannoth Rex: 18 uniques', options: [[{ items: all('rex'), count: 18 }]] },
  { boss: 'barrows', title: 'Barrows: 11 uniques', options: [[{ items: all('barrows'), count: 11 }]] },
  { boss: 'barrows', title: 'Barrows: 3 Barrows weapons', options: [[{ items: ["Ahrim's staff", "Dharok's greataxe", "Guthan's warspear", "Karil's crossbow", "Torag's hammers", "Verac's flail"], count: 3 }]] },
  { boss: 'araxxor', title: 'Araxxor: 2 Noxious pieces, or an Araxyte fang and an Araxyte head', options: [[{ items: BOSSES.araxxor.halberd.pieces, count: 2 }], [{ items: ['Araxyte fang'], count: 1 }, { items: ['Araxyte head'], count: 1 }]] },
  { boss: 'araxxor', title: 'Araxxor: 2 Noxious pieces and an Araxyte head, or an Araxyte fang', options: [[{ items: BOSSES.araxxor.halberd.pieces, count: 2 }, { items: ['Araxyte head'], count: 1 }], [{ items: ['Araxyte fang'], count: 1 }]] },
];

let seed = 12345;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function met(req, got) {
  if (req.points) return req.items.reduce((s, n) => s + (got[n] ?? 0) * (req.points[n] ?? 0), 0) >= req.count;
  if (req.distinct) return req.items.filter((n) => got[n]).length >= req.count;
  return req.items.reduce((s, n) => s + (got[n] ?? 0), 0) >= req.count;
}
function killsFor(task) {
  const b = BOSSES[task.boss], got = {};
  for (let k = 1; k <= 50000; k++) {
    for (const [n, p] of Object.entries(b.drops)) if (rnd() < p) got[n] = (got[n] ?? 0) + 1;
    if (b.halberd && rnd() < b.halberd.any) { // no duplicate piece until the set is complete
      const missing = b.halberd.pieces.filter((n) => !got[n]), pool = missing.length ? missing : b.halberd.pieces;
      const n = pool[Math.floor(rnd() * pool.length)]; got[n] = (got[n] ?? 0) + 1;
    }
    if (task.options.some((o) => o.every((r) => met(r, got)))) return k;
  }
  return 50000;
}
const rows = TASKS.map((t) => {
  const ks = Array.from({ length: RUNS }, () => killsFor(t)).sort((a, b) => a - b);
  const mean = ks.reduce((a, b) => a + b, 0) / RUNS, kph = BOSSES[t.boss].kph;
  const h = (k) => (k / kph) * REAL;
  const p90 = h(ks[Math.floor(RUNS * 0.9)]);
  return { t, mean, real: h(mean), p10: h(ks[Math.floor(RUNS * 0.1)]), p90, steady: p90 <= STEADY * h(mean) };
});

const fmt = (x) => x.toFixed(1);
const req = (r) => `${r.points ? `${r.count} points (${Object.entries(r.points).map(([n, p]) => `${n} ${p}`).join(', ')})` : `${r.count}${r.distinct ? ' different' : ''} of ${r.items.length > 4 ? `${r.items.length} uniques` : r.items.join(' / ')}`}`;
let md = `# Monster Room task pool — first draft (task-pool-01, ${new Date().toISOString().slice(0, 10)})

> Generated by \`scripts/task-pool-sim.mjs\` — edit the tasks there, not here. Each task is simulated ${RUNS}× kill by
> kill from the OSRS Wiki drop rates. **Hours = player-hours**: kills ÷ Wise Old Man's EHB kills-per-hour (maxed,
> efficient) × **${REAL}** for event players (assumption to agree). Target **${TARGET[0]}–${TARGET[1]} h** per room (owner).
> p10 / p90: the lucky 10 % of teams finish before the first, the unlucky 10 % after the second. **Kind**: steady =
> the unlucky 10 % need at most ${STEADY}× the average (many common drops); luck = a rare drop decides it. Owner: per boss one
> of each where the boss allows it.
> Every task also clears at once on the boss's pet. "different" = duplicates don't count (new: needs a small engine addition).

| # | Task | Requirement | Kills / chests (avg) | Hours | p10–p90 | Kind | In target |
|---|---|---|---|---|---|---|---|
`;
rows.forEach((r, i) => {
  const ok = r.real >= TARGET[0] && r.real <= TARGET[1];
  md += `| ${i + 1} | ${r.t.title} | ${r.t.options.map((o) => o.map(req).join(' **and** ')).join(' **or** ')} | ${Math.round(r.mean)} | **${fmt(r.real)}** | ${fmt(r.p10)}–${fmt(r.p90)} | ${r.steady ? 'steady' : 'luck'} | ${ok ? '✓' : r.real < TARGET[0] ? 'short' : 'long'} |\n`;
});
md += `\n## Bosses used (rates per kill, OSRS Wiki; kph = WOM EHB, main)\n\n| Boss | kph | Uniques | Pet |\n|---|---|---|---|\n`;
for (const b of Object.values(BOSSES)) md += `| ${b.name} | ${b.kph}${b.unit ? ` ${b.unit}` : ''}/h | ${Object.entries(b.drops).length > 8 ? `24 pieces, each 1/350 per chest` : Object.entries(b.drops).map(([n, p]) => `${n} 1/${Math.round(1 / p)}`).join(', ')}${b.halberd ? `, ${b.halberd.pieces.join(' / ')} (any piece 1/200, no duplicates until the set is done)` : ''} | ${b.pet ?? '—'} |\n`;
fs.writeFileSync('art/TASK-POOL.md', md);
for (const r of rows) console.log(fmt(r.real).padStart(5), `${fmt(r.p10)}–${fmt(r.p90)}`.padStart(11), (r.steady ? 'steady' : 'luck').padEnd(7), r.t.title);
