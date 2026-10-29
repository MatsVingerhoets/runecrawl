// task-pool-01 (owner 2026-10-29): sizes the Monster Room boss-unique tasks. Every task is simulated kill by kill from the
// OSRS Wiki drop rates; its expected time = kills ÷ Wise Old Man's EHB kills-per-hour (main accounts, a maxed efficient
// player), × REAL for event players. Target (owner): 13.5–16 player-hours per room. Writes art/TASK-POOL.md.
// Rates: OSRS Wiki boss pages (fetched 2026-10-29); kph: wise-old-man server/src/api/modules/efficiency/configs/ehb/main.ehb.ts.
// node scripts/task-pool-sim.mjs
import fs from 'node:fs';

const REAL = 1.5; // assumption, to agree with the owner: event players take ~1.5× the EHB time (EHB = maxed + efficient)
const TARGET = [13.5, 16]; // player-hours per room (owner 2026-10-29: 10–12 for teams of 3, scaled ×4/3 for teams of 4 — option B)
const WILD_TARGET = [11.5, 13.5]; // Wilderness bosses ≈ 15 % shorter (owner 2026-10-29: "make wilderness a bit more forgiving")
const TEAM = 4; // team bosses: a kill costs this many players' time (owner 2026-10-29: 4-player teams)
const RUNS = 4000;
const STEADY = 1.6; // a task is 'steady' when even the unlucky 10 % of teams need at most 1.6× the average; else 'luck'

import { BOSSES } from './task-pool-bosses.mjs';
const all = (b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].set?.pieces ?? [])];
const without = (b, ...x) => all(b).filter((n) => !x.includes(n));

const need = (items, count = 1, distinct = false) => ({ items: [items].flat(), count, ...(distinct && { distinct }) });
const task = (boss, title, ...options) => ({ boss, title, options });
const VORK_RARE = ['Draconic visage', 'Skeletal visage', 'Jar of Decay'];
const BANDOS_ARMOUR = ['Bandos chestplate', 'Bandos tassets', 'Bandos boots'];
const ARMA_ARMOUR = ['Armadyl helmet', 'Armadyl chestplate', 'Armadyl chainskirt'];
const GS_SHARDS = ['Godsword shard 1', 'Godsword shard 2', 'Godsword shard 3'];
const VARD_BIG = ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const DUKE_BIG = ['Magus vestige', 'Eye of the Duke', 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const LEVI_BIG = ['Venator vestige', "Leviathan's lure", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const WHISP_BIG = ['Bellator vestige', "Siren's staff", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const BARROWS_WEAPONS = ["Ahrim's staff", "Dharok's greataxe", "Guthan's warspear", "Karil's crossbow", "Torag's hammers", "Verac's flail"];
const CERB_CRYSTALS = ['Primordial crystal', 'Pegasian crystal', 'Eternal crystal'];
const HYDRA_RING = ["Hydra's eye", "Hydra's fang", "Hydra's heart"];
const MOON_WEAPONS = ['Eclipse atlatl', 'Dual macuahuitl', 'Blue Moon spear'];
const NEX_BIG = ['Nihil horn', 'Torva full helm (damaged)', 'Torva platebody (damaged)', 'Torva platelegs (damaged)', 'Ancient hilt'];

/**
 * The draft tasks. An option is done when ALL its requirements are; the task when ANY option is (DropTask.options).
 * Requirement: need(items, count) = that many of them in total; need(items, count, true) = that many DIFFERENT ones.
 */
const TASKS = [
  task('zulrah', 'Zulrah: 4 uniques', [need(all('zulrah'), 4)]),
  task('zulrah', 'Zulrah: 3 uniques, no onyx', [need(without('zulrah', 'Uncut onyx'), 3)]),
  task('vorkath', "Vorkath: 7 Vorkath's heads", [need("Vorkath's head", 7)]),
  task('vorkath', 'Vorkath: 10 heads, or a Dragonbone necklace and 2 heads, or a visage or the jar', [need("Vorkath's head", 10)], [need('Dragonbone necklace'), need("Vorkath's head", 2)], [need(VORK_RARE)]),
  task('graardor', 'Bandos: 8 uniques', [need(all('graardor'), 8)]),
  task('graardor', 'Bandos: 2 different armour pieces and 2 godsword shards', [need(BANDOS_ARMOUR, 2, true), need(GS_SHARDS, 2)]),
  task('kq', 'Kalphite Queen: 13 uniques', [need(all('kq'), 13)]),
  task('kq', 'Kalphite Queen: a Dragon pickaxe and 3 Kq heads, or 12 Dragon 2h swords', [need('Dragon pickaxe'), need('Kq head', 3)], [need('Dragon 2h sword', 12)]),
  task('muspah', 'Phantom Muspah: 3 Venator shards and 2 Ancient icons', [need('Venator shard', 3), need('Ancient icon', 2)]),
  task('muspah', 'Phantom Muspah: 9 uniques', [need(all('muspah'), 9)]),
  task('vardorvis', 'Vardorvis: a big unique and a Blood quartz, or 4 Chromium ingots', [need(VARD_BIG), need('Blood quartz')], [need('Chromium ingot', 4)]),
  task('vardorvis', 'Vardorvis: 7 Blood quartz, or a big unique', [need('Blood quartz', 7)], [need(VARD_BIG)]),
  task('duke', 'Duke Sucellus: a big unique and 2 Ice quartz, or 3 Chromium ingots and 3 Ice quartz', [need(DUKE_BIG), need('Ice quartz', 2)], [need('Chromium ingot', 3), need('Ice quartz', 3)]),
  task('duke', 'Duke Sucellus: a Magus vestige or the Eye of the Duke, and an Ice quartz; or 5 Chromium ingots', [need(['Magus vestige', 'Eye of the Duke']), need('Ice quartz')], [need('Chromium ingot', 5)]),
  task('rex', 'Dagannoth Rex: 6 of each ring + axe', [need('Berserker ring', 6), need('Warrior ring', 6), need('Dragon axe', 6)]),
  task('rex', 'Dagannoth Rex: 26 uniques', [need(all('rex'), 26)]),
  task('barrows', 'Barrows: 15 uniques', [need(all('barrows'), 15)]),
  task('barrows', 'Barrows: 4 Barrows weapons', [need(BARROWS_WEAPONS, 4)]),
  task('araxxor', 'Araxxor: the full Noxious halberd, or an Araxyte fang and an Araxyte head', [need(BOSSES.araxxor.set.pieces, 3, true)], [need('Araxyte fang'), need('Araxyte head')]),
  task('araxxor', 'Araxxor: 2 Noxious pieces and 3 Araxyte heads, or an Araxyte fang', [need(BOSSES.araxxor.set.pieces, 2), need('Araxyte head', 3)], [need('Araxyte fang')]),
  task('zilyana', 'Commander Zilyana: 12 uniques', [need(all('zilyana'), 12)]),
  task('zilyana', 'Commander Zilyana: an Armadyl crossbow and a Saradomin hilt, or 7 Saradomin swords', [need('Armadyl crossbow'), need('Saradomin hilt')], [need('Saradomin sword', 7)]),
  task('kreearra', "Kree'arra: 6 uniques", [need(all('kreearra'), 6)]),
  task('kreearra', "Kree'arra: 3 different armour pieces, or an Armadyl hilt and a godsword shard", [need(ARMA_ARMOUR, 3, true)], [need('Armadyl hilt'), need(GS_SHARDS)]),
  task('kril', "K'ril Tsutsaroth: 15 uniques", [need(all('kril'), 15)]),
  task('kril', "K'ril Tsutsaroth: a Staff of the Dead and a Zamorak hilt, or 8 Zamorakian spears", [need('Staff of the Dead'), need('Zamorak hilt')], [need('Zamorakian spear', 8)]),
  task('nex', 'Nex: a Torva piece, Nihil horn or Ancient hilt, or 2 Zaryte vambraces', [need(NEX_BIG)], [need('Zaryte vambraces', 2)]),
  task('cerberus', 'Cerberus: 6 uniques', [need(all('cerberus'), 6)]),
  task('cerberus', 'Cerberus: a Smouldering stone and 3 crystals', [need('Smouldering stone'), need(CERB_CRYSTALS, 3)]),
  task('hydra', 'Alchemical Hydra: 7 uniques', [need(all('hydra'), 7)]),
  task('hydra', 'Alchemical Hydra: a Hydra leather or a Hydra tail, and 2 ring pieces', [need(['Hydra leather', 'Hydra tail']), need(HYDRA_RING, 2)]),
  task('kraken', 'Kraken: 5 uniques', [need(all('kraken'), 5)]),
  task('kraken', 'Kraken: a Trident of the Seas and 3 Kraken tentacles', [need('Trident of the Seas (full)'), need('Kraken tentacle', 3)]),
  task('thermy', 'Thermonuclear smoke devil: 10 uniques', [need(all('thermy'), 10)]),
  task('thermy', 'Thermonuclear smoke devil: a Dragon chainbody and 2 Occult necklaces', [need('Dragon chainbody'), need('Occult necklace', 2)]),
  task('sire', 'Abyssal Sire: the full Abyssal bludgeon and an Abyssal dagger, or an Abyssal whip', [need(BOSSES.sire.set.pieces, 3, true), need('Abyssal dagger')], [need('Abyssal whip')]),
  task('sire', 'Abyssal Sire: 4 uniques', [need(all('sire'), 4)]),
  task('gg', 'Grotesque Guardians: 7 uniques', [need(all('gg'), 7)]),
  task('gg', 'Grotesque Guardians: a Black tourmaline core and a Granite ring, or a Granite hammer and 2 Granite rings', [need('Black tourmaline core'), need('Granite ring')], [need('Granite hammer'), need('Granite ring', 2)]),
  task('kbd', 'King Black Dragon: 12 Kbd heads', [need('Kbd heads', 12)]),
  task('kbd', 'King Black Dragon: a Dragon pickaxe and 12 Kbd heads, or a Draconic visage', [need('Dragon pickaxe'), need('Kbd heads', 12)], [need('Draconic visage')]),
  task('prime', 'Dagannoth Prime: 26 uniques', [need(all('prime'), 26)]),
  task('supreme', 'Dagannoth Supreme: 26 uniques', [need(all('supreme'), 26)]),
  task('leviathan', 'The Leviathan: a big unique and a Chromium ingot, or 5 Chromium ingots', [need(LEVI_BIG), need('Chromium ingot')], [need('Chromium ingot', 5)]),
  task('whisperer', 'The Whisperer: a big unique and a Chromium ingot, or 5 Chromium ingots', [need(WHISP_BIG), need('Chromium ingot')], [need('Chromium ingot', 5)]),
  task('whisperer', "The Whisperer: a Bellator vestige or a Siren's staff, or 3 Chromium ingots", [need(['Bellator vestige', "Siren's staff"])], [need('Chromium ingot', 3)]),
  task('cg', 'Corrupted Gauntlet: 3 crystal seeds', [need(['Crystal weapon seed', 'Crystal armour seed'], 3)]),
  task('callisto', 'Callisto: 36 uniques', [need(all('callisto'), 36)]),
  task('vetion', "Vet'ion: 8 uniques", [need(all('vetion'), 8)]),
  task('vetion', "Vet'ion: a Voidwaker blade, a Skull of Vet'ion and a Dragon pickaxe", [need('Voidwaker blade'), need("Skull of Vet'ion"), need('Dragon pickaxe')]),
  task('venenatis', 'Venenatis: 15 uniques', [need(all('venenatis'), 15)]),
  task('venenatis', 'Venenatis: a Voidwaker gem, a Treasonous ring, Fangs of Venenatis and 2 Dragon pickaxes', [need('Voidwaker gem'), need('Treasonous ring'), need('Fangs of Venenatis'), need('Dragon pickaxe', 2)]),
  task('artio', 'Artio: 5 uniques', [need(all('artio'), 5)]),
  task('artio', 'Artio: Claws of Callisto and a Dragon pickaxe, or a Tyrannical ring and a Voidwaker hilt', [need('Claws of Callisto'), need('Dragon pickaxe')], [need('Tyrannical ring'), need('Voidwaker hilt')]),
  task('calvarion', "Calvar'ion: 5 uniques", [need(all('calvarion'), 5)]),
  task('calvarion', "Calvar'ion: a Skull of Vet'ion and a Dragon pickaxe, or a Ring of the gods and a Voidwaker blade", [need("Skull of Vet'ion"), need('Dragon pickaxe')], [need('Ring of the gods'), need('Voidwaker blade')]),
  task('spindel', 'Spindel: 5 uniques', [need(all('spindel'), 5)]),
  task('spindel', 'Spindel: Fangs of Venenatis and a Dragon pickaxe, or a Treasonous ring and a Voidwaker gem', [need('Fangs of Venenatis'), need('Dragon pickaxe')], [need('Treasonous ring'), need('Voidwaker gem')]),
  task('scorpia', 'Scorpia: 11 shards', [need(all('scorpia'), 11)]),
  task('scorpia', 'Scorpia: 7 Odium shards, or 7 Malediction shards', [need('Odium shard 3', 7)], [need('Malediction shard 3', 7)]),
  task('tempoross', 'Tempoross: 4 uniques', [need(all('tempoross'), 4)]),
  task('tempoross', 'Tempoross: a Big harpoonfish or a Tome of Water, or 2 Fish barrels and 2 Tackle boxes', [need(['Big harpoonfish', 'Tome of Water (empty)'])], [need('Fish barrel', 2), need('Tackle box', 2)]),
  task('wintertodt', 'Wintertodt: 7 uniques', [need(all('wintertodt'), 7)]),
  task('wintertodt', 'Wintertodt: 3 Pyromancer pieces, or a Tome of Fire', [need(BOSSES.wintertodt.set.pieces, 3)], [need('Tome of Fire (empty)')]),
  task('titans', 'Royal Titans: 36 Giantsoul amulets', [need('Giantsoul amulet', 36)]),
  task('titans', 'Royal Titans: 8 staff crowns', [need(['Fire element staff crown', 'Ice element staff crown'], 8)]),
  task('doom', 'Doom of Mokhaiotl: 3 uniques', [need(all('doom'), 3)]),
  task('yama', 'Yama: an Oathplate piece, or 2 Soulflame horns', [need(['Oathplate helm', 'Oathplate chest', 'Oathplate legs'])], [need('Soulflame horn', 2)]),
  task('colosseum', 'Fortis Colosseum: the full Sunfire fanatic set and an Echo crystal', [need(BOSSES.colosseum.set.pieces, 3, true), need('Echo crystal')]),
  task('colosseum', 'Fortis Colosseum: Tonalztics of Ralos, or the full Sunfire fanatic set and 2 Echo crystals', [need('Tonalztics of Ralos (uncharged)')], [need(BOSSES.colosseum.set.pieces, 3, true), need('Echo crystal', 2)]),
  task('lunar', 'Moons of Peril: 10 uniques', [need(all('lunar'), 10)]),
  task('lunar', 'Moons of Peril: 2 Moon weapons and 2 armour pieces', [need(MOON_WEAPONS, 2), need(without('lunar', ...MOON_WEAPONS), 2)]),
  task('hueycoatl', 'The Hueycoatl: 8 Hueycoatl hides', [need('Hueycoatl hide', 8)]),
  task('hueycoatl', 'The Hueycoatl: a Dragon hunter wand and 3 Tomes of Earth', [need('Dragon hunter wand'), need('Tome of Earth (empty)', 3)]),
  task('amoxliatl', 'Amoxliatl: 10 Glacial temotli', [need('Glacial temotli', 10)]),
];

/** Bosses looked at but left out of this draft, and why. */
const NOT_USED = [
  ['Corporeal Beast', 'any unique ≈ 1/585 per kill; a team of 4 at ~18 kills/h needs ~130 player-hours.'],
  ['The Nightmare', 'any unique ≈ 1/67 per kill (team); a team of 4 at ~10 kills/h ≈ 27 player-hours.'],
  ['Chaos Elemental', 'its pet (1/300) would end any task within ~4 hours.'],
  ['Sarachnis', '2 cudgels ≈ 8.7 h, 3 ≈ 13 h; no other unique to fine-tune with.'],
  ['Giant Mole', 'pet only, no uniques.'],
  ['Zalcano', 'no reliable kill rate for a team of 4 yet.'],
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
    if (b.set && rnd() < b.set.any) { // noDupe: the game gives a piece you lack until the set is complete
      const missing = b.set.pieces.filter((n) => !got[n]), pool = b.set.noDupe && missing.length ? missing : b.set.pieces;
      const n = pool[Math.floor(rnd() * pool.length)]; got[n] = (got[n] ?? 0) + 1;
    }
    if (b.petRate && rnd() < b.petRate) return k; // the pet clears any task of its boss
    if (task.options.some((o) => o.every((r) => met(r, got)))) return k;
  }
  return 50000;
}
const ONLY = process.argv[2]; // tuning: only this boss's tasks, art/TASK-POOL.md untouched
const rows = TASKS.filter((t) => !ONLY || t.boss === ONLY).map((t) => {
  const ks = Array.from({ length: RUNS }, () => killsFor(t)).sort((a, b) => a - b);
  const b = BOSSES[t.boss], mean = ks.reduce((a, c) => a + c, 0) / RUNS;
  const h = (k) => (b.team ? (k / b.kph) * TEAM : (k / b.kph) * REAL);
  const p90 = h(ks[Math.floor(RUNS * 0.9)]);
  return { t, mean, real: h(mean), p10: h(ks[Math.floor(RUNS * 0.1)]), p90, steady: p90 <= STEADY * h(mean) };
});

const fmt = (x) => x.toFixed(1);
const req = (r) => `${r.points ? `${r.count} points (${Object.entries(r.points).map(([n, p]) => `${n} ${p}`).join(', ')})` : `${r.count}${r.distinct ? ' different' : ''} of ${r.items.length > 4 ? `${r.items.length} uniques` : r.items.join(' / ')}`}`;
let md = `# Monster Room task pool — first draft (task-pool-01, ${new Date().toISOString().slice(0, 10)})

> Generated by \`scripts/task-pool-sim.mjs\` — edit the tasks there, not here. Each task is simulated ${RUNS}× kill by
> kill from the OSRS Wiki drop rates. **Hours = player-hours**: kills ÷ Wise Old Man's EHB kills-per-hour (maxed,
> efficient) × **${REAL}** for event players (assumption to agree). Target **${TARGET[0]}–${TARGET[1]} h** per room (owner);
> Wilderness **${WILD_TARGET[0]}–${WILD_TARGET[1]} h** (owner: "a bit more forgiving"). **Team** bosses (Nex): kills ÷ a realistic
> ${TEAM}-player team's kills per hour (my estimate) × ${TEAM} players, no ×${REAL}.
> p10 / p90: the lucky 10 % of teams finish before the first, the unlucky 10 % after the second. **Kind**: steady =
> the unlucky 10 % need at most ${STEADY}× the average (many common drops); luck = a rare drop decides it. Owner: per boss one
> of each where the boss allows it.
> Drop rates checked against the OSRS Wiki drop tables by \`scripts/task-pool-wiki-check.mjs\` (all 42 bosses, item names + rates).
> Every task also clears at once on the boss's pet (included in the simulation). "different" = duplicates don't count (new: needs a small engine addition).

| # | Task | Requirement | Kills / chests (avg) | Hours | Per player (team of ${TEAM}) | p10–p90 | Kind | In target |
|---|---|---|---|---|---|---|---|---|
`;
rows.forEach((r, i) => {
  const [lo, hi] = BOSSES[r.t.boss].wild ? WILD_TARGET : TARGET, ok = r.real >= lo && r.real <= hi;
  md += `| ${i + 1} | ${r.t.title} | ${r.t.options.map((o) => o.map(req).join(' **and** ')).join(' **or** ')} | ${Math.round(r.mean)} | **${fmt(r.real)}** | ${fmt(r.real / TEAM)} | ${fmt(r.p10)}–${fmt(r.p90)} | ${r.steady ? 'steady' : 'luck'} | ${ok ? '✓' : r.real < lo ? 'short' : 'long'} |\n`;
});
const nSteady = rows.filter((r) => r.steady).length;
md += `\n**${rows.length} tasks** over ${new Set(rows.map((r) => r.t.boss)).size} bosses — ${nSteady} steady, ${rows.length - nSteady} luck.\n`;
md += `\n## Not used (yet)\n\n${NOT_USED.map(([b, why]) => `- **${b}** — ${why}`).join('\n')}\n`;
md += `\n## Bosses used (rates per kill, OSRS Wiki; kph = WOM EHB, main; team kph = my estimate)\n\n| Boss | kph | Uniques | Pet |\n|---|---|---|---|\n`;
const uniq = (b) => Object.entries(b.drops).length > 8 && new Set(Object.values(b.drops)).size === 1
  ? `${Object.keys(b.drops).length} pieces, each 1/${Math.round(1 / Object.values(b.drops)[0])}`
  : Object.entries(b.drops).map(([n, p]) => `${n} 1/${Math.round(1 / p)}`).join(', ');
for (const b of Object.values(BOSSES).filter((x) => TASKS.some((t) => BOSSES[t.boss] === x))) md += `| ${b.name}${b.wild ? ' (Wilderness)' : ''}${b.team ? ' (team)' : ''} | ${b.kph}${b.unit ? ` ${b.unit}` : ''}/h | ${uniq(b)}${b.set ? `, ${b.set.pieces.join(' / ')} (any piece 1/${Math.round(1 / b.set.any)}${b.set.noDupe ? ', no duplicates until the set is done' : ''})` : ''}${b.note ? ` — ${b.note}` : ''} | ${b.pet ? `${b.pet} 1/${Math.round(1 / b.petRate)}` : '—'} |\n`;
if (!ONLY) fs.writeFileSync('art/TASK-POOL.md', md);
for (const r of rows) console.log(fmt(r.real).padStart(5), `${fmt(r.p10)}–${fmt(r.p90)}`.padStart(11), (r.steady ? 'steady' : 'luck').padEnd(7), r.t.title);
