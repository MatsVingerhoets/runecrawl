// task-pool-01 (owner 2026-10-29): sizes the Monster Room boss-unique tasks. Every task is simulated kill by kill from the
// OSRS Wiki drop rates; its expected time = kills ÷ Wise Old Man's EHB kills-per-hour (main accounts, a maxed efficient
// player), × REAL for event players. Target (owner): 10–14 player-hours per room. Writes art/TASK-POOL.md.
// Rates: OSRS Wiki boss pages (fetched 2026-10-29); kph: wise-old-man server/src/api/modules/efficiency/configs/ehb/main.ehb.ts.
// node scripts/task-pool-sim.mjs
import fs from 'node:fs';
import ExcelJS from 'exceljs';

const REAL = 1.5; // event players take ~1.5× the EHB time (EHB = maxed + efficient) — owner 2026-10-29: "the 1.5 is good for now"
// player-hours per room. Owner 2026-10-29: smaller rooms, more of them — the board grows ≈ 1.5× (9×9 / 7×10 / 12×6, path ≈ 1.4×),
// so rooms shrink from 10–14 h to 7–10 h for the same event length.
const TARGET = [7, 10];
/** Crypts (§7a): optional, the team chooses to enter and is held until done; ~2–3× a Monster Room (owner 2026-10-30: the
 * hard content that does not fit a room — Nex, Yama — goes here). */
const CRYPT_TARGET = [15, 25];
/** Boss rooms (end of each labyrinth): ~2–3 Monster Rooms of work. */
const BOSS_TARGET = [30, 40]; // owner 2026-10-31: CoX 3 purples or a Twisted bow, ToA 3 or a Shadow → ~33–36 h (was 20–30)
const WILD_TARGET = [6, 8.5]; // Wilderness bosses ≈ 15 % shorter (owner 2026-10-29: "make wilderness a bit more forgiving")
const TEAM = 4; // team bosses: a kill costs this many players' time (owner 2026-10-29: 4-player teams)
const RUNS = 4000;
const SLAYER = 1.5; // slayer-task bosses: +50 % time for getting the task (owner 2026-10-30), so their tasks ask ~⅓ less
const STEADY = 1.6; // a task is 'steady' when even the unlucky 10 % of teams need at most 1.6× the average; else 'luck'

import { BOSSES } from './task-pool-bosses.mjs';

/**
 * Boss families (owner 2026-10-29, option B): one room task that counts drops from any boss in the family, so a team is
 * not locked on one boss for a whole room. The room's sprite is one member, drawn at event start.
 */
const FAMILIES = {
  raids: { name: 'Raids', members: ['cox', 'tob', 'toa'] }, // owner 2026-10-31: a purple from any raid
  gwd: { name: 'God Wars generals', members: ['graardor', 'zilyana', 'kreearra', 'kril'] },
  dt2: { name: 'Desert Treasure II bosses', members: ['vardorvis', 'duke', 'leviathan', 'whisperer'] },
  // owner 2026-10-30: each big Wilderness boss and its solo counterpart are ONE task — the team picks which to kill
  bears: { name: 'Callisto & Artio', members: ['callisto', 'artio'] },
  skeletons: { name: "Vet'ion & Calvar'ion", members: ['vetion', 'calvarion'] },
  spiders: { name: 'Venenatis & Spindel', members: ['venenatis', 'spindel'] },
  wildy: { name: 'Wilderness bosses', members: ['callisto', 'artio', 'vetion', 'calvarion', 'venenatis', 'spindel'] },
  wards: { name: 'Wilderness ward bosses', members: ['fanatic', 'crazyarch', 'scorpia'] },
  slayer: { name: 'Slayer bosses', members: ['cerberus', 'hydra', 'kraken', 'thermy', 'sire', 'gg'] },
  varlamore: { name: 'Varlamore bosses', members: ['hueycoatl', 'amoxliatl', 'lunar'] },
  // raid OR rooms (owner 2026-11-01: "more raid rooms but with or's"): the raid's purple, or a nearby boss's goal
  rkebos: { name: 'Chambers of Xeric or Alchemical Hydra', members: ['cox', 'hydra'] },
  rtc: { name: 'Tombs of Amascut or Chambers of Xeric', members: ['toa', 'cox'] },
  rcb: { name: 'Chambers of Xeric or Theatre of Blood', members: ['cox', 'tob'] },
  rtb: { name: 'Tombs of Amascut or Theatre of Blood', members: ['toa', 'tob'] },
  rmory: { name: 'Theatre of Blood or Barrows', members: ['tob', 'barrows'] },
  bloodshard: { name: 'Blood shard sources', members: ['vyres', 'sentinel', 'venator'] },
};
const members = (k) => FAMILIES[k]?.members ?? [k];
const itemsOf = (b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].set?.pieces ?? []), ...(BOSSES[b].vestige ? [BOSSES[b].vestige.item] : [])];
const all = (k) => [...new Set(members(k).flatMap(itemsOf))];
const without = (b, ...x) => all(b).filter((n) => !x.includes(n));

const need = (items, count = 1, distinct = false) => ({ items: [items].flat(), count, ...(distinct && { distinct }) });
/** Clue tiers: `count` (different) uniques from a tier's whole log, shown as `label`. */
const clueLog = (k, count, distinct, label) => ({ ...need(itemsOf(k), count, distinct), label });
/** The same requirement, but only drops from this one boss count (family tasks: "2 uniques from each general"). */
const from = (boss, r) => ({ ...r, from: boss });
/** A unique (any of `items`) from `n` different bosses of the family — variety instead of a count (owner 2026-10-29). */
const fromBosses = (n, items) => ({ items, count: n, bosses: true });
/** id = '<boss or family>#<n>': stable across retunes, so the owner's review status (art/task-pool-status.json) stays attached. */
const task = (id, title, ...options) => ({ id, boss: id.split('#')[0], title, options });
const cryptTask = (id, title, ...options) => ({ ...task(id, title, ...options), crypt: true });
/** Labyrinth boss rooms (owner 2026-10-30): the raid at the end of a labyrinth asks a harder raid task than its Monster Rooms. */
const bossTask = (id, title, ...options) => ({ ...task(id, title, ...options), bossRoom: true });
/**
 * Multi-boss rooms (owner 2026-10-31: ~50 of the bigger board's Monster Rooms): a goal per boss, all required; the room
 * is a family of its own. A pet only finishes its own boss's goal, so pets are left out of these runs (conservative).
 */
const multi = (id, members, title, ...reqs) => {
  const key = id.split('#')[0];
  if (FAMILIES[key] && FAMILIES[key].members.join() !== members.join()) throw new Error(`multi ${id}: '${key}' is already another room's boss list`);
  FAMILIES[key] = { name: members.map((k) => BOSSES[k].name).join(' + '), members };
  return { ...task(id, title, reqs), multi: true };
};
/** The same, with either/or ways to finish (each option lists every boss's goal). */
const multiOr = (id, members, title, ...options) => ({ ...multi(id, members, title), options });
const targetOf = (t) => (t.bossRoom ? BOSS_TARGET : t.crypt ? CRYPT_TARGET : members(t.boss).every((k) => BOSSES[k].wild) ? WILD_TARGET : TARGET);
const KERIS_JEWELS = ['Eye of the Corruptor', 'Jewel of the Sun', 'Breach of the Scarab', 'Jewel of Amascut'];
/** A raid's purples: its drops without the per-player extras (keris jewels, thread). */
const purple = (k, ...x) => all(k).filter((n) => ![...KERIS_JEWELS, 'Thread of Elidinis', ...x].includes(n));
const BANDOS_ARMOUR = ['Bandos chestplate', 'Bandos tassets', 'Bandos boots'];
const ARMA_ARMOUR = ['Armadyl helmet', 'Armadyl chestplate', 'Armadyl chainskirt'];
const GS_SHARDS = ['Godsword shard 1', 'Godsword shard 2', 'Godsword shard 3'];
const VARD_BIG = ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const DUKE_BIG = ['Magus vestige', 'Eye of the Duke', 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const LEVI_BIG = ['Venator vestige', "Leviathan's lure", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const WHISP_BIG = ['Bellator vestige', "Siren's staff", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'];
const BARROWS_WEAPONS = ["Ahrim's staff", "Dharok's greataxe", "Guthan's warspear", "Karil's crossbow", "Torag's hammers", "Verac's flail"];
const HYDRA_RING = ["Hydra's eye", "Hydra's fang", "Hydra's heart"];
const REV_ARTEFACTS = ['Ancient emblem', 'Ancient totem', 'Ancient statuette', 'Ancient crystal', 'Ancient medallion', 'Ancient effigy', 'Ancient relic'];
const MOON_SET = (moon) => all('lunar').filter((n) => n.startsWith(`${moon} Moon`) || (moon === 'Eclipse' && n === 'Eclipse atlatl') || (moon === 'Blood' && n === 'Dual macuahuitl') || (moon === 'Blue' && n === 'Blue Moon spear'));
const MOON_WEAPONS = ['Eclipse atlatl', 'Dual macuahuitl', 'Blue Moon spear'];
const DK_RINGS = ['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'];
const BARROWS_SLOT = (i) => all('barrows').filter((_, j) => j % 4 === i); // per brother: helm, body, legs, weapon

/**
 * The draft tasks. An option is done when ALL its requirements are; the task when ANY option is (DropTask.options).
 * Requirement: need(items, count) = that many of them in total; need(items, count, true) = that many DIFFERENT ones.
 */
const TASKS = [
  // owner 2026-10-29: rooms 7–10 h (was 10–14) — every task about a third smaller, 2–4 drops instead of big counts
  task('zulrah#1', 'Zulrah: 2 uniques', [need(all('zulrah'), 2)]),
  task('zulrah#2', 'Zulrah: a Tanzanite fang or a Magic fang', [need(['Tanzanite fang', 'Magic fang'])]),
  task('zulrah#3', 'Zulrah: a Serpentine visage or an Uncut onyx', [need(['Serpentine visage', 'Uncut onyx'])]),
  task('vorkath#1', "Vorkath: 4 Vorkath's heads", [need("Vorkath's head", 4)]),
  task('vorkath#2', "Vorkath: a Dragonbone necklace, or 5 Vorkath's heads", [need('Dragonbone necklace')], [need("Vorkath's head", 5)]),
  task('graardor#1', 'Bandos: 2 armour pieces and a godsword shard', [need(BANDOS_ARMOUR, 2), need(GS_SHARDS)]),
  task('graardor#2', 'Bandos: a Bandos hilt, or 3 armour pieces', [need('Bandos hilt')], [need(BANDOS_ARMOUR, 3)]),
  task('zilyana#1', "Commander Zilyana: an Armadyl crossbow or a Saradomin hilt, and a Saradomin's light", [need(['Armadyl crossbow', 'Saradomin hilt']), need("Saradomin's light")]),
  task('zilyana#2', "Commander Zilyana: 2 Saradomin swords and a Saradomin's light", [need('Saradomin sword', 2), need("Saradomin's light")]),
  task('kreearra#1', "Kree'arra: 2 different armour pieces, or an Armadyl hilt", [need(ARMA_ARMOUR, 2, true)], [need('Armadyl hilt')]),
  task('kril#1', "K'ril Tsutsaroth: a Staff of the Dead or a Zamorak hilt, a Zamorakian spear and a Steam battlestaff", [need(['Staff of the Dead', 'Zamorak hilt']), need('Zamorakian spear'), need('Steam battlestaff')]),
  task('kril#2', "K'ril Tsutsaroth: 2 Zamorakian spears and 2 Steam battlestaffs", [need('Zamorakian spear', 2), need('Steam battlestaff', 2)]),
  task('kq#1', 'Kalphite Queen: a Kq head, a Dragon chainbody and a Dragon 2h sword', [need('Kq head'), need('Dragon chainbody'), need('Dragon 2h sword')]),
  task('kq#2', 'Kalphite Queen: a Dragon pickaxe, or 5 Kq heads', [need('Dragon pickaxe')], [need('Kq head', 5)]),
  task('muspah#1', 'Phantom Muspah: a Venator shard and 3 Ancient icons', [need('Venator shard'), need('Ancient icon', 3)]),
  task('muspah#2', 'Phantom Muspah: 5 uniques', [need(all('muspah'), 5)]),
  task('vardorvis#1', 'Vardorvis: a Blood quartz', [need('Blood quartz')]),
  task('vardorvis#2', 'Vardorvis: a Chromium ingot, or a big unique', [need('Chromium ingot')], [need(VARD_BIG)]),
  task('duke#1', 'Duke Sucellus: an Ice quartz', [need('Ice quartz')]),
  task('duke#2', 'Duke Sucellus: 2 Chromium ingots, or a big unique', [need('Chromium ingot', 2)], [need(DUKE_BIG)]),
  task('leviathan#1', 'The Leviathan: a Chromium ingot, or a big unique', [need('Chromium ingot')], [need(LEVI_BIG)]),
  task('leviathan#2', 'The Leviathan: a Smoke quartz', [need('Smoke quartz')]),
  task('whisperer#1', 'The Whisperer: 2 Chromium ingots, or a big unique', [need('Chromium ingot', 2)], [need(WHISP_BIG)]),
  task('whisperer#2', "The Whisperer: a Shadow quartz or a Siren's staff", [need(['Shadow quartz', "Siren's staff"])]),
  task('barrows#1', 'Barrows: 2 Barrows weapons', [need(BARROWS_WEAPONS, 2)]),
  task('barrows#2', 'Barrows: a helm, a body, legs and a weapon (any brothers)', [need(BARROWS_SLOT(0)), need(BARROWS_SLOT(1)), need(BARROWS_SLOT(2)), need(BARROWS_SLOT(3))]),
  task('barrows#3', 'Barrows: 8 Barrows pieces', [need(all('barrows'), 8)]),
  task('araxxor#1', 'Araxxor: a Noxious piece, or an Araxyte fang', [need(BOSSES.araxxor.set.pieces)], [need('Araxyte fang')]),
  task('araxxor#2', 'Araxxor: an Araxyte head or fang, or 2 Noxious pieces', [need(['Araxyte head', 'Araxyte fang'])], [need(BOSSES.araxxor.set.pieces, 2)]),
  task('cerberus#1', 'Cerberus: 2 uniques', [need(all('cerberus'), 2)]),
  task('cerberus#2', 'Cerberus: a Smouldering stone or a Primordial crystal', [need(['Smouldering stone', 'Primordial crystal'])]),
  task('hydra#1', 'Alchemical Hydra: 3 uniques', [need(all('hydra'), 3)]),
  task('hydra#2', 'Alchemical Hydra: 2 ring pieces', [need(HYDRA_RING, 2)]),
  task('kraken#1', 'Kraken: 2 uniques', [need(all('kraken'), 2)]),
  task('kraken#2', 'Kraken: a Trident of the Seas, or 2 Kraken tentacles', [need('Trident of the Seas (full)')], [need('Kraken tentacle', 2)]),
  task('thermy#1', 'Thermonuclear smoke devil: an Occult necklace and a Smoke battlestaff', [need('Occult necklace'), need('Smoke battlestaff')]),
  task('thermy#2', 'Thermonuclear smoke devil: a Dragon chainbody, or 3 Occult necklaces', [need('Dragon chainbody')], [need('Occult necklace', 3)]),
  task('sire#1', 'Abyssal Sire: a Bludgeon piece', [need(BOSSES.sire.set.pieces)]),
  task('sire#2', 'Abyssal Sire: an Abyssal dagger or whip, or 2 Bludgeon pieces', [need(['Abyssal dagger', 'Abyssal whip'])], [need(BOSSES.sire.set.pieces, 2)]),
  task('gg#1', 'Grotesque Guardians: 3 uniques', [need(all('gg'), 3)]),
  task('gg#2', 'Grotesque Guardians: a Granite hammer, a Granite ring or a Black tourmaline core', [need(['Granite hammer', 'Granite ring', 'Black tourmaline core'])]),
  task('kbd#1', 'King Black Dragon: a Dragon pickaxe or a Draconic visage', [need(['Dragon pickaxe', 'Draconic visage'])]),
  task('kbd#2', 'King Black Dragon: 6 Kbd heads', [need('Kbd heads', 6)]),
  task('dks#1', 'Dagannoth Kings: one of each ring', [...DK_RINGS.map((n) => need(n))]),
  task('dks#2', 'Dagannoth Kings: 6 rings', [need(DK_RINGS, 6)]),
  task('dks#3', 'Dagannoth Kings: a Seercull, a Mud battlestaff and a Dragon axe', [need('Seercull'), need('Mud battlestaff'), need('Dragon axe')]),
  task('bears#1', 'Callisto or Artio: 3 uniques', [need(all('bears'), 3)]),
  task('bears#2', 'Callisto or Artio: Claws of Callisto or a Tyrannical ring', [need(['Claws of Callisto', 'Tyrannical ring'])]),
  task('skeletons#1', "Vet'ion or Calvar'ion: 3 uniques", [need(all('skeletons'), 3)]),
  task('skeletons#2', "Vet'ion or Calvar'ion: a Skull of Vet'ion or a Ring of the gods", [need(["Skull of Vet'ion", 'Ring of the gods'])]),
  task('spiders#1', 'Venenatis or Spindel: 3 uniques', [need(all('spiders'), 3)]),
  task('spiders#2', 'Venenatis or Spindel: Fangs of Venenatis or a Treasonous ring', [need(['Fangs of Venenatis', 'Treasonous ring'])]),
  task('scorpia#1', 'Scorpia: 4 Odium shards, or 4 Malediction shards', [need('Odium shard 3', 4)], [need('Malediction shard 3', 4)]),
  task('crazyarch#1', 'Crazy archaeologist: an Odium shard 2, a Malediction shard 2 and a Fedora', [need('Odium shard 2'), need('Malediction shard 2'), need('Fedora')]),
  task('titans#1', 'Royal Titans: 2 staff crowns', [need(['Fire element staff crown', 'Ice element staff crown'], 2)]),
  task('doom#1', 'Doom of Mokhaiotl: a unique', [need(all('doom'))]),
  task('cg#1', 'Corrupted Gauntlet: 2 crystal seeds, or an Enhanced crystal weapon seed', [need(['Crystal weapon seed', 'Crystal armour seed'], 2)], [need('Enhanced crystal weapon seed')]),
  task('gauntlet#1', 'The Gauntlet: a crystal seed', [need(['Crystal weapon seed', 'Crystal armour seed', 'Enhanced crystal weapon seed'])]),
  task('lunar#1', 'Moons of Peril: 5 uniques', [need(all('lunar'), 5)]),
  task('lunar#2', 'Moons of Peril: a Moon weapon and 2 armour pieces', [need(MOON_WEAPONS), need(without('lunar', ...MOON_WEAPONS), 2)]),
  task('lunar#3', 'Moons of Peril: a piece from each Moon (Blood, Blue and Eclipse)', [need(MOON_SET('Blood')), need(MOON_SET('Blue')), need(MOON_SET('Eclipse'))]),
  task('hueycoatl#1', 'The Hueycoatl: 4 Hueycoatl hides', [need('Hueycoatl hide', 4)]),
  task('hueycoatl#2', 'The Hueycoatl: a Dragon hunter wand and 2 Hueycoatl hides', [need('Dragon hunter wand'), need('Hueycoatl hide', 2)]),
  task('hueycoatl#3', 'The Hueycoatl: a Tome of Earth and 3 Hueycoatl hides', [need('Tome of Earth (empty)'), need('Hueycoatl hide', 3)]),
  task('amoxliatl#1', 'Amoxliatl: 5 Glacial temotli', [need('Glacial temotli', 5)]),
  task('sarachnis#1', 'Sarachnis: 2 Sarachnis cudgels', [need('Sarachnis cudgel', 2)]),
  task('maggot#1', 'Maggot King: an Elder venator fang or a Crimson kisten', [need(['Elder venator fang', 'Crimson kisten'])]),
  task('madangel#1', 'Mad angel: 3 Hallowfell', [need('Hallowfell', 3)]),
  task('brutus#1', 'Brutus: a Beef and 4 Cow slippers', [need('Beef'), need('Cow slippers', 4)]),
  task('shellbane#1', "Shellbane Gryphon: 5 Belle's folly, 5 Elkhorn frags and 5 Pillar frags", [need("Belle's folly (tarnished)", 5), need('Elkhorn frag', 5), need('Pillar frag', 5)]),
  task('grail#1', 'Prifddinas: a Crystal grail (the rabbit in the elven cave) — short and funny (owner)', [need('Crystal grail')]),
  task('elves#1', 'Pickpocketing elves: 3 Enhanced crystal teleport seeds', [need('Enhanced crystal teleport seed', 3)]),
  task('bloodshard#1', 'A Blood shard (Vyrewatch Sentinels, Venators or pickpocketing vyres)', [need('Blood shard')]),
  task('revenants#1', 'Revenants: an Ancient totem, statuette, crystal, medallion, effigy or relic (emblems do not count)', [need(['Ancient totem', 'Ancient statuette', 'Ancient crystal', 'Ancient medallion', 'Ancient effigy', 'Ancient relic'])]),
  task('revenants#2', 'Revenants: an Ancient emblem, totem or statuette', [need(['Ancient emblem', 'Ancient totem', 'Ancient statuette'])]),
  task('revenants#3', 'Revenants: 2 ancient artefacts of any kind, or one rare drop: an Ancient medallion, effigy or relic, a revenant weapon or an Amulet of avarice', [need(REV_ARTEFACTS, 2)], [need(['Ancient medallion', 'Ancient effigy', 'Ancient relic', 'Amulet of avarice', "Craw's bow (u)", "Viggora's chainmace (u)", "Thammaron's sceptre (u)"])]),
  // Raids (owner 2026-10-30) — a raid costs the whole team's time; the labyrinth's boss room asks the bigger raid tasks below
  // owner 2026-10-30: a raid purple is OK in a Monster Room even at 12–13 h (exception to 7–10)
  task('toa#1', 'Tombs of Amascut: a purple', [need(purple('toa'))]),
  task('cox#1', 'Chambers of Xeric: a purple', [need(purple('cox'))]),
  // owner 2026-10-31: more raid rooms — a purple, or a steadier second route through the raid's own per-player loot
  task('toa#2', 'Tombs of Amascut: a purple or 2 different keris jewels', [need(purple('toa'))], [need(KERIS_JEWELS, 2, true)]),
  task('rkebos#1', 'Kebos: a Chambers of Xeric purple, or 3 Alchemical Hydra uniques', [need(purple('cox'))], [from('hydra', need(all('hydra'), 3))]),
  task('rtc#1', 'Raids: a Tombs of Amascut purple or a Chambers of Xeric purple', [need(purple('toa'))], [need(purple('cox'))]),
  task('rcb#1', 'Raids: a Chambers of Xeric purple or a Theatre of Blood purple', [need(purple('cox'))], [need(purple('tob'))]),
  task('rtb#1', 'Raids: a Tombs of Amascut purple or a Theatre of Blood purple', [need(purple('toa'))], [need(purple('tob'))]),
  task('rmory#1', 'Ver Sinhaza: a Theatre of Blood purple, or 9 Barrows pieces', [need(purple('tob'))], [need(all('barrows'), 9)]),
  task('toa#3', 'Tombs of Amascut: a purple, or the Thread of Elidinis and a keris jewel', [need(purple('toa'))], [need('Thread of Elidinis'), need(KERIS_JEWELS)]),
  task('raids#1', 'Raids: a purple from any raid (CoX, ToB or ToA)', [need([...purple('cox'), ...purple('tob'), ...purple('toa')])]),
  task('clueb#1', 'Beginner clues: 9 different beginner-clue log items (of 16)', [clueLog('clueb', 9, true, '9 different beginner-clue log items')]), // owner 2026-11-02: 9 (was 10)
  task('cluee#1', 'Easy clues: 22 different easy-clue log items', [clueLog('cluee', 22, true, '22 different easy-clue log items')]),
  task('cluem#1', 'Medium clues: 2 of Ranger boots, Wizard boots, Holy sandals, Spiked manacles or Climbing boots (g)', [need(['Ranger boots', 'Wizard boots', 'Holy sandals', 'Spiked manacles', 'Climbing boots (g)'], 2)]),
  task('cluem#2', 'Medium clues: 35 different medium-clue log items', [clueLog('cluem', 35, true, '35 different medium-clue log items')]),
  task('clueh#1', 'Hard clues: 8 different hard-clue log items', [clueLog('clueh', 8, true, '8 different hard-clue log items')]),
  task('gorilla#1', 'Demonic gorillas: a Zenyte shard and a ballista part', [need('Zenyte shard'), need(['Ballista limbs', 'Ballista spring', 'Light frame', 'Heavy frame', 'Monkey tail'])]),
  task('gorilla#2', 'Demonic gorillas: 2 different ballista parts', [need(['Ballista limbs', 'Ballista spring', 'Light frame', 'Heavy frame', 'Monkey tail'], 2, true)]),
  task('tormented#1', 'Tormented Demons: a Burning claw or a Tormented synapse, and a Smouldering heart', [need(['Burning claw', 'Tormented synapse']), need('Smouldering heart')]),
  // Boss rooms (end of each labyrinth): the harder raid tasks
  bossTask('toa#b1', "Tombs of Amascut: 3 purples or a Tumeken's shadow", [need(purple('toa'), 3)], [need("Tumeken's shadow (uncharged)")]),
  bossTask('cox#b1', 'Chambers of Xeric: 3 purples or a Twisted bow', [need(purple('cox'), 3)], [need('Twisted bow')]),
  bossTask('tob#b1', 'Theatre of Blood: 2 purples or a Scythe of vitur', [need(purple('tob'), 2)], [need('Scythe of vitur (uncharged)')]),
  // Crypt tasks (owner 2026-10-30): hard content too big for a 7–10 h room — the optional crypt behind the bone door
  cryptTask('nex#c1', 'Nex: a unique', [need(all('nex'))]),
  cryptTask('yama#c1', 'Yama: an Oathplate piece or a Soulflame horn', [need(['Oathplate helm', 'Oathplate chest', 'Oathplate legs', 'Soulflame horn'])]),
  cryptTask('phosani#c1', "Phosani's Nightmare: a unique", [need(without('phosani', 'Jar of Dreams'))]),
  cryptTask('corp#c1', 'Corporeal Beast: a Holy elixir', [need('Holy elixir')]),
  cryptTask('basknight#c1', 'Basilisk Knights: a Basilisk jaw (on a basilisk task)', [need('Basilisk jaw')]),
  cryptTask('revtask#c1', 'Revenants on a Krystilia task: a revenant weapon or an Amulet of avarice', [need(['Amulet of avarice', "Craw's bow (u)", "Viggora's chainmace (u)", "Thammaron's sceptre (u)"])]),
  cryptTask('cluel#c1', 'Elite clues: an elite-clue log item', [clueLog('cluel', 1, false, 'any elite-clue log item')]),
  cryptTask('tob#c1', 'Theatre of Blood: a purple', [need(purple('tob'))]),
  cryptTask('cox#c1', 'Chambers of Xeric: a purple other than a prayer scroll', [need(purple('cox', 'Dexterous prayer scroll', 'Arcane prayer scroll'))]),
  cryptTask('toa#c1', "Tombs of Amascut: an Osmumten's fang or a Lightbearer", [need(["Osmumten's fang", 'Lightbearer'])]),
  cryptTask('doom#c1', 'Doom of Mokhaiotl: 3 uniques', [need(all('doom'), 3)]),
  // families (owner 2026-10-29, option B): drops from any member count; the room shows one member's sprite
  task('gwd#1', "God Wars: a unique from each general (shards don't count)", [...FAMILIES.gwd.members.map((k) => from(k, need(without(k, ...GS_SHARDS))))]),
  task('gwd#2', 'God Wars: a Bandos armour piece and an Armadyl armour piece', [need(BANDOS_ARMOUR), need(ARMA_ARMOUR)]),
  task('dt2#1', 'Desert Treasure II: a unique from 2 different bosses', [fromBosses(2, all('dt2'))]),
  task('wards#1', 'Wilderness: a whole Odium ward or a whole Malediction ward (all 3 shards)', [need('Odium shard 1'), need('Odium shard 2'), need('Odium shard 3')], [need('Malediction shard 1'), need('Malediction shard 2'), need('Malediction shard 3')]),
  task('slayer#1', 'Slayer bosses: a unique from 3 different bosses', [fromBosses(3, all('slayer'))]),
  task('varlamore#1', 'Varlamore: a Dragon hunter wand or Tome of Earth, a Glacial temotli and 2 Moon armour pieces', [need(['Dragon hunter wand', 'Tome of Earth (empty)']), need('Glacial temotli'), need(without('lunar', ...MOON_WEAPONS), 2)]),
  // Multi-boss rooms (owner 2026-10-31): two or three bosses that belong together, a goal from each
  multi('mzv#1', ['zulrah', 'vorkath'], "Zulrah + Vorkath: a Zulrah unique (fang, visage or onyx) and 2 Vorkath's heads", from('zulrah', need(['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'])), from('vorkath', need("Vorkath's head", 2))),
  multi('msk#1', ['zilyana', 'kril'], 'Saradomin vs Zamorak: a Saradomin sword, and 3 of a Steam battlestaff / Zamorakian spear', from('zilyana', need('Saradomin sword')), from('kril', need(['Steam battlestaff', 'Zamorakian spear'], 3))),
  multi('mbk#1', ['graardor', 'kreearra'], 'Bandos vs Armadyl: a Bandos armour piece and an Armadyl armour piece', from('graardor', need(BANDOS_ARMOUR)), from('kreearra', need(ARMA_ARMOUR))),
  multi('mvd#1', ['vardorvis', 'duke'], 'Vardorvis + Duke Sucellus: a unique from each (quartz and ingots count)', from('vardorvis', need(all('vardorvis'))), from('duke', need(all('duke')))),
  multi('mlw#1', ['leviathan', 'whisperer'], 'The Leviathan + The Whisperer: a unique from each (quartz and ingots count)', from('leviathan', need(all('leviathan'))), from('whisperer', need(all('whisperer')))),
  multi('mmd#1', ['muspah', 'duke'], 'Ghorrock: 2 Ancient icons from Phantom Muspah and a Duke Sucellus unique', from('muspah', need('Ancient icon', 2)), from('duke', need(all('duke')))),
  multi('mks#1', ['kq', 'sarachnis'], 'Hive queens: 2 of a Dragon chainbody / Kq head, and a Sarachnis cudgel', from('kq', need(['Dragon chainbody', 'Kq head'], 2)), from('sarachnis', need('Sarachnis cudgel'))),
  multi('mha#1', ['hueycoatl', 'amoxliatl'], 'Varlamore: 2 Hueycoatl hides and 2 Glacial temotli', from('hueycoatl', need('Hueycoatl hide', 2)), from('amoxliatl', need('Glacial temotli', 2))),
  multi('mta#1', ['titans', 'amoxliatl'], 'Fire and ice: a staff crown from the Royal Titans and 2 Glacial temotli', from('titans', need(['Fire element staff crown', 'Ice element staff crown'])), from('amoxliatl', need('Glacial temotli', 2))),
  multi('mwt#1', ['artio', 'spindel', 'calvarion'], "Wilderness trio: a unique from Artio, Spindel and Calvar'ion", from('artio', need(all('artio'))), from('spindel', need(all('spindel'))), from('calvarion', need(all('calvarion')))),
  multi('mfc#1', ['fanatic', 'crazyarch'], 'Wilderness: 2 shards from the Chaos Fanatic, and 3 of a Fedora / shard from the Crazy archaeologist', from('fanatic', need(all('fanatic'), 2)), from('crazyarch', need(all('crazyarch'), 3))),
  multi('mkh#1', ['kbd', 'hueycoatl'], 'Dragons: 3 Kbd heads and 2 Hueycoatl hides', from('kbd', need('Kbd heads', 3)), from('hueycoatl', need('Hueycoatl hide', 2))),
  multi('mdk#1', ['dks', 'kraken'], 'Sea monsters: 3 Dagannoth rings and a Kraken tentacle or Trident', from('dks', need(['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'], 3)), from('kraken', need(all('kraken')))),
  multi('mdg#1', ['tormented', 'gorilla'], 'Demons: a Smouldering heart and 2 Demonic gorilla uniques', from('tormented', need('Smouldering heart')), from('gorilla', need(all('gorilla'), 2))),
  multi('mas#1', ['araxxor', 'spindel'], 'Spiders: an Araxxor unique and a Spindel unique', from('araxxor', need(all('araxxor'))), from('spindel', need(all('spindel')))),
  multi('mbs#1', ['brutus', 'shellbane'], 'Odd beasts: 4 Cow slippers from Brutus and 4 Belle\'s folly from the Shellbane Gryphon', from('brutus', need('Cow slippers', 4)), from('shellbane', need("Belle's folly (tarnished)", 4))),
  multi('mhb#1', ['hydra', 'araxxor'], 'Venom: an Alchemical Hydra unique and an Araxxor unique', from('hydra', need(["Hydra's eye", "Hydra's fang", "Hydra's heart", 'Hydra tail', 'Hydra leather', "Hydra's claw"])), from('araxxor', need(all('araxxor')))),
  multi('mzh#1', ['zulrah', 'hydra'], 'Serpents: a Zulrah unique (fang, visage or onyx) and an Alchemical Hydra unique', from('zulrah', need(['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'])), from('hydra', need(["Hydra's eye", "Hydra's fang", "Hydra's heart", 'Hydra tail', 'Hydra leather', "Hydra's claw"]))),
  multi('mkb#1', ['kreearra', 'shellbane'], "Birds: an Armadyl armour piece and 3 Belle's folly from the Shellbane Gryphon", from('kreearra', need(ARMA_ARMOUR)), from('shellbane', need("Belle's folly (tarnished)", 3))),
  multi('mzm#1', ['zilyana', 'madangel'], 'Angels: a Saradomin sword and 2 Hallowfell from the Mad angel', from('zilyana', need('Saradomin sword')), from('madangel', need('Hallowfell', 2))),
  multi('msp#1', ['sarachnis', 'spindel'], 'Spiders: a Sarachnis cudgel and a Spindel unique', from('sarachnis', need('Sarachnis cudgel')), from('spindel', need(all('spindel')))),
  // set 2 (owner 2026-10-31: more rooms) — approved bosses in new pairings
  multi('mba#1', ['barrows', 'araxxor'], 'Morytania: 4 Barrows pieces and an Araxxor unique', from('barrows', need(all('barrows'), 4)), from('araxxor', need(all('araxxor')))),
  multi('mkv#1', ['kbd', 'vorkath'], "Dragons: 3 Kbd heads and 2 Vorkath's heads", from('kbd', need('Kbd heads', 3)), from('vorkath', need("Vorkath's head", 2))),
  multi('mla#1', ['lunar', 'amoxliatl'], 'Varlamore: 3 Moons of Peril uniques and 2 Glacial temotli', from('lunar', need(all('lunar'), 3)), from('amoxliatl', need('Glacial temotli', 2))),
  multi('mrc#1', ['revenants', 'calvarion'], "Wilderness undead: an ancient artefact from revenants and a Calvar'ion unique", from('revenants', need(REV_ARTEFACTS)), from('calvarion', need(all('calvarion')))),
  multi('mdl#1', ['dks', 'leviathan'], 'The deep: 3 Dagannoth rings and a Leviathan unique', from('dks', need(['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'], 3)), from('leviathan', need(all('leviathan')))),
  multi('mak#1', ['madangel', 'kreearra'], 'Winged: a Hallowfell from the Mad angel and an Armadyl armour piece', from('madangel', need('Hallowfell')), from('kreearra', need(ARMA_ARMOUR))),
  multi('mcf#1', ['chaosele', 'fanatic'], 'Chaos: a Dragon pickaxe from the Chaos Elemental and 2 Chaos Fanatic shards', from('chaosele', need('Dragon pickaxe')), from('fanatic', need(all('fanatic'), 2))),
  // set 3 (owner 2026-10-31: no minigames — more multi rooms instead)
  multiOr('mzg#1', ['zilyana', 'graardor'], 'Saradomin vs Bandos: a Saradomin sword, and a Bandos hilt or 2 Bandos armour pieces', [from('zilyana', need('Saradomin sword')), from('graardor', need(BANDOS_ARMOUR, 2))], [from('zilyana', need('Saradomin sword')), from('graardor', need('Bandos hilt'))]),
  multi('mkk#1', ['kreearra', 'kril'], 'Armadyl vs Zamorak: an Armadyl armour piece, and 3 of a Steam battlestaff / Zamorakian spear', from('kreearra', need(ARMA_ARMOUR)), from('kril', need(['Steam battlestaff', 'Zamorakian spear'], 3))),
  multi('mzr#1', ['zulrah', 'kraken'], 'Water monsters: a Zulrah unique (fang, visage or onyx) and a Kraken tentacle or Trident', from('zulrah', need(['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'])), from('kraken', need(all('kraken')))),
  multi('mkq#1', ['kbd', 'kq'], 'King and Queen: 3 Kbd heads, and 2 of a Dragon chainbody / Kq head', from('kbd', need('Kbd heads', 3)), from('kq', need(['Dragon chainbody', 'Kq head'], 2))),
  multi('mtq#1', ['titans', 'kq'], 'Royalty: a staff crown from the Royal Titans, and 2 of a Dragon chainbody / Kq head', from('titans', need(['Fire element staff crown', 'Ice element staff crown'])), from('kq', need(['Dragon chainbody', 'Kq head'], 2))),
  multi('mbc#1', ['barrows', 'calvarion'], "Undead: 5 Barrows pieces and a Calvar'ion unique", from('barrows', need(all('barrows'), 5)), from('calvarion', need(all('calvarion')))),
  multi('mrb#1', ['revenants', 'barrows'], 'Ghosts: an ancient artefact from revenants and 4 Barrows pieces', from('revenants', need(REV_ARTEFACTS)), from('barrows', need(all('barrows'), 4))),
  multi('mgc#1', ['gorilla', 'cerberus'], 'Hellish: 2 Demonic gorilla uniques and a Cerberus crystal or stone', from('gorilla', need(all('gorilla'), 2)), from('cerberus', need(all('cerberus')))),
  multi('msx#1', ['sire', 'gg'], 'Demons and gargoyles: an Abyssal Sire unique (whip, dagger or bludgeon piece) and a Grotesque Guardians unique', from('sire', need(all('sire'))), from('gg', need(all('gg')))),
  multi('mao#1', ['artio', 'scorpia'], 'Wilderness: 2 Artio uniques and 2 Scorpia shards', from('artio', need(all('artio'), 2)), from('scorpia', need(all('scorpia'), 2))),
  multi('mhc#1', ['hydra', 'cerberus'], 'Many heads: an Alchemical Hydra unique and a Cerberus crystal or stone', from('hydra', need(["Hydra's eye", "Hydra's fang", "Hydra's heart", 'Hydra tail', 'Hydra leather', "Hydra's claw"])), from('cerberus', need(all('cerberus')))),
  multi('mma#1', ['muspah', 'amoxliatl'], 'Ice: 2 Ancient icons from Phantom Muspah and 2 Glacial temotli', from('muspah', need('Ancient icon', 2)), from('amoxliatl', need('Glacial temotli', 2))),
  multi('mmk#1', ['madangel', 'kril'], 'Heaven and hell: a Hallowfell from the Mad angel, and 3 of a Steam battlestaff / Zamorakian spear', from('madangel', need('Hallowfell')), from('kril', need(['Steam battlestaff', 'Zamorakian spear'], 3))),
  // rebalance (owner 2026-10-31: too many repeats of the same bosses) — lightly used bosses in new pairings
  multi('mst#1', ['sire', 'tormented'], 'Demons: an Abyssal Sire unique (whip, dagger or bludgeon piece) and a Smouldering heart', from('sire', need(all('sire'))), from('tormented', need('Smouldering heart'))),
  multi('msg#1', ['sire', 'gorilla'], 'Demonic: an Abyssal Sire unique (whip, dagger or bludgeon piece) and a Demonic gorilla unique', from('sire', need(all('sire'))), from('gorilla', need(all('gorilla')))),
  multi('mbr#1', ['gorilla', 'brutus'], 'Brutes: 2 Demonic gorilla uniques and 6 Cow slippers from Brutus', from('gorilla', need(all('gorilla'), 2)), from('brutus', need('Cow slippers', 6))),
  multi('mtm#1', ['titans', 'muspah'], 'Frost: a staff crown from the Royal Titans and 2 Ancient icons from Phantom Muspah', from('titans', need(['Fire element staff crown', 'Ice element staff crown'])), from('muspah', need('Ancient icon', 2))),
  multi('mws#1', ['madangel', 'shellbane'], "Wings: a Hallowfell from the Mad angel and 4 Belle's folly from the Shellbane Gryphon", from('madangel', need('Hallowfell')), from('shellbane', need("Belle's folly (tarnished)", 4))),
  multi('mac#1', ['artio', 'calvarion'], "Wilderness: 2 Artio uniques and a Calvar'ion unique", from('artio', need(all('artio'), 2)), from('calvarion', need(all('calvarion')))),
  multi('mfv#1', ['dks', 'vorkath'], "Fremennik: 3 Dagannoth rings and 2 Vorkath's heads", from('dks', need(['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'], 3)), from('vorkath', need("Vorkath's head", 2))),
  // replace the Giant Mole rooms (owner 2026-10-31: the mole out entirely)
  multi('mtd#1', ['tormented', 'thermy'], 'Devils: a Smouldering heart and an Occult necklace', from('tormented', need('Smouldering heart')), from('thermy', need('Occult necklace'))),
  multi('msh#1', ['sarachnis', 'hydra'], 'Zeah: a Sarachnis cudgel and an Alchemical Hydra unique', from('sarachnis', need('Sarachnis cudgel')), from('hydra', need(["Hydra's eye", "Hydra's fang", "Hydra's heart", 'Hydra tail', 'Hydra leather', "Hydra's claw"]))),
  multi('mte#1', ['titans', 'chaosele'], 'Elementals: a staff crown from the Royal Titans and a Dragon pickaxe from the Chaos Elemental', from('titans', need(['Fire element staff crown', 'Ice element staff crown'])), from('chaosele', need('Dragon pickaxe'))),
  // three-boss rooms (owner 2026-11-01): a small goal from each of three bosses that belong together
  multi('mvx#1', ['hueycoatl', 'amoxliatl', 'lunar'], 'Varlamore: a Hueycoatl hide, 2 Glacial temotli and 2 Moons of Peril uniques', from('hueycoatl', need('Hueycoatl hide')), from('amoxliatl', need('Glacial temotli', 2)), from('lunar', need(all('lunar'), 2))),
  multi('mxd#1', ['tormented', 'gorilla', 'kril'], "Demons: a Smouldering heart, a Demonic gorilla unique, and 2 of a Steam battlestaff / Zamorakian spear from K'ril", from('tormented', need('Smouldering heart')), from('gorilla', need(all('gorilla'))), from('kril', need(['Steam battlestaff', 'Zamorakian spear'], 2))),
  multi('mxr#1', ['dks', 'kbd', 'kq'], 'The royal court: 2 Dagannoth rings, 2 Kbd heads, and 2 of a Dragon chainbody / Kq head', from('dks', need(['Berserker ring', 'Warrior ring', 'Seers ring', 'Archers ring'], 2)), from('kbd', need('Kbd heads', 2)), from('kq', need(['Dragon chainbody', 'Kq head'], 2))),
  multi('mxf#1', ['titans', 'amoxliatl', 'muspah'], 'Frost: 3 Giantsoul amulets from the Royal Titans, 2 Glacial temotli and 2 Ancient icons / Venator shards from Phantom Muspah', from('titans', need('Giantsoul amulet', 3)), from('amoxliatl', need('Glacial temotli', 2)), from('muspah', need(['Ancient icon', 'Venator shard'], 2))),
  // more three-boss rooms (owner 2026-11-01: "5 seem so little"; Strange creatures dropped) — by region or by item type
  multi('mym#1', ['barrows', 'gg', 'araxxor'], 'Morytania: 2 Barrows pieces, a Grotesque Guardians unique and an Araxxor unique', from('barrows', need(all('barrows'), 2)), from('gg', need(all('gg'))), from('araxxor', need(all('araxxor')))),
  multi('myg#1', ['graardor', 'zilyana', 'kril'], "The God Wars: a Bandos armour piece, a Saradomin sword, and 2 of a Steam battlestaff / Zamorakian spear from K'ril", from('graardor', need(BANDOS_ARMOUR)), from('zilyana', need('Saradomin sword')), from('kril', need(['Steam battlestaff', 'Zamorakian spear'], 2))),
  multi('myp#1', ['cg', 'grail', 'elves'], 'Prifddinas: a crystal seed from the Corrupted Gauntlet, a Crystal grail and an Enhanced crystal teleport seed', from('cg', need(['Crystal weapon seed', 'Crystal armour seed'])), from('grail', need('Crystal grail')), from('elves', need('Enhanced crystal teleport seed'))),
  multi('myh#1', ['kbd', 'kq', 'vorkath'], "Trophy heads: 2 Kbd heads, a Kq head and a Vorkath's head", from('kbd', need('Kbd heads', 2)), from('kq', need('Kq head')), from('vorkath', need("Vorkath's head"))),
  multi('myj#1', ['rex', 'thermy', 'titans'], 'Jewellery: 2 rings from Dagannoth Rex, an Occult necklace and 2 Giantsoul amulets from the Royal Titans', from('rex', need(['Berserker ring', 'Warrior ring'], 2)), from('thermy', need('Occult necklace')), from('titans', need('Giantsoul amulet', 2))),
  multi('myr#1', ['kreearra', 'barrows', 'lunar'], 'Armoury: an Armadyl armour piece, 2 Barrows pieces and a Moons of Peril armour piece', from('kreearra', need(ARMA_ARMOUR)), from('barrows', need(all('barrows'), 2)), from('lunar', need(all('lunar').filter((n) => / (helm|chestplate|tassets)$/.test(n))))),
];

/** Bosses looked at but left out of this draft, and why. */
const NOT_USED = [
  ['Raid OR nearby boss: CoX or 2 Sarachnis cudgels, ToB or a Blood shard, ToA or 5 Kq heads / Dragon chainbodies', 'owner 2026-11-01: swapped for raid-or-raid rooms (ToA or CoX, CoX or ToB, ToA or ToB)'],
  ['Strange creatures (Brutus + Shellbane Gryphon + Mad angel)', 'owner 2026-11-01: does not like it'],
  ['DT2 pairings beyond Vardorvis + Duke and Leviathan + Whisperer; Thermy + GG, Araxxor + GG', 'owner 2026-11-01: too many DT2 / generic Slayer-boss rooms'],
  ['More Wilderness multi rooms (Chaos Elemental with the Crazy archaeologist / Scorpia / revenants / KBD; Fanatic + Scorpia, Spindel + Crazy archaeologist, Calvar\'ion + Fanatic)', 'owner 2026-11-01: too much Wilderness, especially the Chaos Elemental'],
  ['Giant Mole', 'owner 2026-10-31: out entirely (its single task and its 3 multi rooms)'],
  ["Minigames with reward shops (Volcanic Mine, Giants' Foundry, Mixology, Tithe, Mahogany, BA …) and Hunters' Rumours", 'owner 2026-10-31: no minigame tasks'],
  ['Guardians of the Rift, Tempoross, Wintertodt, Zalcano, Fortis Colosseum', 'owner 2026-10-31: no minigame tasks — removed with every multi-boss room that used them'],
  ['Gargoyles, kurasks, cave horrors, dark beasts, skeletal wyverns (and Graardor + Brutus)', 'owner 2026-10-31: boring tasks — removed, the Slayer monsters family task too'],
  ['Raids: a purple or 3 elite clue scrolls from the chest', 'tried 2026-10-31 — owner does not like the clue-scroll route'],
  ["Armoured zombies, TzHaar-Ket, Ancient wyverns", 'tried 2026-10-30 (Mystix kill rates) — owner: dropped, does not like them'],
  ['Lizardman shamans (Dragon warhammer)', '1/3000 — too easy to go dry (owner 2026-10-30)'],
  ['Corporeal Beast', 'sigils ≈ 1/585 per kill; only the Holy elixir (3/512) is common enough, and kill rates vary hugely by team.'],
  ["The Nightmare / Phosani's Nightmare", "any unique ≈ 1/111 per Phosani kill at ~10 kills/h ≈ 17 player-hours; the Nightmare needs a team."],
  ['Chaos Elemental (alone)', 'its pet (1/300) would end any task within ~4 hours — used in the Chaos multi room (mcf#1) instead.'],
  ['Scurrius, Deranged archaeologist, Hespori', 'too quick or gated (Hespori by seeds).'],
  ['Zalcano', 'a Crystal tool seed ≈ 6.4 h — just under a room; a second one ≈ 13 h.'],
  ['Obor, Bryophyta', 'one unique each ≈ 15 player-hours (keys first).'],
  ['Skotizo', 'its pet (1/65) would end tasks within ~2 hours.'],
  ['Shellbane Gryphon, Brutus', 'only very common drops (frags, Cow slippers) or a jar/pet.'],
  ['Abyssal demons, dark beasts, spiritual mages', 'no reliable kill rate on the wiki yet (to look up).'],
  ['Drakes, wyrms, basilisk knights', 'their uniques are 1/2560–1/10000.'],
];

// task-pool-02: `node scripts/task-pool-sim.mjs export` → the pool as JSON on stdout (no simulation), for the game export
if (process.argv[2] === 'export') {
  console.log(JSON.stringify({ tasks: TASKS, families: FAMILIES, bosses: BOSSES }));
  process.exit(0);
}

let seed = 12345;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function met(req, got, gotFrom) {
  if (req.bosses) return Object.values(gotFrom).filter((g) => req.items.some((n) => g[n])).length >= req.count;
  const g = req.from ? (gotFrom[req.from] ?? {}) : got;
  if (req.distinct) return req.items.filter((n) => g[n]).length >= req.count;
  return req.items.reduce((s, n) => s + (g[n] ?? 0), 0) >= req.count;
}
const hoursPerKill = (b) => ((b.team ? TEAM : (b.party ?? 1) * (b.realRate ? 1 : REAL)) * (b.slayer ? SLAYER : 1)) / b.kph; // party: duo bosses (one loot per kill) // mmg rates count as EHB-like (×REAL)
const dropsOf = (k) => new Set(itemsOf(k));
/** Can boss k still help: does it drop an item of an unmet requirement (from k, or from anyone)? */
const helps = (k, task, got, gotFrom) => task.options.some((o) => o.some((r) => !met(r, got, gotFrom) && (!r.from || r.from === k) && r.items.some((n) => dropsOf(k).has(n)) && !(r.bosses && r.items.some((n) => gotFrom[k]?.[n]))));
/** Can boss k alone finish the task (some option where every requirement is droppable by k)? */
const canFinish = (k, task) => task.options.some((o) => o.every((r) => !(r.bosses && r.count > 1) && (!r.from || r.from === k) && r.items.filter((n) => dropsOf(k).has(n)).length >= (r.distinct ? r.count : 1)));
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
    if (b.petRate && !task.multi && rnd() < b.petRate) return t;
    if (task.options.some((o) => o.every((r) => met(r, got, gotFrom)))) return t;
  }
  return Infinity;
}
/** Each task gets its own fixed random stream, so adding / removing other tasks never shifts its hours (owner review: only real changes show). */
const seedOf = (str) => ([...str].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261) % 2147483646) + 1;
const runs = (t, bosses) => {
  seed = seedOf(`${t.id}|${bosses.join(',')}`);
  return Array.from({ length: RUNS }, () => hoursFor(t, bosses)).sort((a, b) => a - b);
};
const mean = (xs) => xs.reduce((a, c) => a + c, 0) / xs.length;
const STATUS_FILE = 'art/task-pool-status.json';
/** My note per task for the owner's review (what changed in the last retune), shown in the sheet beside theirs. */
const CHANGES = fs.existsSync('art/task-pool-changes.json') ? JSON.parse(fs.readFileSync('art/task-pool-changes.json', 'utf8')) : {};
const ONLY = process.argv[2]; // tuning: only this boss's / family's tasks, art/TASK-POOL.md untouched
const rows = TASKS.filter((t) => !ONLY || t.boss === ONLY || (ONLY === 'clue' && t.boss.startsWith('clue')) || (ONLY === 'raids' && ['toa', 'tob', 'cox'].includes(t.boss)) || (ONLY === 'multi' && t.multi)).map((t) => {
  const hs = runs(t, members(t.boss)), real = mean(hs), p90 = hs[Math.floor(RUNS * 0.9)];
  if (!FAMILIES[t.boss]) return { t, real, p10: hs[Math.floor(RUNS * 0.1)], p90, steady: p90 <= STEADY * real, solo: null };
  // a family task: could the team finish faster on ONE member? Then that is what teams will do, so it sets the hours.
  const soloRuns = members(t.boss).filter((k) => canFinish(k, t)).map((k) => ({ k, hs: runs(t, [k]) })).map((x) => ({ ...x, m: mean(x.hs) }));
  const best = soloRuns.reduce((a, c) => (c.m < a.m ? c : a), { m: Infinity });
  const pick = best.m < real ? best.hs : hs, r = mean(pick), q90 = pick[Math.floor(RUNS * 0.9)];
  return { t, real: r, p10: pick[Math.floor(RUNS * 0.1)], p90: q90, steady: q90 <= STEADY * r, solo: best.m, route: best.m < real ? BOSSES[best.k].name : null };
});

const fmt = (x) => x.toFixed(1);
const req = (r) => r.label ?? (r.bosses ? `a unique from ${r.count} different bosses` : `${r.count}${r.distinct ? ' different' : ''} of ${r.items.length > 4 ? `${r.items.length} uniques` : r.items.join(' / ')}${r.from ? ` (from ${BOSSES[r.from].name})` : ''}`);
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
  const [lo, hi] = targetOf(r.t), ok = r.real >= lo && r.real <= hi;
  md += `| ${i + 1} | ${r.t.title} | ${r.t.options.map((o) => o.map(req).join(' **and** ')).join(' **or** ')} | **${fmt(r.real)}** | ${fmt(r.real / TEAM)} | ${fmt(r.p10)}–${fmt(r.p90)} | ${r.steady ? 'steady' : 'luck'} | ${ok ? '✓' : r.real < lo ? 'short' : 'long'} | ${r.solo === null ? '' : r.solo === Infinity ? 'needs several' : r.route ? `${fmt(r.solo)} — teams just do ${r.route}` : fmt(r.solo)} |\n`;
});
const nSteady = rows.filter((r) => r.steady).length;
md += `\n**${rows.length} tasks** over ${new Set(rows.flatMap((r) => members(r.t.boss))).size} bosses (${rows.filter((r) => FAMILIES[r.t.boss]).length} family tasks) — ${nSteady} steady, ${rows.length - nSteady} luck.\n`;
md += `\n**Families** (any member counts; the room shows one member, drawn at event start; the team spreads its time evenly in the simulation, "One boss only" = the fastest finish on a single member):\n\n${Object.values(FAMILIES).map((f) => `- **${f.name}**: ${f.members.map((k) => BOSSES[k].name).join(', ')}`).join('\n')}\n`;
md += `\n## Not used (yet)\n\n${NOT_USED.map(([b, why]) => `- **${b}** — ${why}`).join('\n')}\n`;
md += `\n## Bosses used (rates per kill, OSRS Wiki; kph = WOM EHB, main; team kph = my estimate)\n\n| Boss | kph | Uniques | Pet |\n|---|---|---|---|\n`;
const uniq = (b) => b.summary ?? (Object.entries(b.drops).length > 8 && new Set(Object.values(b.drops)).size === 1
  ? `${Object.keys(b.drops).length} pieces, each 1/${Math.round(1 / Object.values(b.drops)[0])}`
  : Object.entries(b.drops).map(([n, p]) => `${n} 1/${Math.round(1 / p)}`).join(', '));
for (const b of Object.values(BOSSES).filter((x) => TASKS.some((t) => members(t.boss).some((k) => BOSSES[k] === x)))) md += `| ${b.name}${b.wild ? ' (Wilderness)' : ''}${b.team ? ' (team)' : ''} | ${b.kph}${b.unit ? ` ${b.unit}` : ''}/h | ${uniq(b)}${b.set ? `, ${b.set.pieces.join(' / ')} (any piece 1/${Math.round(1 / b.set.any)}${b.set.noDupe ? ', no duplicates until the set is done' : ''})` : ''}${b.note ? ` — ${b.note}` : ''} | ${b.pet ? `${b.pet} 1/${Math.round(1 / b.petRate)}` : '—'} |\n`;
// the same list as a spreadsheet (owner 2026-10-29: "can you give me the list as a file")
const cell = (v) => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(1)) : `"${String(v).replace(/"/g, '""')}"`);
const csv = [['#', 'Boss', 'Task', 'Requirement', 'Team hours', `Hours per player (team of ${TEAM})`, 'Lucky 10 % (team h)', 'Unlucky 10 % (team h)', 'Kind', 'Wilderness', 'Pet also completes it'].map(cell).join(',')]
  .concat(rows.map((r, i) => [i + 1, FAMILIES[r.t.boss]?.name ?? BOSSES[r.t.boss].name, r.t.title, r.t.options.map((o) => o.map(req).join(' and ')).join(' OR '), r.real, r.real / TEAM, r.p10, r.p90, r.steady ? 'steady' : 'luck', members(r.t.boss).every((k) => BOSSES[k].wild) ? 'yes' : '', members(r.t.boss).map((k) => BOSSES[k].pet).filter(Boolean).join(' / ')].map(cell).join(',')));
if (!ONLY) {
  fs.writeFileSync('art/TASK-POOL.md', md);
  fs.writeFileSync('art/TASK-POOL.csv', `\uFEFF${csv.join('\r\n')}\r\n`);
  await writeXlsx('client/public/art/TASK-POOL.xlsx');
  for (const f of ['TASK-POOL.md', 'TASK-POOL.csv']) fs.copyFileSync(`art/${f}`, `client/public/art/${f}`); // dev download copies (gitignored)
}

/**
 * The review spreadsheet (owner 2026-10-29): every task with a Status dropdown (Approved / Not approved / Discussing →
 * green / red / orange) and Notes. The owner's choices live in art/task-pool-status.json (read back with
 * scripts/task-pool-import.mjs) and are written into every new export, keyed by the task's stable ID.
 */
async function writeXlsx(file) {
  const status = fs.existsSync(STATUS_FILE) ? JSON.parse(fs.readFileSync(STATUS_FILE, 'utf8')) : {};
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Tasks', { views: [{ state: 'frozen', xSplit: 0, ySplit: 1 }] });
  ws.columns = [
    { header: 'ID', key: 'id', width: 13 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Notes', key: 'notes', width: 40 },
    { header: "Claude's note", key: 'mine', width: 44 },
    { header: 'Room', key: 'room', width: 13 },
    { header: 'Boss', key: 'boss', width: 24 },
    { header: 'Task', key: 'task', width: 60 },
    { header: 'Requirement', key: 'req', width: 60 },
    { header: 'Team hours', key: 'hours', width: 11 },
    { header: `Hours per player (team of ${TEAM})`, key: 'pp', width: 14 },
    { header: 'Lucky 10 % (team h)', key: 'p10', width: 12 },
    { header: 'Unlucky 10 % (team h)', key: 'p90', width: 12 },
    { header: 'Kind', key: 'kind', width: 9 },
    { header: 'Wilderness', key: 'wild', width: 11 },
    { header: 'Pet also completes it', key: 'pet', width: 34 },
  ];
  rows.forEach((r) => ws.addRow({
    id: r.t.id, status: status[r.t.id]?.status ?? '', notes: status[r.t.id]?.notes ?? '', mine: CHANGES[r.t.id] ?? '', room: r.t.bossRoom ? 'Boss room' : r.t.crypt ? 'Crypt' : r.t.multi ? 'Multi-boss room' : 'Monster Room',
    boss: FAMILIES[r.t.boss]?.name ?? BOSSES[r.t.boss].name, task: r.t.title, req: r.t.options.map((o) => o.map(req).join(' and ')).join(' OR '),
    hours: +r.real.toFixed(1), pp: +(r.real / TEAM).toFixed(1), p10: +r.p10.toFixed(1), p90: +r.p90.toFixed(1), kind: r.steady ? 'steady' : 'luck',
    wild: members(r.t.boss).every((k) => BOSSES[k].wild), // TRUE/FALSE: Google Sheets turns the column into checkboxes (Insert → Checkbox) pet: members(r.t.boss).map((k) => BOSSES[k].pet).filter(Boolean).join(' / '),
  }));
  const last = rows.length + 1;
  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFD9D9D9' } };
  const lastCol = String.fromCharCode(64 + ws.columns.length), wildCol = ws.getColumn('wild').letter;
  ws.autoFilter = { from: 'A1', to: `${lastCol}${last}` };
  for (let i = 2; i <= last; i++) {
    ws.getCell(`B${i}`).dataValidation = { type: 'list', allowBlank: true, formulae: ['"Approved,Not approved,Discussing"'] };
    for (const c of ['notes', 'mine', 'task', 'req'].map((k) => ws.getColumn(k).letter)) ws.getCell(`${c}${i}`).alignment = { wrapText: true, vertical: 'top' };
    ws.getCell(`${wildCol}${i}`).alignment = { horizontal: 'center', vertical: 'top' };
  }
  const tint = (argb) => ({ type: 'pattern', pattern: 'solid', bgColor: { argb }, fgColor: { argb } });
  ws.addConditionalFormatting({
    ref: `A2:${lastCol}${last}`,
    rules: [
      { type: 'expression', formulae: ['$B2="Approved"'], style: { fill: tint('FFC6EFCE') }, priority: 1 },
      { type: 'expression', formulae: ['$B2="Not approved"'], style: { fill: tint('FFFFC7CE') }, priority: 2 },
      { type: 'expression', formulae: ['$B2="Discussing"'], style: { fill: tint('FFFFE0B2') }, priority: 3 },
    ],
  });
  const help = wb.addWorksheet('Read me');
  help.getColumn(1).width = 120;
  [
    'RuneCrawl — Monster Room task pool (generated by scripts/task-pool-sim.mjs; do not add or remove rows, only Status + Notes are read back).',
    'Status: pick Approved (green), Not approved (red) or Discussing (orange). Notes: anything you want me to change.',
    `Team hours = player-hours for the team to finish the task (WOM EHB kill rates × ${REAL} for event players); per player = ÷ ${TEAM} when all work the room.`,
    `Target ${TARGET[0]}–${TARGET[1]} h per Monster Room, Wilderness ${WILD_TARGET[0]}–${WILD_TARGET[1]} h, Crypt ${CRYPT_TARGET[0]}–${CRYPT_TARGET[1]} h. Lucky / unlucky 10 %: the fastest / slowest tenth of teams.`,
    'steady = even progress (many common drops); luck = a rare drop decides it. The boss pet always completes the task.',
    'To let me see your changes: share it as a Google Sheet (anyone with the link can view) and send me the link, or attach the saved .xlsx in chat.',
  ].forEach((t) => help.addRow([t]));
  await wb.xlsx.writeFile(file);
}
for (const r of rows) console.log(fmt(r.real).padStart(5), `${fmt(r.p10)}–${fmt(r.p90)}`.padStart(11), (r.steady ? 'steady' : 'luck').padEnd(7), r.t.title, r.solo === null ? '' : `[one boss only: ${r.solo === Infinity ? 'needs several' : fmt(r.solo)}${r.route ? ` → ${r.route}` : ''}]`);
