// task-pool-01 (owner 2026-10-29): sizes the Monster Room boss-unique tasks. Every task is simulated kill by kill from the
// OSRS Wiki drop rates; its expected time = kills ÷ Wise Old Man's EHB kills-per-hour (main accounts, a maxed efficient
// player), × REAL for event players. Target (owner): 10–14 player-hours per room. Writes art/TASK-POOL.md.
// Rates: OSRS Wiki boss pages (fetched 2026-10-29); kph: wise-old-man server/src/api/modules/efficiency/configs/ehb/main.ehb.ts.
// node scripts/task-pool-sim.mjs
import fs from 'node:fs';

const REAL = 1.5; // event players take ~1.5× the EHB time (EHB = maxed + efficient) — owner 2026-10-29: "the 1.5 is good for now"
const TARGET = [10, 14]; // player-hours per room (owner 2026-10-29, teams of 4: "i think i rather have the rooms at 10-14hrs")
const WILD_TARGET = [8.5, 12]; // Wilderness bosses ≈ 15 % shorter (owner 2026-10-29: "make wilderness a bit more forgiving")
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
  dt2: { name: 'Desert Treasure II bosses', members: ['vardorvis', 'duke', 'leviathan', 'whisperer'] },
  wildy: { name: 'Wilderness bosses', members: ['callisto', 'vetion', 'venenatis'] },
};
const members = (k) => FAMILIES[k]?.members ?? [k];
const itemsOf = (b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].set?.pieces ?? []), ...(BOSSES[b].vestige ? [BOSSES[b].vestige.item] : [])];
const all = (k) => [...new Set(members(k).flatMap(itemsOf))];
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
const DK_RINGS = ['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'];
const BARROWS_SLOT = (i) => all('barrows').filter((_, j) => j % 4 === i); // per brother: helm, body, legs, weapon

/**
 * The draft tasks. An option is done when ALL its requirements are; the task when ANY option is (DropTask.options).
 * Requirement: need(items, count) = that many of them in total; need(items, count, true) = that many DIFFERENT ones.
 */
const TASKS = [
  task('zulrah', 'Zulrah: 3 uniques', [need(all('zulrah'), 3)]),
  task('zulrah', 'Zulrah: a Tanzanite fang and a Magic fang, or a Serpentine visage', [need('Tanzanite fang'), need('Magic fang')], [need('Serpentine visage')]),
  task('vorkath', "Vorkath: 6 Vorkath's heads", [need("Vorkath's head", 6)]),
  task('vorkath', 'Vorkath: 9 heads, or a Dragonbone necklace and a head, or a visage or the jar', [need("Vorkath's head", 9)], [need('Dragonbone necklace'), need("Vorkath's head")], [need(VORK_RARE)]),
  task('graardor', 'Bandos: 3 armour pieces and a godsword shard', [need(BANDOS_ARMOUR, 3), need(GS_SHARDS)]),
  task('kq', 'Kalphite Queen: a Dragon pickaxe and 2 Kq heads, or 10 Dragon 2h swords', [need('Dragon pickaxe'), need('Kq head', 2)], [need('Dragon 2h sword', 10)]),
  task('muspah', 'Phantom Muspah: 2 Venator shards and 2 Ancient icons', [need('Venator shard', 2), need('Ancient icon', 2)]),
  task('muspah', 'Phantom Muspah: 8 uniques', [need(all('muspah'), 8)]),
  task('vardorvis', 'Vardorvis: a big unique, or 2 Chromium ingots', [need(VARD_BIG)], [need('Chromium ingot', 2)]),
  task('vardorvis', 'Vardorvis: 4 Blood quartz, or a big unique', [need('Blood quartz', 4)], [need(VARD_BIG)]),
  task('duke', 'Duke Sucellus: a big unique and an Ice quartz, or 3 Chromium ingots and 2 Ice quartz', [need(DUKE_BIG), need('Ice quartz')], [need('Chromium ingot', 3), need('Ice quartz', 2)]),
  task('duke', 'Duke Sucellus: a Magus vestige or the Eye of the Duke, or 2 Chromium ingots and an Ice quartz', [need(['Magus vestige', 'Eye of the Duke'])], [need('Chromium ingot', 2), need('Ice quartz')]),
  task('barrows', 'Barrows: 3 Barrows weapons', [need(BARROWS_WEAPONS, 3)]),
  task('araxxor', 'Araxxor: 2 Noxious pieces, or an Araxyte fang and an Araxyte head', [need(BOSSES.araxxor.set.pieces, 2)], [need('Araxyte fang'), need('Araxyte head')]),
  task('araxxor', 'Araxxor: 2 Noxious pieces and 2 Araxyte heads, or an Araxyte fang', [need(BOSSES.araxxor.set.pieces, 2), need('Araxyte head', 2)], [need('Araxyte fang')]),
  task('zilyana', 'Commander Zilyana: an Armadyl crossbow and a Saradomin hilt, or 7 Saradomin swords', [need('Armadyl crossbow'), need('Saradomin hilt')], [need('Saradomin sword', 7)]),
  task('kreearra', "Kree'arra: 3 different armour pieces, or an Armadyl hilt", [need(ARMA_ARMOUR, 3, true)], [need('Armadyl hilt')]),
  task('kril', "K'ril Tsutsaroth: a Staff of the Dead and a Zamorak hilt, or 8 Zamorakian spears", [need('Staff of the Dead'), need('Zamorak hilt')], [need('Zamorakian spear', 8)]),
  task('nex', 'Nex: 1 unique', [need(all('nex'))]),
  task('cerberus', 'Cerberus: 5 uniques', [need(all('cerberus'), 5)]),
  task('cerberus', 'Cerberus: a Smouldering stone and 2 crystals', [need('Smouldering stone'), need(CERB_CRYSTALS, 2)]),
  task('hydra', 'Alchemical Hydra: 6 uniques', [need(all('hydra'), 6)]),
  task('hydra', 'Alchemical Hydra: a Hydra leather or a Hydra tail, and 2 ring pieces', [need(['Hydra leather', 'Hydra tail']), need(HYDRA_RING, 2)]),
  task('kraken', 'Kraken: 4 uniques', [need(all('kraken'), 4)]),
  task('kraken', 'Kraken: a Trident of the Seas and 2 Kraken tentacles', [need('Trident of the Seas (full)'), need('Kraken tentacle', 2)]),
  task('thermy', 'Thermonuclear smoke devil: a Dragon chainbody and 2 Occult necklaces', [need('Dragon chainbody'), need('Occult necklace', 2)]),
  task('sire', 'Abyssal Sire: 2 Bludgeon pieces and an Abyssal dagger, or an Abyssal whip', [need(BOSSES.sire.set.pieces, 2), need('Abyssal dagger')], [need('Abyssal whip')]),
  task('sire', 'Abyssal Sire: 4 uniques', [need(all('sire'), 4)]),
  task('gg', 'Grotesque Guardians: 7 uniques', [need(all('gg'), 7)]),
  task('gg', 'Grotesque Guardians: a Black tourmaline core, or a Granite hammer and 2 Granite rings', [need('Black tourmaline core')], [need('Granite hammer'), need('Granite ring', 2)]),
  task('kbd', 'King Black Dragon: 2 Dragon pickaxes, or a Draconic visage', [need('Dragon pickaxe', 2)], [need('Draconic visage')]),
  task('leviathan', 'The Leviathan: a big unique, or 3 Chromium ingots', [need(LEVI_BIG)], [need('Chromium ingot', 3)]),
  task('whisperer', 'The Whisperer: a big unique, or 4 Chromium ingots', [need(WHISP_BIG)], [need('Chromium ingot', 4)]),
  task('whisperer', "The Whisperer: a Siren's staff or a Virtus piece, or 3 Chromium ingots", [need(["Siren's staff", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'])], [need('Chromium ingot', 3)]),
  task('cg', 'Corrupted Gauntlet: 2 crystal seeds', [need(['Crystal weapon seed', 'Crystal armour seed'], 2)]),
  task('vetion', "Vet'ion: 7 uniques", [need(all('vetion'), 7)]),
  task('vetion', "Vet'ion: a Voidwaker blade and a Skull of Vet'ion", [need('Voidwaker blade'), need("Skull of Vet'ion")]),
  task('venenatis', 'Venenatis: a Voidwaker gem, a Treasonous ring, Fangs of Venenatis and 2 Dragon pickaxes', [need('Voidwaker gem'), need('Treasonous ring'), need('Fangs of Venenatis'), need('Dragon pickaxe', 2)]),
  task('artio', 'Artio: 5 uniques', [need(all('artio'), 5)]),
  task('artio', 'Artio: Claws of Callisto and a Dragon pickaxe, or a Tyrannical ring and a Voidwaker hilt', [need('Claws of Callisto'), need('Dragon pickaxe')], [need('Tyrannical ring'), need('Voidwaker hilt')]),
  task('calvarion', "Calvar'ion: 4 uniques", [need(all('calvarion'), 4)]),
  task('calvarion', "Calvar'ion: a Skull of Vet'ion, or a Ring of the gods and a Dragon pickaxe", [need("Skull of Vet'ion")], [need('Ring of the gods'), need('Dragon pickaxe')]),
  task('spindel', 'Spindel: 4 uniques', [need(all('spindel'), 4)]),
  task('spindel', 'Spindel: Fangs of Venenatis, or a Treasonous ring and a Dragon pickaxe', [need('Fangs of Venenatis')], [need('Treasonous ring'), need('Dragon pickaxe')]),
  task('scorpia', 'Scorpia: 7 Odium shards, or 7 Malediction shards', [need('Odium shard 3', 7)], [need('Malediction shard 3', 7)]),
  task('tempoross', 'Tempoross: 3 uniques', [need(all('tempoross'), 3)]),
  task('tempoross', 'Tempoross: a Big harpoonfish or a Tome of Water, or 2 Fish barrels and 2 Tackle boxes', [need(['Big harpoonfish', 'Tome of Water (empty)'])], [need('Fish barrel', 2), need('Tackle box', 2)]),
  task('wintertodt', 'Wintertodt: 6 uniques', [need(all('wintertodt'), 6)]),
  task('wintertodt', 'Wintertodt: 2 Pyromancer pieces, or a Tome of Fire', [need(BOSSES.wintertodt.set.pieces, 2)], [need('Tome of Fire (empty)')]),
  task('titans', 'Royal Titans: 7 staff crowns', [need(['Fire element staff crown', 'Ice element staff crown'], 7)]),
  task('doom', 'Doom of Mokhaiotl: 2 uniques', [need(all('doom'), 2)]),
  task('yama', 'Yama: an Oathplate piece, or 2 Soulflame horns', [need(['Oathplate helm', 'Oathplate chest', 'Oathplate legs'])], [need('Soulflame horn', 2)]),
  task('colosseum', 'Fortis Colosseum: 2 different Sunfire pieces and an Echo crystal', [need(BOSSES.colosseum.set.pieces, 2, true), need('Echo crystal')]),
  task('colosseum', 'Fortis Colosseum: Tonalztics of Ralos, or the full Sunfire fanatic set', [need('Tonalztics of Ralos (uncharged)')], [need(BOSSES.colosseum.set.pieces, 3, true)]),
  task('lunar', 'Moons of Peril: 8 uniques', [need(all('lunar'), 8)]),
  task('lunar', 'Moons of Peril: 2 Moon weapons and 2 armour pieces', [need(MOON_WEAPONS, 2), need(without('lunar', ...MOON_WEAPONS), 2)]),
  task('hueycoatl', 'The Hueycoatl: 8 Hueycoatl hides', [need('Hueycoatl hide', 8)]),
  task('hueycoatl', 'The Hueycoatl: a Dragon hunter wand and 2 Tomes of Earth', [need('Dragon hunter wand'), need('Tome of Earth (empty)', 2)]),
  task('amoxliatl', 'Amoxliatl: 8 Glacial temotli', [need('Glacial temotli', 8)]),
  // families (owner 2026-10-29, option B)
  task('gwd', "God Wars: a unique from each general, and 6 uniques in total (shards don't count)", [...FAMILIES.gwd.members.map((k) => from(k, need(without(k, ...GS_SHARDS)))), need(without('gwd', ...GS_SHARDS), 6)]),
  task('gwd', 'God Wars: 3 Bandos or Armadyl armour pieces, at least one of each', [need([...BANDOS_ARMOUR, ...ARMA_ARMOUR], 3), need(BANDOS_ARMOUR), need(ARMA_ARMOUR)]),
  task('dks', 'Dagannoth Kings: 2 of each ring, or 12 rings', [...DK_RINGS.map((n) => need(n, 2))], [need(DK_RINGS, 12)]),
  task('dks', 'Dagannoth Kings: 9 rings, at least one of each', [need(DK_RINGS, 9), need(DK_RINGS, 4, true)]),
  task('dt2', 'Desert Treasure II: a Blood quartz and an Ice quartz', [need('Blood quartz'), need('Ice quartz')]),
  task('wildy', "Wilderness: Claws of Callisto, a Skull of Vet'ion, Fangs of Venenatis and 2 Dragon pickaxes", [need('Claws of Callisto'), need("Skull of Vet'ion"), need('Fangs of Venenatis'), need('Dragon pickaxe', 2)]),
  task('wildy', 'Wilderness: 2 different Voidwaker pieces and 2 Dragon pickaxes', [need(['Voidwaker hilt', 'Voidwaker blade', 'Voidwaker gem'], 2, true), need('Dragon pickaxe', 2)]),
  task('barrows', 'Barrows: 2 helms, 2 bodies, 2 legs and a weapon (any brothers)', [need(BARROWS_SLOT(0), 2), need(BARROWS_SLOT(1), 2), need(BARROWS_SLOT(2), 2), need(BARROWS_SLOT(3))]),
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
const hoursPerKill = (b) => (b.team ? TEAM : b.realRate ? 1 : REAL) / b.kph;
const dropsOf = (k) => new Set(itemsOf(k));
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
  const got = {}, gotFrom = {}, spent = Object.fromEntries(bosses.map((k) => [k, 0])), killsOn = {}, progress = {}, own = {};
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
    const who = `${k}:${(killsOn[k] = (killsOn[k] ?? 0) + 1) % TEAM}`; // the team's players kill in turn
    if (b.vestige) { // each player needs 3 progress rolls of their own
      if (rnd() < b.vestige.progress && (progress[who] = (progress[who] ?? 0) + 1) % 3 === 0) add(k, b.vestige.item);
    }
    if (b.set && rnd() < b.set.any) { // noDupe: the game gives a piece THIS player lacks until their set is complete
      const mine = (own[who] ??= {}), missing = b.set.pieces.filter((n) => !mine[n]), pool = b.set.noDupe && missing.length ? missing : b.set.pieces;
      const n = pool[Math.floor(rnd() * pool.length)];
      mine[n] = true;
      add(k, n);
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
> efficient) × **${REAL}** for event players (owner: good for now). Target **${TARGET[0]}–${TARGET[1]} h** per room (owner);
> Wilderness **${WILD_TARGET[0]}–${WILD_TARGET[1]} h** (owner: "a bit more forgiving"). **Team** bosses (Nex): kills ÷ a realistic
> ${TEAM}-player team's kills per hour (my estimate) × ${TEAM} players, no ×${REAL}.
> p10 / p90: the lucky 10 % of teams finish before the first, the unlucky 10 % after the second. **Kind**: steady =
> the unlucky 10 % need at most ${STEADY}× the average (many common drops); luck = a rare drop decides it. Owner: per boss one
> of each where the boss allows it.
> Drop rates checked against the OSRS Wiki drop tables by \`scripts/task-pool-wiki-check.mjs\` (all 42 bosses, item names + rates).
> Every task also clears at once on the boss's pet (owner; any member's pet for a family; included in the simulation). "different" = duplicates don't count (new: needs a small engine addition).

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
// the same list as a spreadsheet (owner 2026-10-29: "can you give me the list as a file")
const cell = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : `"${String(v).replace(/"/g, '""')}"`);
const csv = [['#', 'Boss', 'Task', 'Requirement', 'Team hours', `Hours per player (team of ${TEAM})`, 'Lucky 10 % (team h)', 'Unlucky 10 % (team h)', 'Kind', 'Wilderness', 'Pet also completes it'].map(cell).join(',')]
  .concat(rows.map((r, i) => [i + 1, FAMILIES[r.t.boss]?.name ?? BOSSES[r.t.boss].name, r.t.title, r.t.options.map((o) => o.map(req).join(' and ')).join(' OR '), r.real, r.real / TEAM, r.p10, r.p90, r.steady ? 'steady' : 'luck', members(r.t.boss).every((k) => BOSSES[k].wild) ? 'yes' : '', members(r.t.boss).map((k) => BOSSES[k].pet).filter(Boolean).join(' / ')].map(cell).join(',')));
if (!ONLY) {
  fs.writeFileSync('art/TASK-POOL.md', md);
  fs.writeFileSync('art/TASK-POOL.csv', `\uFEFF${csv.join('\r\n')}\r\n`);
}
for (const r of rows) console.log(fmt(r.real).padStart(5), `${fmt(r.p10)}–${fmt(r.p90)}`.padStart(11), (r.steady ? 'steady' : 'luck').padEnd(7), r.t.title, r.solo === null ? '' : `[one boss only: ${r.solo === Infinity ? 'needs several' : fmt(r.solo)}${r.route ? ` → ${r.route}` : ''}]`);
