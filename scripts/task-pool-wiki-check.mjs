// task-pool-01: checks every item name + drop rate in task-pool-bosses.mjs against the OSRS Wiki drop tables
// ({{DropsLine}} templates; rate per kill = rarity × rolls). Fetches at most 1 page/s, caches in /tmp/wiki-cache.
// node scripts/task-pool-wiki-check.mjs [bossKey]
import fs from 'node:fs';
import { BOSSES } from './task-pool-bosses.mjs';

const PAGES = {
  mole: 'Giant Mole', rumours: "Hunters' loot sack (expert)",
  armzombie: "Armoured zombie (Zemouregal's Fort)", tzhaarket: 'TzHaar-Ket', ancientwyvern: 'Ancient Wyvern',
  darkbeast: 'Dark beast',
  zulrah: 'Zulrah', vorkath: 'Vorkath', graardor: 'General Graardor', kq: 'Kalphite Queen', muspah: 'Phantom Muspah',
  vardorvis: 'Vardorvis', duke: 'Duke Sucellus', rex: 'Dagannoth Rex', barrows: 'Chest (Barrows)', araxxor: 'Araxxor',
  zilyana: 'Commander Zilyana', kreearra: "Kree'arra", kril: "K'ril Tsutsaroth", nex: 'Nex', cerberus: 'Cerberus',
  hydra: 'Alchemical Hydra', kraken: 'Kraken', thermy: 'Thermonuclear smoke devil', sire: ['Abyssal Sire', 'Unsired'],
  gg: 'Grotesque Guardians', sarachnis: 'Sarachnis', kbd: 'King Black Dragon', prime: 'Dagannoth Prime',
  supreme: 'Dagannoth Supreme', leviathan: 'The Leviathan', whisperer: 'The Whisperer', cg: 'Corrupted Gauntlet',
  callisto: 'Callisto', vetion: "Vet'ion", venenatis: 'Venenatis', artio: 'Artio', calvarion: "Calvar'ion",
  spindel: 'Spindel', chaosele: 'Chaos Elemental', scorpia: 'Scorpia', tempoross: ['Tempoross', 'Tempoross reward pool'],
  wintertodt: 'Supply crate (Wintertodt)', titans: ['Royal Titans', 'Royal titans drops'], doom: 'Doom of Mokhaiotl', yama: 'Yama',
  colosseum: ['Fortis Colosseum', 'Fortis Colosseum rewards'], dks: ['Dagannoth Rex', 'Dagannoth Prime', 'Dagannoth Supreme'], lunar: 'Lunar Chest', hueycoatl: 'The Hueycoatl', amoxliatl: 'Amoxliatl',
  shellbane: 'Shellbane Gryphon', grail: 'Rabbit (Prifddinas)', elves: 'Elf (Thieving)', vyres: 'Vyre (Thieving)', sentinel: 'Vyrewatch Sentinel', venator: 'Venator', lizard: 'Lizardman shaman', basknight: 'Basilisk Knight', revenants: 'Revenants', revtask: 'Revenants', gotr: 'Rewards Guardian',
  zalcano: 'Zalcano', brutus: 'Brutus', corp: 'Corporeal Beast', phosani: "Phosani's Nightmare", gauntlet: 'The Gauntlet', fanatic: 'Chaos Fanatic', crazyarch: 'Crazy archaeologist', maggot: 'Maggot King', madangel: 'Mad angel',
  gorilla: 'Demonic gorilla', tormented: 'Tormented Demon', gargoyle: 'Gargoyle', kurask: 'Kurask', cavehorror: 'Cave horror', wyvern: 'Skeletal Wyvern',
};
/** Checked by hand where the page's format defeats the parser (2026-10-29). */
const MANUAL = {
  hydra: 'rates are {{#expr}} formulas on the page: 180 / 512 / 1000 / 2000 corrected for the rolls before them ≈ ours',
  sire: 'the Sire drops an Unsired 1/100; Unsired page rates × 1/100 = ours (bludgeon: any piece 62/128, duplicate-protected)',
  revenants: 'rates from Template:Revenants/Drops for revenant orks (A = 220), unskulled, off task',
  revtask: 'on a Krystilia task: unique 1/(A·26.667·0.2), avarice 2/5 of it, each weapon 1/5 (Template:Revenants/Drops)',
  gotr: 'per reward search (DropsLineReward on Rewards Guardian): talisman 1/200, needle 1/300, lantern 1/700, each dye 1/1200, pet 1/4000',
  lizard: 'Dragon warhammer 1/3000 from Template:Uniques/Lizardman shaman',
  sentinel: 'Blood shard 1/1500 from Template:Uniques/Vyrewatch Sentinel',
  venator: 'Blood shard 1/860 + superior (1/5 spawn × 1/150)',
  grail: 'Crystal grail: always (respawn 6 h)',
  titans: "drops transcluded from each titan's page; looting one titan per kill (player's choice): its crown 1/75, Giantsoul amulet 1/16 → any crown 2/150 per kill",
  dks: 'one trip kills all three kings: rings / Seercull / Mud battlestaff 1/128 from their king, a Dragon axe 1/128 from each (3/128), any of the 3 pets 1/5000 each',
  colosseum: 'per-wave reward tables; ours = the chance per full run over waves 4–12 (research 2026-10-29), Sunfire duplicate-protected',
};
const CACHE = '/tmp/wiki-cache';
fs.mkdirSync(CACHE, { recursive: true });
let last = 0;
async function wikitext(page) {
  const f = `${CACHE}/${encodeURIComponent(page)}.txt`;
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8');
  await new Promise((r) => setTimeout(r, Math.max(0, last + 1100 - Date.now())));
  last = Date.now();
  const url = `https://oldschool.runescape.wiki/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2&redirects=1`;
  const res = await fetch(url, { headers: { 'User-Agent': 'runecrawl-taskpool/1.0 (OSRS bingo task sizing)' } });
  const j = await res.json();
  const t = j.parse?.wikitext ?? '';
  fs.writeFileSync(f, t);
  return t;
}
const frac = (r) => {
  const m = /^\s*([\d.,]+)\s*\/\s*([\d.,]+)/.exec(r ?? '');
  return m ? Number(m[1].replace(/,/g, '')) / Number(m[2].replace(/,/g, '')) : null;
};
/** Each `{{Name|…}}` template on the page, nested templates kept intact, as a field map. */
function templates(t, name) {
  const out = [];
  for (let i = t.indexOf(`{{${name}`); i >= 0; i = t.indexOf(`{{${name}`, i + 2)) {
    let depth = 0, j = i;
    for (; j < t.length - 1; j++) {
      if (t[j] === '{' && t[j + 1] === '{') {
        depth++;
        j++;
      } else if (t[j] === '}' && t[j + 1] === '}') {
        j++;
        if (--depth === 0) break;
      }
    }
    const body = t.slice(i + 2 + name.length, j - 1);
    const parts = [];
    let d = 0, cur = '';
    for (let k = 0; k < body.length; k++) {
      const c = body[k];
      if (c === '{' || c === '[') d++;
      if (c === '}' || c === ']') d--;
      if (c === '|' && d === 0) {
        parts.push(cur);
        cur = '';
      } else cur += c;
    }
    parts.push(cur);
    out.push(Object.fromEntries(parts.filter((x) => x.includes('=')).map((x) => [x.slice(0, x.indexOf('=')).trim().toLowerCase(), x.slice(x.indexOf('=') + 1).trim()])));
  }
  return out;
}
/** Every DropsLine on the page: name → [per-kill rate…] (an item can sit in several tables). */
function drops(t) {
  const out = {};
  for (const f of templates(t, 'DropsLine')) {
    if (!f.name) continue;
    const r = frac(f.rarity);
    (out[f.name] ??= []).push(r === null ? (f.rarity ?? '?') : r * Number(f.rolls ?? 1));
    const a = frac(f.altrarity);
    if (a !== null) out[f.name].push(a * Number(f.rolls ?? 1));
  }
  return out;
}

const only = process.argv[2];
const report = [];
for (const [key, b] of Object.entries(BOSSES)) {
  if (b.summary) continue; // clue tiers: grouped per-casket rates from the Reward casket pages, no DropsLine to match
  if (only && key !== only) continue;
  const pages = [PAGES[key]].flat();
  let t = '';
  for (const pg of pages) t += `\n${await wikitext(pg)}`;
  const d = drops(t);
  const lines = [];
  const items = { ...b.drops, ...Object.fromEntries((b.set?.pieces ?? []).map((n) => [n, b.set.any])) }; // set pieces: the wiki lists the any-piece rate on each
  if (b.vestige) items[b.vestige.item] = b.vestige.progress / 3; // effective rate on the wiki
  if (b.pet) items[b.pet] = b.petRate;
  for (const [n, p] of Object.entries(items)) {
    const w = d[n] ?? d[Object.keys(d).find((k) => k.toLowerCase() === n.toLowerCase())];
    const nameOnPage = w ? Object.keys(d).find((k) => d[k] === w) : t.toLowerCase().includes(n.toLowerCase()) ? '(on page, no DropsLine)' : null;
    const rates = (w ?? []).map((x) => (typeof x === 'number' ? `1/${(1 / x).toFixed(1)}` : x)).join(', ');
    const ok = w && w.some((x) => typeof x === 'number' && Math.abs(x / p - 1) < 0.03);
    lines.push(`${ok ? 'OK  ' : 'DIFF'} ${n}: ours 1/${(1 / p).toFixed(1)} · wiki ${nameOnPage === n ? '' : `[${nameOnPage}] `}${rates || '—'}`);
  }
  if (MANUAL[key]) lines.push(`MANUAL OK: ${MANUAL[key]}`);
  report.push(`## ${b.name} (${pages.join(' + ')})\n${lines.join('\n')}`);
}
console.log(report.join('\n\n'));
