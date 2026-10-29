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

/**
 * Boss families (owner 2026-10-29, option B): one room task that counts drops from any boss in the family, so a team is
 * not locked on one boss for a whole room. The room's sprite is one member, drawn at event start.
 */
const FAMILIES = {
  gwd: { name: 'God Wars generals', members: ['graardor', 'zilyana', 'kreearra', 'kril'] },
  dks: { name: 'Dagannoth Kings', members: ['rex', 'prime', 'supreme'] },
  dt2: { name: 'Desert Treasure II bosses', members: ['vardorvis', 'duke', 'leviathan', 'whisperer'] },
  wildy: { name: 'Wilderness bosses', members: ['callisto', 'vetion', 'venenatis'] },
};
const members = (k) => FAMILIES[k]?.members ?? [k];
const all = (k) => [...new Set(members(k).flatMap((b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].set?.pieces ?? [])]))];
const without = (b, ...x) => all(b).filter((n) => !x.includes(n));

const need = (items, count = 1, distinct = false) => ({ items: [items].flat(), count, ...(distinct && { distinct }) });
/** The same requirement, but only drops from this one boss count (family tasks: "2 uniques from each general"). */
const from = (boss, r) => ({ ...r, from: boss });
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
const DT2_BIG = [...new Set([...VARD_BIG, ...DUKE_BIG, ...LEVI_BIG, ...WHISP_BIG])];
const DK_RINGS = ['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'];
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
  task('graardor', 'Bandos: 2 different armour pieces and 2 godsword shards', [need(BANDOS_ARMOUR, 2, true), need(GS_SHARDS, 2)]),
  task('kq', 'Kalphite Queen: a Dragon pickaxe and 3 Kq heads, or 12 Dragon 2h swords', [need('Dragon pickaxe'), need('Kq head', 3)], [need('Dragon 2h sword', 12)]),
  task('muspah', 'Phantom Muspah: 3 Venator shards and 2 Ancient icons', [need('Venator shard', 3), need('Ancient icon', 2)]),
  task('muspah', 'Phantom Muspah: 9 uniques', [need(all('muspah'), 9)]),
  task('vardorvis', 'Vardorvis: a big unique and a Blood quartz, or 4 Chromium ingots', [need(VARD_BIG), need('Blood quartz')], [need('Chromium ingot', 4)]),
  task('vardorvis', 'Vardorvis: 7 Blood quartz, or a big unique', [need('Blood quartz', 7)], [need(VARD_BIG)]),
  task('duke', 'Duke Sucellus: a big unique and 2 Ice quartz, or 3 Chromium ingots and 3 Ice quartz', [need(DUKE_BIG), need('Ice quartz', 2)], [need('Chromium ingot', 3), need('Ice quartz', 3)]),
  task('duke', 'Duke Sucellus: a Magus vestige or the Eye of the Duke, and an Ice quartz; or 5 Chromium ingots', [need(['Magus vestige', 'Eye of the Duke']), need('Ice quartz')], [need('Chromium ingot', 5)]),
  task('barrows', 'Barrows: 4 Barrows weapons', [need(BARROWS_WEAPONS, 4)]),
  task('araxxor', 'Araxxor: the full Noxious halberd, or an Araxyte fang and an Araxyte head', [need(BOSSES.araxxor.set.pieces, 3, true)], [need('Araxyte fang'), need('Araxyte head')]),
  task('araxxor', 'Araxxor: 2 Noxious pieces and 3 Araxyte heads, or an Araxyte fang', [need(BOSSES.araxxor.set.pieces, 2), need('Araxyte head', 3)], [need('Araxyte fang')]),
  task('zilyana', 'Commander Zilyana: an Armadyl crossbow and a Saradomin hilt, or 7 Saradomin swords', [need('Armadyl crossbow'), need('Saradomin hilt')], [need('Saradomin sword', 7)]),
  task('kreearra', "Kree'arra: 3 different armour pieces, or an Armadyl hilt and a godsword shard", [need(ARMA_ARMOUR, 3, true)], [need('Armadyl hilt'), need(GS_SHARDS)]),
  task('kril', "K'ril Tsutsaroth: a Staff of the Dead and a Zamorak hilt, or 8 Zamorakian spears", [need('Staff of the Dead'), need('Zamorak hilt')], [need('Zamorakian spear', 8)]),
  task('nex', 'Nex: a Torva piece, Nihil horn or Ancient hilt, or 2 Zaryte vambraces', [need(NEX_BIG)], [need('Zaryte vambraces', 2)]),
  task('cerberus', 'Cerberus: 6 uniques', [need(all('cerberus'), 6)]),
  task('cerberus', 'Cerberus: a Smouldering stone and 3 crystals', [need('Smouldering stone'), need(CERB_CRYSTALS, 3)]),
  task('hydra', 'Alchemical Hydra: 7 uniques', [need(all('hydra'), 7)]),
  task('hydra', 'Alchemical Hydra: a Hydra leather or a Hydra tail, and 2 ring pieces', [need(['Hydra leather', 'Hydra tail']), need(HYDRA_RING, 2)]),
  task('kraken', 'Kraken: 5 uniques', [need(all('kraken'), 5)]),
  task('kraken', 'Kraken: a Trident of the Seas and 3 Kraken tentacles', [need('Trident of the Seas (full)'), need('Kraken tentacle', 3)]),
  task('thermy', 'Thermonuclear smoke devil: a Dragon chainbody and 2 Occult necklaces', [need('Dragon chainbody'), need('Occult necklace', 2)]),
  task('sire', 'Abyssal Sire: the full Abyssal bludgeon and an Abyssal dagger, or an Abyssal whip', [need(BOSSES.sire.set.pieces, 3, true), need('Abyssal dagger')], [need('Abyssal whip')]),
  task('sire', 'Abyssal Sire: 4 uniques', [need(all('sire'), 4)]),
  task('gg', 'Grotesque Guardians: 7 uniques', [need(all('gg'), 7)]),
  task('gg', 'Grotesque Guardians: a Black tourmaline core and a Granite ring, or a Granite hammer and 2 Granite rings', [need('Black tourmaline core'), need('Granite ring')], [need('Granite hammer'), need('Granite ring', 2)]),
  task('kbd', 'King Black Dragon: 2 Dragon pickaxes, or a Draconic visage', [need('Dragon pickaxe', 2)], [need('Draconic visage')]),
  task('leviathan', 'The Leviathan: a big unique and a Chromium ingot, or 5 Chromium ingots', [need(LEVI_BIG), need('Chromium ingot')], [need('Chromium ingot', 5)]),
  task('whisperer', 'The Whisperer: a big unique and a Chromium ingot, or 5 Chromium ingots', [need(WHISP_BIG), need('Chromium ingot')], [need('Chromium ingot', 5)]),
  task('whisperer', "The Whisperer: a Bellator vestige or a Siren's staff, or 3 Chromium ingots", [need(['Bellator vestige', "Siren's staff"])], [need('Chromium ingot', 3)]),
  task('cg', 'Corrupted Gauntlet: 3 crystal seeds', [need(['Crystal weapon seed', 'Crystal armour seed'], 3)]),
  task('vetion', "Vet'ion: 8 uniques", [need(all('vetion'), 8)]),
  task('vetion', "Vet'ion: a Voidwaker blade, a Skull of Vet'ion and a Dragon pickaxe", [need('Voidwaker blade'), need("Skull of Vet'ion"), need('Dragon pickaxe')]),
  task('venenatis', 'Venenatis: a Voidwaker gem, a Treasonous ring, Fangs of Venenatis and 2 Dragon pickaxes', [need('Voidwaker gem'), need('Treasonous ring'), need('Fangs of Venenatis'), need('Dragon pickaxe', 2)]),
  task('artio', 'Artio: 5 uniques', [need(all('artio'), 5)]),
  task('artio', 'Artio: Claws of Callisto and a Dragon pickaxe, or a Tyrannical ring and a Voidwaker hilt', [need('Claws of Callisto'), need('Dragon pickaxe')], [need('Tyrannical ring'), need('Voidwaker hilt')]),
  task('calvarion', "Calvar'ion: 5 uniques", [need(all('calvarion'), 5)]),
  task('calvarion', "Calvar'ion: a Skull of Vet'ion and a Dragon pickaxe, or a Ring of the gods and a Voidwaker blade", [need("Skull of Vet'ion"), need('Dragon pickaxe')], [need('Ring of the gods'), need('Voidwaker blade')]),
  task('spindel', 'Spindel: 5 uniques', [need(all('spindel'), 5)]),
  task('spindel', 'Spindel: Fangs of Venenatis and a Dragon pickaxe, or a Treasonous ring and a Voidwaker gem', [need('Fangs of Venenatis'), need('Dragon pickaxe')], [need('Treasonous ring'), need('Voidwaker gem')]),
  task('scorpia', 'Scorpia: 7 Odium shards, or 7 Malediction shards', [need('Odium shard 3', 7)], [need('Malediction shard 3', 7)]),
  task('tempoross', 'Tempoross: 4 uniques', [need(all('tempoross'), 4)]),
  task('tempoross', 'Tempoross: a Big harpoonfish or a Tome of Water, or 2 Fish barrels and 2 Tackle boxes', [need(['Big harpoonfish', 'Tome of Water (empty)'])], [need('Fish barrel', 2), need('Tackle box', 2)]),
  task('wintertodt', 'Wintertodt: 7 uniques', [need(all('wintertodt'), 7)]),
  task('wintertodt', 'Wintertodt: 3 Pyromancer pieces, or a Tome of Fire', [need(BOSSES.wintertodt.set.pieces, 3)], [need('Tome of Fire (empty)')]),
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
  // families (owner 2026-10-29, option B)
  task('gwd', "God Wars: a unique from each general, and 8 uniques in total (shards don't count)", [...FAMILIES.gwd.members.map((k) => from(k, need(without(k, ...GS_SHARDS)))), need(without('gwd', ...GS_SHARDS), 8)]),
  task('gwd', 'God Wars: 2 Bandos and 2 Armadyl armour pieces', [need(BANDOS_ARMOUR, 2), need(ARMA_ARMOUR, 2)]),
  task('dks', 'Dagannoth Kings: 3 of each ring', [need('Berserker ring', 3), need('Warrior ring', 3), need('Seers ring', 3), need('Archers ring', 3)]),
  task('dks', 'Dagannoth Kings: 5 Berserker rings and 5 Archers rings', [need('Berserker ring', 5), need('Archers ring', 5)]),
  task('dks', 'Dagannoth Kings: 5 Seers rings and 5 Warrior rings', [need('Seers ring', 5), need('Warrior ring', 5)]),
  task('dks', 'Dagannoth Kings: 12 rings, at least one of each', [need(DK_RINGS, 12), need(DK_RINGS, 4, true)]),
  task('dt2', 'Desert Treasure II: a big unique, a Chromium ingot and a quartz', [need(DT2_BIG), need('Chromium ingot'), need(['Blood quartz', 'Ice quartz', 'Shadow quartz'])]),
  task('dt2', 'Desert Treasure II: a Blood quartz and an Ice quartz', [need('Blood quartz'), need('Ice quartz')]),
  task('wildy', "Wilderness: Claws of Callisto, a Skull of Vet'ion, Fangs of Venenatis and 2 Dragon pickaxes", [need('Claws of Callisto'), need("Skull of Vet'ion"), need('Fangs of Venenatis'), need('Dragon pickaxe', 2)]),
  task('wildy', 'Wilderness: 2 different Voidwaker pieces and 2 Dragon pickaxes', [need(['Voidwaker hilt', 'Voidwaker blade', 'Voidwaker gem'], 2, true), need('Dragon pickaxe', 2)]),
  task('wildy', 'Wilderness: 2 different wilderness rings', [need(['Tyrannical ring', 'Ring of the gods', 'Treasonous ring'], 2, true)]),
  task('barrows', 'Barrows: an item from each of the 6 brothers', [...['Ahrim', 'Dharok', 'Guthan', 'Karil', 'Torag', 'Verac'].map((who) => need(all('barrows').filter((n) => n.startsWith(who))))]),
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
function met(req, got, gotFrom) {
  const g = req.from ? (gotFrom[req.from] ?? {}) : got;
  if (req.distinct) return req.items.filter((n) => g[n]).length >= req.count;
  return req.items.reduce((s, n) => s + (g[n] ?? 0), 0) >= req.count;
}
const hoursPerKill = (b) => (b.team ? TEAM : REAL) / b.kph;
const dropsOf = (k) => new Set([...Object.keys(BOSSES[k].drops), ...(BOSSES[k].set?.pieces ?? [])]);
/** Can boss k still help: does it drop an item of an unmet requirement (from k, or from anyone)? */
const helps = (k, task, got, gotFrom) => task.options.some((o) => o.some((r) => !met(r, got, gotFrom) && (!r.from || r.from === k) && r.items.some((n) => dropsOf(k).has(n))));
/** Can boss k alone finish the task (some option where every requirement is droppable by k)? */
const canFinish = (k, task) => task.options.some((o) => o.every((r) => (!r.from || r.from === k) && r.items.filter((n) => dropsOf(k).has(n)).length >= (r.distinct ? r.count : 1)));
/**
 * One simulated team: player-hours until the task is done. Several bosses (a family): the team spreads its time evenly
 * over the members that can still help, always killing the one it has spent the least time on. Any member's pet
 * clears the task. Infinity = these bosses alone can't finish it.
 */
function hoursFor(task, bosses) {
  const got = {}, gotFrom = {}, spent = Object.fromEntries(bosses.map((k) => [k, 0]));
  const add = (k, n) => {
    got[n] = (got[n] ?? 0) + 1;
    (gotFrom[k] ??= {})[n] = (gotFrom[k][n] ?? 0) + 1;
  };
  for (let kills = 0; kills < 100000; kills++) {
    const useful = bosses.filter((c) => helps(c, task, got, gotFrom));
    if (!useful.length) return Infinity;
    const k = useful.reduce((a, c) => (spent[c] < spent[a] ? c : a));
    const b = BOSSES[k];
    spent[k] += hoursPerKill(b);
    for (const [n, p] of Object.entries(b.drops)) if (rnd() < p) add(k, n);
    if (b.set && rnd() < b.set.any) { // noDupe: the game gives a piece you lack until the set is complete
      const missing = b.set.pieces.filter((n) => !gotFrom[k]?.[n]), pool = b.set.noDupe && missing.length ? missing : b.set.pieces;
      add(k, pool[Math.floor(rnd() * pool.length)]);
    }
    const t = Object.values(spent).reduce((a, c) => a + c, 0);
    if (b.petRate && rnd() < b.petRate) return t;
    if (task.options.some((o) => o.every((r) => met(r, got, gotFrom)))) return t;
  }
  return Infinity;
}
const runs = (t, bosses) => Array.from({ length: RUNS }, () => hoursFor(t, bosses)).sort((a, b) => a - b);
const mean = (xs) => xs.reduce((a, c) => a + c, 0) / xs.length;
const ONLY = process.argv[2]; // tuning: only this boss's / family's tasks, art/TASK-POOL.md untouched
const rows = TASKS.filter((t) => !ONLY || t.boss === ONLY).map((t) => {
  const hs = runs(t, members(t.boss)), real = mean(hs), p90 = hs[Math.floor(RUNS * 0.9)];
  if (!FAMILIES[t.boss]) return { t, real, p10: hs[Math.floor(RUNS * 0.1)], p90, steady: p90 <= STEADY * real, solo: null };
  // a family task: could the team finish faster on ONE member? Then that is what teams will do, so it sets the hours.
  const soloRuns = members(t.boss).filter((k) => canFinish(k, t)).map((k) => ({ k, hs: runs(t, [k]) })).map((x) => ({ ...x, m: mean(x.hs) }));
  const best = soloRuns.reduce((a, c) => (c.m < a.m ? c : a), { m: Infinity });
  const pick = best.m < real ? best.hs : hs, r = mean(pick), q90 = pick[Math.floor(RUNS * 0.9)];
  return { t, real: r, p10: pick[Math.floor(RUNS * 0.1)], p90: q90, steady: q90 <= STEADY * r, solo: best.m, route: best.m < real ? BOSSES[best.k].name : null };
});

const fmt = (x) => x.toFixed(1);
const req = (r) => `${r.count}${r.distinct ? ' different' : ''} of ${r.items.length > 4 ? `${r.items.length} uniques` : r.items.join(' / ')}${r.from ? ` (from ${BOSSES[r.from].name})` : ''}`;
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
> Every task also clears at once on the boss's pet (any member's pet for a family; included in the simulation). "different" = duplicates don't count (new: needs a small engine addition).

| # | Task | Requirement | Hours | Per player (team of ${TEAM}) | p10–p90 | Kind | In target | One boss only |
|---|---|---|---|---|---|---|---|---|
`;
rows.forEach((r, i) => {
  const [lo, hi] = members(r.t.boss).every((k) => BOSSES[k].wild) ? WILD_TARGET : TARGET, ok = r.real >= lo && r.real <= hi;
  md += `| ${i + 1} | ${r.t.title} | ${r.t.options.map((o) => o.map(req).join(' **and** ')).join(' **or** ')} | **${fmt(r.real)}** | ${fmt(r.real / TEAM)} | ${fmt(r.p10)}–${fmt(r.p90)} | ${r.steady ? 'steady' : 'luck'} | ${ok ? '✓' : r.real < lo ? 'short' : 'long'} | ${r.solo === null ? '' : r.solo === Infinity ? 'needs several' : r.route ? `${fmt(r.solo)} — teams just do ${r.route}` : fmt(r.solo)} |\n`;
});
const nSteady = rows.filter((r) => r.steady).length;
md += `\n**${rows.length} tasks** over ${new Set(rows.flatMap((r) => members(r.t.boss))).size} bosses (${rows.filter((r) => FAMILIES[r.t.boss]).length} family tasks) — ${nSteady} steady, ${rows.length - nSteady} luck.\n`;
md += `\n**Families** (any member counts; the room shows one member, drawn at event start; the team spreads its time evenly in the simulation, "One boss only" = the fastest finish on a single member):\n\n${Object.values(FAMILIES).map((f) => `- **${f.name}**: ${f.members.map((k) => BOSSES[k].name).join(', ')}`).join('\n')}\n`;
md += `\n## Not used (yet)\n\n${NOT_USED.map(([b, why]) => `- **${b}** — ${why}`).join('\n')}\n`;
md += `\n## Bosses used (rates per kill, OSRS Wiki; kph = WOM EHB, main; team kph = my estimate)\n\n| Boss | kph | Uniques | Pet |\n|---|---|---|---|\n`;
const uniq = (b) => Object.entries(b.drops).length > 8 && new Set(Object.values(b.drops)).size === 1
  ? `${Object.keys(b.drops).length} pieces, each 1/${Math.round(1 / Object.values(b.drops)[0])}`
  : Object.entries(b.drops).map(([n, p]) => `${n} 1/${Math.round(1 / p)}`).join(', ');
for (const b of Object.values(BOSSES).filter((x) => TASKS.some((t) => members(t.boss).some((k) => BOSSES[k] === x)))) md += `| ${b.name}${b.wild ? ' (Wilderness)' : ''}${b.team ? ' (team)' : ''} | ${b.kph}${b.unit ? ` ${b.unit}` : ''}/h | ${uniq(b)}${b.set ? `, ${b.set.pieces.join(' / ')} (any piece 1/${Math.round(1 / b.set.any)}${b.set.noDupe ? ', no duplicates until the set is done' : ''})` : ''}${b.note ? ` — ${b.note}` : ''} | ${b.pet ? `${b.pet} 1/${Math.round(1 / b.petRate)}` : '—'} |\n`;
if (!ONLY) fs.writeFileSync('art/TASK-POOL.md', md);
for (const r of rows) console.log(fmt(r.real).padStart(5), `${fmt(r.p10)}–${fmt(r.p90)}`.padStart(11), (r.steady ? 'steady' : 'luck').padEnd(7), r.t.title, r.solo === null ? '' : `[one boss only: ${r.solo === Infinity ? 'needs several' : fmt(r.solo)}${r.route ? ` → ${r.route}` : ''}]`);
