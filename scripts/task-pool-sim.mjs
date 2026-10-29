// task-pool-01 (owner 2026-10-29): sizes the Monster Room boss-unique tasks. Every task is simulated kill by kill from the
// OSRS Wiki drop rates; its expected time = kills ÷ Wise Old Man's EHB kills-per-hour (main accounts, a maxed efficient
// player), × REAL for event players. Target (owner): 10–12 player-hours per room. Writes art/TASK-POOL.md.
// Rates: OSRS Wiki boss pages (fetched 2026-10-29); kph: wise-old-man server/src/api/modules/efficiency/configs/ehb/main.ehb.ts.
// node scripts/task-pool-sim.mjs
import fs from 'node:fs';

const REAL = 1.5; // assumption, to agree with the owner: event players take ~1.5× the EHB time (EHB = maxed + efficient)
const TARGET = [10, 12]; // player-hours per room (owner 2026-10-29)
const WILD_TARGET = [8.5, 10]; // Wilderness bosses (owner 2026-10-29: "make wilderness a bit more forgiving")
const TEAM = 4; // team bosses: a kill costs this many players' time (owner 2026-10-29: 4-player teams)
const RUNS = 4000;
const STEADY = 1.6; // a task is 'steady' when even the unlucky 10 % of teams need at most 1.6× the average; else 'luck'

/** Per boss: kills per hour (EHB) and each unique's chance per kill (per chest for Barrows). */
const BOSSES = {
  zulrah: { name: 'Zulrah', kph: 46, drops: { 'Tanzanite fang': 1 / 512, 'Magic fang': 1 / 512, 'Serpentine visage': 1 / 512, 'Uncut onyx': 1 / 512, 'Tanzanite mutagen': 1 / 13107, 'Magma mutagen': 1 / 13107, 'Jar of Swamp': 1 / 3000 }, pet: 'Pet Snakeling', petRate: 1 / 4000 },
  vorkath: { name: 'Vorkath', kph: 34, drops: { "Vorkath's head": 1 / 50, 'Dragonbone necklace': 1 / 1000, 'Jar of Decay': 1 / 3000, 'Draconic visage': 1 / 5000, 'Skeletal visage': 1 / 5000 }, pet: 'Vorki', petRate: 1 / 3000 },
  graardor: { name: 'General Graardor', kph: 58, drops: { 'Bandos chestplate': 1 / 381, 'Bandos tassets': 1 / 381, 'Bandos boots': 1 / 381, 'Bandos hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: 'Pet General Graardor', petRate: 1 / 5000 },
  kq: { name: 'Kalphite Queen', kph: 55, drops: { 'Dragon chainbody': 1 / 128, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 400, 'Kq head': 1 / 128, 'Jar of Sand': 1 / 2000 }, pet: 'Kalphite Princess', petRate: 1 / 3000 },
  muspah: { name: 'Phantom Muspah', kph: 30, drops: { 'Venator shard': 1 / 100, 'Ancient icon': 2 / 100 }, pet: 'Muphin', petRate: 1 / 2500 },
  vardorvis: { name: 'Vardorvis', kph: 39, drops: { 'Ultor vestige': 1 / 1088, 'Chromium ingot': 3 / 1088, "Executioner's axe head": 1 / 1088, 'Virtus mask': 1 / 3264, 'Virtus robe top': 1 / 3264, 'Virtus robe bottom': 1 / 3264, 'Blood quartz': 1 / 204 }, pet: 'Butch', petRate: 1 / 3000 },
  duke: { name: 'Duke Sucellus', kph: 39, drops: { 'Magus vestige': 1 / 720, 'Chromium ingot': 3 / 720, 'Eye of the Duke': 1 / 720, 'Virtus mask': 1 / 2160, 'Virtus robe top': 1 / 2160, 'Virtus robe bottom': 1 / 2160, 'Ice quartz': 1 / 206.6 }, pet: 'Baron', petRate: 1 / 2500 },
  rex: { name: 'Dagannoth Rex', kph: 105, drops: { 'Berserker ring': 1 / 128, 'Warrior ring': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Rex', petRate: 1 / 5000 },
  barrows: { name: 'Barrows', kph: 22, unit: 'chests', drops: Object.fromEntries(["Ahrim's hood", "Ahrim's robetop", "Ahrim's robeskirt", "Ahrim's staff", "Dharok's helm", "Dharok's platebody", "Dharok's platelegs", "Dharok's greataxe", "Guthan's helm", "Guthan's platebody", "Guthan's chainskirt", "Guthan's warspear", "Karil's coif", "Karil's leathertop", "Karil's leatherskirt", "Karil's crossbow", "Torag's helm", "Torag's platebody", "Torag's platelegs", "Torag's hammers", "Verac's helm", "Verac's brassard", "Verac's plateskirt", "Verac's flail"].map((n) => [n, 1 / 350.14])) },
  araxxor: { name: 'Araxxor', kph: 40, drops: { 'Araxyte fang': 1 / 600, 'Araxyte head': 1 / 250, 'Jar of Venom': 1 / 1500 }, set: { pieces: ['Noxious point', 'Noxious blade', 'Noxious pommel'], any: 1 / 200, noDupe: true }, pet: 'Nid', petRate: 1 / 3000 },
  // batch 2 (OSRS Wiki, fetched 2026-10-29). wild: Wilderness (owner: "a bit more forgiving" → WILD_TARGET).
  // team: the whole 4-player team kills together — `kph` is then the TEAM's realistic kills per hour (my estimate, no ×REAL) and a
  // kill costs all four players' time; drops are the chance that anyone in the team gets it.
  zilyana: { name: 'Commander Zilyana', kph: 60, drops: { 'Saradomin sword': 1 / 127, "Saradomin's light": 1 / 254, 'Armadyl crossbow': 1 / 508, 'Saradomin hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: 'Pet Zilyana', petRate: 1 / 5000 },
  kreearra: { name: "Kree'arra", kph: 40, drops: { 'Armadyl helmet': 1 / 381, 'Armadyl chestplate': 1 / 381, 'Armadyl chainskirt': 1 / 381, 'Armadyl hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: "Pet Kree'arra", petRate: 1 / 5000 },
  kril: { name: "K'ril Tsutsaroth", kph: 65, drops: { 'Steam battlestaff': 1 / 127, 'Zamorakian spear': 1 / 127, 'Staff of the Dead': 1 / 508, 'Zamorak hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: "Pet K'ril Tsutsaroth", petRate: 1 / 5000 },
  nex: { name: 'Nex', kph: 14, team: true, drops: { 'Zaryte vambraces': 1 / 172, 'Nihil horn': 1 / 258, 'Torva full helm (damaged)': 1 / 258, 'Torva platebody (damaged)': 1 / 258, 'Torva platelegs (damaged)': 1 / 258, 'Ancient hilt': 1 / 516 }, pet: 'Nexling', petRate: 1 / 500, note: 'team of 4, 14 kills/h (estimate)' },
  cerberus: { name: 'Cerberus', kph: 65, drops: { 'Primordial crystal': 1 / 520, 'Pegasian crystal': 1 / 520, 'Eternal crystal': 1 / 520, 'Smouldering stone': 1 / 520 }, pet: 'Hellpuppy', petRate: 1 / 3000, note: 'slayer task' },
  hydra: { name: 'Alchemical Hydra', kph: 30, drops: { "Hydra's eye": 1 / 181.1, "Hydra's fang": 1 / 181.1, "Hydra's heart": 1 / 181.1, 'Hydra tail': 1 / 513, 'Hydra leather': 1 / 514, "Hydra's claw": 1 / 1001, 'Dragon thrownaxe': 1 / 2000, 'Dragon knife': 1 / 2001 }, pet: 'Ikkle Hydra', petRate: 1 / 3000, note: 'slayer task' },
  kraken: { name: 'Kraken', kph: 100, drops: { 'Kraken tentacle': 1 / 400, 'Trident of the Seas (full)': 1 / 512 }, pet: 'Pet Kraken', petRate: 1 / 3000, note: 'slayer task' },
  thermy: { name: 'Thermonuclear smoke devil', kph: 150, drops: { 'Occult necklace': 1 / 350, 'Smoke battlestaff': 1 / 512, 'Dragon chainbody': 1 / 2000 }, pet: 'Pet smoke devil', petRate: 1 / 3000, note: 'slayer task' },
  sire: { name: 'Abyssal Sire', kph: 50, drops: { 'Abyssal dagger': 1 / 492.3, 'Abyssal whip': 1 / 1066.7 }, set: { pieces: ['Bludgeon claw', 'Bludgeon spine', 'Bludgeon axon'], any: 1 / 206.5, noDupe: true }, pet: 'Abyssal orphan', petRate: 1 / 2560, note: 'slayer task' },
  gg: { name: 'Grotesque Guardians', kph: 37, drops: { 'Granite maul': 1 / 250, 'Granite gloves': 1 / 500, 'Granite ring': 1 / 500, 'Granite hammer': 1 / 750, 'Black tourmaline core': 1 / 1000 }, pet: 'Noon', petRate: 1 / 3000, note: 'slayer task' },
  sarachnis: { name: 'Sarachnis', kph: 110, drops: { 'Sarachnis cudgel': 1 / 384 }, pet: 'Sraracha', petRate: 1 / 3000 },
  kbd: { name: 'King Black Dragon', kph: 130, drops: { 'Kbd heads': 1 / 128, 'Dragon pickaxe': 1 / 1000, 'Draconic visage': 1 / 5000 }, pet: 'Prince Black Dragon', petRate: 1 / 3000 },
  prime: { name: 'Dagannoth Prime', kph: 105, drops: { 'Seers ring': 1 / 128, 'Mud battlestaff': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Prime', petRate: 1 / 5000 },
  supreme: { name: 'Dagannoth Supreme', kph: 105, drops: { 'Archers ring': 1 / 128, 'Seercull': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Supreme', petRate: 1 / 5000 },
  leviathan: { name: 'The Leviathan', kph: 31, drops: { 'Venator vestige': 1 / 768, 'Chromium ingot': 3 / 768, "Leviathan's lure": 1 / 768, 'Virtus mask': 1 / 2304, 'Virtus robe top': 1 / 2304, 'Virtus robe bottom': 1 / 2304 }, pet: "Lil'viathan", petRate: 1 / 2500 },
  whisperer: { name: 'The Whisperer', kph: 22, drops: { 'Bellator vestige': 1 / 512, 'Chromium ingot': 3 / 512, "Siren's staff": 1 / 512, 'Virtus mask': 1 / 1536, 'Virtus robe top': 1 / 1536, 'Virtus robe bottom': 1 / 1536, 'Shadow quartz': 1 / 209.3 }, pet: 'Wisp', petRate: 1 / 2000 },
  cg: { name: 'Corrupted Gauntlet', kph: 7.2, unit: 'runs', drops: { 'Crystal weapon seed': 1 / 50, 'Crystal armour seed': 1 / 50, 'Enhanced crystal weapon seed': 1 / 400 }, pet: 'Youngllef', petRate: 1 / 800 },
  callisto: { name: 'Callisto', kph: 142, wild: true, drops: { 'Claws of Callisto': 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker hilt': 1 / 360, 'Tyrannical ring': 1 / 512 }, pet: 'Callisto cub', petRate: 1 / 1500 },
  vetion: { name: "Vet'ion", kph: 50, wild: true, drops: { "Skull of Vet'ion": 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker blade': 1 / 360, 'Ring of the gods': 1 / 512 }, pet: "Vet'ion Jr.", petRate: 1 / 1500 },
  venenatis: { name: 'Venenatis', kph: 80, wild: true, drops: { 'Fangs of Venenatis': 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker gem': 1 / 360, 'Treasonous ring': 1 / 512 }, pet: 'Venenatis spiderling', petRate: 1 / 1500 },
  artio: { name: 'Artio', kph: 60, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, 'Claws of Callisto': 1 / 618, 'Tyrannical ring': 1 / 716, 'Voidwaker hilt': 1 / 912 }, pet: 'Callisto cub', petRate: 1 / 2800 },
  calvarion: { name: "Calvar'ion", kph: 55, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, "Skull of Vet'ion": 1 / 618, 'Ring of the gods': 1 / 716, 'Voidwaker blade': 1 / 912 }, pet: "Vet'ion Jr.", petRate: 1 / 2800 },
  spindel: { name: 'Spindel', kph: 55, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, 'Fangs of Venenatis': 1 / 618, 'Treasonous ring': 1 / 716, 'Voidwaker gem': 1 / 912 }, pet: 'Venenatis spiderling', petRate: 1 / 2800 },
  chaosele: { name: 'Chaos Elemental', kph: 120, wild: true, drops: { 'Dragon pickaxe': 1 / 256, 'Dragon 2h sword': 1 / 64.25 }, pet: 'Pet chaos elemental', petRate: 1 / 300 },
  scorpia: { name: 'Scorpia', kph: 130, wild: true, drops: { 'Odium shard 3': 1 / 256, 'Malediction shard 3': 1 / 256 }, pet: "Scorpia's offspring", petRate: 1 / 2015.75 },
  tempoross: { name: 'Tempoross', kph: 60, unit: 'permits', drops: { 'Fish barrel': 1 / 400, 'Tackle box': 1 / 400, 'Big harpoonfish': 1 / 1600, 'Tome of Water (empty)': 1 / 1600, 'Dragon harpoon': 1 / 8000 }, pet: 'Tiny tempor', petRate: 1 / 8000 },
  wintertodt: { name: 'Wintertodt', kph: 35, unit: 'rewards', drops: { 'Warm gloves': 1 / 150.2, 'Bruma torch': 1 / 151.2, 'Tome of Fire (empty)': 1 / 1000.3, 'Dragon axe': 1 / 10000.2 }, set: { pieces: ['Pyromancer hood', 'Pyromancer garb', 'Pyromancer robe', 'Pyromancer boots'], any: 1 / 152.2, noDupe: true }, pet: 'Phoenix', petRate: 1 / 5000 },
  titans: { name: 'Royal Titans', kph: 55, drops: { 'Giantsoul amulet': 1 / 16, 'Fire element staff crown': 1 / 150, 'Ice element staff crown': 1 / 150 }, pet: 'Bran', petRate: 1 / 3000, note: 'one titan looted per kill: each crown 1/75 from its titan' },
  doom: { name: 'Doom of Mokhaiotl', kph: 20, unit: 'deep delves', drops: { 'Avernic treads': 1 / 540, 'Eye of Ayak (uncharged)': 1 / 540, 'Mokhaiotl cloth': 1 / 540 }, pet: 'Dom', petRate: 1 / 250 },
  yama: { name: 'Yama', kph: 18, drops: { 'Soulflame horn': 2 / 600, 'Oathplate helm': 1 / 600, 'Oathplate chest': 1 / 600, 'Oathplate legs': 1 / 600 }, pet: 'Yami', petRate: 1 / 2500 },
  colosseum: { name: 'Fortis Colosseum', kph: 2.7, unit: 'full runs', drops: { 'Echo crystal': 1 / 12.4, 'Tonalztics of Ralos (uncharged)': 1 / 83.6 }, set: { pieces: ['Sunfire fanatic helm', 'Sunfire fanatic cuirass', 'Sunfire fanatic chausses'], any: 3 / 24.5, noDupe: true }, pet: 'Smol Heredit', petRate: 1 / 200 },
  lunar: { name: 'Moons of Peril', kph: 18, unit: 'chests', drops: Object.fromEntries(['Eclipse atlatl', 'Eclipse Moon helm', 'Eclipse Moon chestplate', 'Eclipse Moon tassets', 'Dual macuahuitl', 'Blood Moon helm', 'Blood Moon chestplate', 'Blood Moon tassets', 'Blue Moon spear', 'Blue Moon helm', 'Blue Moon chestplate', 'Blue Moon tassets'].map((n) => [n, 1 / 224])), pet: null, note: 'per chest with all 3 moons killed' },
  hueycoatl: { name: 'The Hueycoatl', kph: 20, drops: { 'Hueycoatl hide': 11 / 315, 'Tome of Earth (empty)': 1 / 90, 'Dragon hunter wand': 1 / 105 }, pet: 'Huberte', petRate: 1 / 400 },
  amoxliatl: { name: 'Amoxliatl', kph: 85, drops: { 'Pendant of Ates (inert)': 1 / 25, 'Glacial temotli': 1 / 100 }, pet: 'Moxi', petRate: 1 / 3000 },
};
const all = (b) => [...Object.keys(BOSSES[b].drops), ...(BOSSES[b].set?.pieces ?? [])];
const without = (b, ...x) => all(b).filter((n) => !x.includes(n));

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
  { boss: 'kq', title: 'Kalphite Queen: a Dragon pickaxe or 7 Dragon 2h swords', options: [[{ items: ['Dragon pickaxe'], count: 1 }], [{ items: ['Dragon 2h sword'], count: 7 }]] },
  { boss: 'muspah', title: 'Phantom Muspah: 2 Venator shards and 2 Ancient icons', options: [[{ items: ['Venator shard'], count: 2 }, { items: ['Ancient icon'], count: 2 }]] },
  { boss: 'muspah', title: 'Phantom Muspah: 7 uniques', options: [[{ items: all('muspah'), count: 7 }]] },
  { boss: 'vardorvis', title: 'Vardorvis: 1 big unique or 3 Chromium ingots', options: [[{ items: ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }], [{ items: ['Chromium ingot'], count: 3 }]] },
  { boss: 'vardorvis', title: 'Vardorvis: 4 Blood quartz, or a big unique', options: [[{ items: ['Blood quartz'], count: 4 }], [{ items: ['Ultor vestige', "Executioner's axe head", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }]] },
  { boss: 'duke', title: 'Duke Sucellus: a big unique and an Ice quartz, or 2 Chromium ingots and 2 Ice quartz', options: [[{ items: ['Magus vestige', 'Eye of the Duke', 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }, { items: ['Ice quartz'], count: 1 }], [{ items: ['Chromium ingot'], count: 2 }, { items: ['Ice quartz'], count: 2 }]] },
  { boss: 'duke', title: 'Duke Sucellus: a Magus vestige or the Eye of the Duke, or 3 Chromium ingots', options: [[{ items: ['Magus vestige', 'Eye of the Duke'], count: 1 }], [{ items: ['Chromium ingot'], count: 3 }]] },
  { boss: 'rex', title: 'Dagannoth Rex: 4 of each ring + axe', options: [[{ items: ['Berserker ring'], count: 4 }, { items: ['Warrior ring'], count: 4 }, { items: ['Dragon axe'], count: 4 }]] },
  { boss: 'rex', title: 'Dagannoth Rex: 18 uniques', options: [[{ items: all('rex'), count: 18 }]] },
  { boss: 'barrows', title: 'Barrows: 11 uniques', options: [[{ items: all('barrows'), count: 11 }]] },
  { boss: 'barrows', title: 'Barrows: 3 Barrows weapons', options: [[{ items: ["Ahrim's staff", "Dharok's greataxe", "Guthan's warspear", "Karil's crossbow", "Torag's hammers", "Verac's flail"], count: 3 }]] },
  { boss: 'araxxor', title: 'Araxxor: 2 Noxious pieces, or an Araxyte fang and an Araxyte head', options: [[{ items: BOSSES.araxxor.set.pieces, count: 2 }], [{ items: ['Araxyte fang'], count: 1 }, { items: ['Araxyte head'], count: 1 }]] },
  { boss: 'araxxor', title: 'Araxxor: 2 Noxious pieces and an Araxyte head, or an Araxyte fang', options: [[{ items: BOSSES.araxxor.set.pieces, count: 2 }, { items: ['Araxyte head'], count: 1 }], [{ items: ['Araxyte fang'], count: 1 }]] },
  // batch 2
  { boss: 'zilyana', title: 'Commander Zilyana: 9 uniques', options: [[{ items: all('zilyana'), count: 9 }]] },
  { boss: 'zilyana', title: 'Commander Zilyana: an Armadyl crossbow and a Saradomin hilt, or 5 Saradomin swords', options: [[{ items: ['Armadyl crossbow'], count: 1 }, { items: ['Saradomin hilt'], count: 1 }], [{ items: ['Saradomin sword'], count: 5 }]] },
  { boss: 'kreearra', title: "Kree'arra: 4 uniques", options: [[{ items: all('kreearra'), count: 4 }]] },
  { boss: 'kreearra', title: "Kree'arra: 2 different armour pieces and a godsword shard, or an Armadyl hilt", options: [[{ items: ['Armadyl helmet', 'Armadyl chestplate', 'Armadyl chainskirt'], count: 2, distinct: true }, { items: ['Godsword shard 1', 'Godsword shard 2', 'Godsword shard 3'], count: 1 }], [{ items: ['Armadyl hilt'], count: 1 }]] },
  { boss: 'kril', title: "K'ril Tsutsaroth: 11 uniques", options: [[{ items: all('kril'), count: 11 }]] },
  { boss: 'kril', title: "K'ril Tsutsaroth: a Staff of the Dead and a Zamorak hilt, or 6 Zamorakian spears", options: [[{ items: ['Staff of the Dead'], count: 1 }, { items: ['Zamorak hilt'], count: 1 }], [{ items: ['Zamorakian spear'], count: 6 }]] },
  { boss: 'nex', title: 'Nex: 1 unique', options: [[{ items: all('nex'), count: 1 }]] },
  { boss: 'cerberus', title: 'Cerberus: 4 uniques', options: [[{ items: all('cerberus'), count: 4 }]] },
  { boss: 'cerberus', title: 'Cerberus: a Smouldering stone and a crystal', options: [[{ items: ['Smouldering stone'], count: 1 }, { items: ['Primordial crystal', 'Pegasian crystal', 'Eternal crystal'], count: 1 }]] },
  { boss: 'hydra', title: 'Alchemical Hydra: 5 uniques', options: [[{ items: all('hydra'), count: 5 }]] },
  { boss: 'hydra', title: "Alchemical Hydra: a Hydra leather or a Hydra tail", options: [[{ items: ['Hydra leather', 'Hydra tail'], count: 1 }]] },
  { boss: 'kraken', title: 'Kraken: 4 uniques', options: [[{ items: all('kraken'), count: 4 }]] },
  { boss: 'kraken', title: 'Kraken: a Trident of the Seas and 2 Kraken tentacles', options: [[{ items: ['Trident of the Seas (full)'], count: 1 }, { items: ['Kraken tentacle'], count: 2 }]] },
  { boss: 'thermy', title: 'Thermonuclear smoke devil: 7 uniques', options: [[{ items: all('thermy'), count: 7 }]] },
  { boss: 'thermy', title: 'Thermonuclear smoke devil: a Dragon chainbody, or 4 Smoke battlestaffs', options: [[{ items: ['Dragon chainbody'], count: 1 }], [{ items: ['Smoke battlestaff'], count: 4 }]] },
  { boss: 'sire', title: 'Abyssal Sire: 2 Bludgeon pieces, or an Abyssal whip and an Abyssal dagger', options: [[{ items: BOSSES.sire.set.pieces, count: 2 }], [{ items: ['Abyssal whip'], count: 1 }, { items: ['Abyssal dagger'], count: 1 }]] },
  { boss: 'sire', title: 'Abyssal Sire: 3 uniques', options: [[{ items: all('sire'), count: 3 }]] },
  { boss: 'gg', title: 'Grotesque Guardians: 3 uniques', options: [[{ items: all('gg'), count: 3 }]] },
  { boss: 'gg', title: 'Grotesque Guardians: a Black tourmaline core or a Granite hammer, or 2 Granite rings', options: [[{ items: ['Black tourmaline core', 'Granite hammer'], count: 1 }], [{ items: ['Granite ring'], count: 2 }]] },
  { boss: 'kbd', title: 'King Black Dragon: 8 Kbd heads', options: [[{ items: ['Kbd heads'], count: 8 }]] },
  { boss: 'kbd', title: 'King Black Dragon: a Dragon pickaxe and 6 Kbd heads, or a Draconic visage', options: [[{ items: ['Dragon pickaxe'], count: 1 }, { items: ['Kbd heads'], count: 6 }], [{ items: ['Draconic visage'], count: 1 }]] },
  { boss: 'prime', title: 'Dagannoth Prime: 18 uniques', options: [[{ items: all('prime'), count: 18 }]] },
  { boss: 'supreme', title: 'Dagannoth Supreme: 18 uniques', options: [[{ items: all('supreme'), count: 18 }]] },
  { boss: 'leviathan', title: 'The Leviathan: a big unique, or 3 Chromium ingots', options: [[{ items: ['Venator vestige', "Leviathan's lure", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }], [{ items: ['Chromium ingot'], count: 3 }]] },
  { boss: 'whisperer', title: 'The Whisperer: a big unique, or 3 Chromium ingots', options: [[{ items: ['Bellator vestige', "Siren's staff", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }], [{ items: ['Chromium ingot'], count: 3 }]] },
  { boss: 'whisperer', title: 'The Whisperer: 4 Shadow quartz, or a big unique', options: [[{ items: ['Shadow quartz'], count: 4 }], [{ items: ['Bellator vestige', "Siren's staff", 'Virtus mask', 'Virtus robe top', 'Virtus robe bottom'], count: 1 }]] },
  { boss: 'cg', title: 'Corrupted Gauntlet: 2 crystal seeds', options: [[{ items: ['Crystal weapon seed', 'Crystal armour seed'], count: 2 }]] },
  { boss: 'callisto', title: 'Callisto: 21 uniques', options: [[{ items: all('callisto'), count: 21 }]] },
  { boss: 'vetion', title: "Vet'ion: 6 uniques", options: [[{ items: all('vetion'), count: 6 }]] },
  { boss: 'vetion', title: "Vet'ion: a Voidwaker blade or a Ring of the gods, and a Skull of Vet'ion", options: [[{ items: ['Voidwaker blade', 'Ring of the gods'], count: 1 }, { items: ["Skull of Vet'ion"], count: 1 }]] },
  { boss: 'venenatis', title: 'Venenatis: 11 uniques', options: [[{ items: all('venenatis'), count: 11 }]] },
  { boss: 'venenatis', title: 'Venenatis: a Voidwaker gem, a Treasonous ring and Fangs of Venenatis', options: [[{ items: ['Voidwaker gem'], count: 1 }, { items: ['Treasonous ring'], count: 1 }, { items: ['Fangs of Venenatis'], count: 1 }]] },
  { boss: 'artio', title: 'Artio: 4 uniques', options: [[{ items: all('artio'), count: 4 }]] },
  { boss: 'artio', title: 'Artio: Claws of Callisto, or a Tyrannical ring and a Dragon pickaxe', options: [[{ items: ['Claws of Callisto'], count: 1 }], [{ items: ['Tyrannical ring'], count: 1 }, { items: ['Dragon pickaxe'], count: 1 }]] },
  { boss: 'calvarion', title: "Calvar'ion: 4 uniques", options: [[{ items: all('calvarion'), count: 4 }]] },
  { boss: 'calvarion', title: "Calvar'ion: a Skull of Vet'ion, or a Ring of the gods and a Dragon pickaxe", options: [[{ items: ["Skull of Vet'ion"], count: 1 }], [{ items: ['Ring of the gods'], count: 1 }, { items: ['Dragon pickaxe'], count: 1 }]] },
  { boss: 'spindel', title: 'Spindel: 4 uniques', options: [[{ items: all('spindel'), count: 4 }]] },
  { boss: 'spindel', title: 'Spindel: Fangs of Venenatis, or a Treasonous ring and a Dragon pickaxe', options: [[{ items: ['Fangs of Venenatis'], count: 1 }], [{ items: ['Treasonous ring'], count: 1 }, { items: ['Dragon pickaxe'], count: 1 }]] },
  { boss: 'scorpia', title: 'Scorpia: 8 shards', options: [[{ items: all('scorpia'), count: 8 }]] },
  { boss: 'scorpia', title: 'Scorpia: 5 Odium shards, or 5 Malediction shards', options: [[{ items: ['Odium shard 3'], count: 5 }], [{ items: ['Malediction shard 3'], count: 5 }]] },
  { boss: 'tempoross', title: 'Tempoross: 3 uniques', options: [[{ items: all('tempoross'), count: 3 }]] },
  { boss: 'tempoross', title: 'Tempoross: a Big harpoonfish or a Tome of Water, or a Fish barrel and a Tackle box', options: [[{ items: ['Big harpoonfish', 'Tome of Water (empty)'], count: 1 }], [{ items: ['Fish barrel'], count: 1 }, { items: ['Tackle box'], count: 1 }]] },
  { boss: 'wintertodt', title: 'Wintertodt: 5 uniques', options: [[{ items: all('wintertodt'), count: 5 }]] },
  { boss: 'wintertodt', title: 'Wintertodt: 2 Pyromancer pieces, or a Tome of Fire', options: [[{ items: BOSSES.wintertodt.set.pieces, count: 2 }], [{ items: ['Tome of Fire (empty)'], count: 1 }]] },
  { boss: 'titans', title: 'Royal Titans: 25 Giantsoul amulets', options: [[{ items: ['Giantsoul amulet'], count: 25 }]] },
  { boss: 'titans', title: 'Royal Titans: 6 staff crowns', options: [[{ items: ['Fire element staff crown', 'Ice element staff crown'], count: 6 }]] },
  { boss: 'doom', title: 'Doom of Mokhaiotl: 2 uniques', options: [[{ items: all('doom'), count: 2 }]] },
  { boss: 'yama', title: 'Yama: 1 unique', options: [[{ items: all('yama'), count: 1 }]] },
  { boss: 'colosseum', title: 'Fortis Colosseum: 2 Sunfire pieces and an Echo crystal', options: [[{ items: BOSSES.colosseum.set.pieces, count: 2 }, { items: ['Echo crystal'], count: 1 }]] },
  { boss: 'colosseum', title: 'Fortis Colosseum: Tonalztics of Ralos, or the full Sunfire fanatic set', options: [[{ items: ['Tonalztics of Ralos (uncharged)'], count: 1 }], [{ items: BOSSES.colosseum.set.pieces, count: 3, distinct: true }]] },
  { boss: 'lunar', title: 'Moons of Peril: 7 uniques', options: [[{ items: all('lunar'), count: 7 }]] },
  { boss: 'lunar', title: 'Moons of Peril: 2 Moon weapons', options: [[{ items: ['Eclipse atlatl', 'Dual macuahuitl', 'Blue Moon spear'], count: 2 }]] },
  { boss: 'hueycoatl', title: 'The Hueycoatl: 6 Hueycoatl hides', options: [[{ items: ['Hueycoatl hide'], count: 6 }]] },
  { boss: 'hueycoatl', title: 'The Hueycoatl: a Dragon hunter wand and 2 Tomes of Earth', options: [[{ items: ['Dragon hunter wand'], count: 1 }, { items: ['Tome of Earth (empty)'], count: 2 }]] },
  { boss: 'amoxliatl', title: 'Amoxliatl: 7 Glacial temotli', options: [[{ items: ['Glacial temotli'], count: 7 }]] },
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
> Every task also clears at once on the boss's pet (included in the simulation). "different" = duplicates don't count (new: needs a small engine addition).

| # | Task | Requirement | Kills / chests (avg) | Hours | p10–p90 | Kind | In target |
|---|---|---|---|---|---|---|---|
`;
rows.forEach((r, i) => {
  const [lo, hi] = BOSSES[r.t.boss].wild ? WILD_TARGET : TARGET, ok = r.real >= lo && r.real <= hi;
  md += `| ${i + 1} | ${r.t.title} | ${r.t.options.map((o) => o.map(req).join(' **and** ')).join(' **or** ')} | ${Math.round(r.mean)} | **${fmt(r.real)}** | ${fmt(r.p10)}–${fmt(r.p90)} | ${r.steady ? 'steady' : 'luck'} | ${ok ? '✓' : r.real < lo ? 'short' : 'long'} |\n`;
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
