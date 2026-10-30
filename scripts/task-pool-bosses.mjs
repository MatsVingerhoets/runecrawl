// task-pool-01: the bosses the task pool draws on — drop rates (OSRS Wiki) and kill rates. Used by task-pool-sim.mjs
// and checked against the wiki by task-pool-wiki-check.mjs.
/**
 * Per boss: kills per hour (EHB) and each unique's chance per kill (per chest for Barrows). `vestige` (DT2): a vestige
 * needs 3 PERSONAL progress rolls (gold rings), each `progress` per kill — a team's kills don't pool (owner 2026-10-29).
 */
/**
 * God Wars bodyguards also drop godsword shards (1/1524 each) and armour (1/16256): owner 2026-10-30 — NOT counted in the
 * rates, they're a bonus (luck) for the team; Dink still counts them toward the task.
 */
/** `slayer`: only on a Slayer task (OSRS Wiki) — owner 2026-10-30: getting the task "prolongues the kills by alot". */
export const BOSSES = {
  zulrah: { name: 'Zulrah', kph: 46, drops: { 'Tanzanite fang': 1 / 512, 'Magic fang': 1 / 512, 'Serpentine visage': 1 / 512, 'Uncut onyx': 1 / 512, 'Tanzanite mutagen': 1 / 6553.5, 'Magma mutagen': 1 / 6553.5, 'Jar of Swamp': 1 / 3000 }, pet: 'Pet Snakeling', petRate: 1 / 4000 },
  vorkath: { name: 'Vorkath', kph: 34, drops: { "Vorkath's head": 1 / 50, 'Dragonbone necklace': 1 / 1000, 'Jar of Decay': 1 / 3000, 'Draconic visage': 1 / 5000, 'Skeletal visage': 1 / 5000 }, pet: 'Vorki', petRate: 1 / 3000 },
  graardor: { name: 'General Graardor', kph: 58, drops: { 'Bandos chestplate': 1 / 381, 'Bandos tassets': 1 / 381, 'Bandos boots': 1 / 381, 'Bandos hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: 'Pet General Graardor', petRate: 1 / 5000 },
  kq: { name: 'Kalphite Queen', kph: 55, drops: { 'Dragon chainbody': 1 / 128, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 400, 'Kq head': 1 / 128, 'Jar of Sand': 1 / 2000 }, pet: 'Kalphite Princess', petRate: 1 / 3000 },
  muspah: { name: 'Phantom Muspah', kph: 30, drops: { 'Venator shard': 1 / 100, 'Ancient icon': 2 / 100 }, pet: 'Muphin', petRate: 1 / 2500 },
  vardorvis: { name: 'Vardorvis', kph: 39, vestige: { item: 'Ultor vestige', progress: 3 / 1088 }, drops: { 'Chromium ingot': 3 / 1088, "Executioner's axe head": 1 / 1088, 'Virtus mask': 1 / 3264, 'Virtus robe top': 1 / 3264, 'Virtus robe bottom': 1 / 3264, 'Blood quartz': 1 / 204 }, pet: 'Butch', petRate: 1 / 3000 },
  duke: { name: 'Duke Sucellus', kph: 39, vestige: { item: 'Magus vestige', progress: 3 / 720 }, drops: { 'Chromium ingot': 3 / 720, 'Eye of the Duke': 1 / 720, 'Virtus mask': 1 / 2160, 'Virtus robe top': 1 / 2160, 'Virtus robe bottom': 1 / 2160, 'Ice quartz': 1 / 206.6 }, pet: 'Baron', petRate: 1 / 2500 },
  rex: { name: 'Dagannoth Rex', kph: 105, drops: { 'Berserker ring': 1 / 128, 'Warrior ring': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Rex', petRate: 1 / 5000 },
  barrows: { name: 'Barrows', kph: 22, unit: 'chests', drops: Object.fromEntries(["Ahrim's hood", "Ahrim's robetop", "Ahrim's robeskirt", "Ahrim's staff", "Dharok's helm", "Dharok's platebody", "Dharok's platelegs", "Dharok's greataxe", "Guthan's helm", "Guthan's platebody", "Guthan's chainskirt", "Guthan's warspear", "Karil's coif", "Karil's leathertop", "Karil's leatherskirt", "Karil's crossbow", "Torag's helm", "Torag's platebody", "Torag's platelegs", "Torag's hammers", "Verac's helm", "Verac's brassard", "Verac's plateskirt", "Verac's flail"].map((n) => [n, 1 / 350.14])) },
  araxxor: { name: 'Araxxor', kph: 40, slayer: true, drops: { 'Araxyte fang': 1 / 600, 'Araxyte head': 1 / 250, 'Jar of Venom': 1 / 1500 }, set: { pieces: ['Noxious point', 'Noxious blade', 'Noxious pommel'], any: 1 / 200, noDupe: true }, pet: 'Nid', petRate: 1 / 3000 },
  // batch 2 (OSRS Wiki, fetched 2026-10-29). wild: Wilderness (owner: "a bit more forgiving" → WILD_TARGET).
  // team: the whole 4-player team kills together — `kph` is then the TEAM's realistic kills per hour (my estimate, no ×REAL) and a
  // kill costs all four players' time; drops are the chance that anyone in the team gets it.
  zilyana: { name: 'Commander Zilyana', kph: 60, drops: { 'Saradomin sword': 1 / 127, "Saradomin's light": 1 / 254, 'Armadyl crossbow': 1 / 508, 'Saradomin hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: 'Pet Zilyana', petRate: 1 / 5000 },
  kreearra: { name: "Kree'arra", kph: 40, drops: { 'Armadyl helmet': 1 / 381, 'Armadyl chestplate': 1 / 381, 'Armadyl chainskirt': 1 / 381, 'Armadyl hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: "Pet Kree'arra", petRate: 1 / 5000 },
  kril: { name: "K'ril Tsutsaroth", kph: 65, drops: { 'Steam battlestaff': 1 / 127, 'Zamorakian spear': 1 / 127, 'Staff of the Dead': 1 / 508, 'Zamorak hilt': 1 / 508, 'Godsword shard 1': 1 / 762, 'Godsword shard 2': 1 / 762, 'Godsword shard 3': 1 / 762 }, pet: "Pet K'ril Tsutsaroth", petRate: 1 / 5000 },
  nex: { name: 'Nex', kph: 14, team: true, drops: { 'Zaryte vambraces': 1 / 172, 'Nihil horn': 1 / 258, 'Torva full helm (damaged)': 1 / 258, 'Torva platebody (damaged)': 1 / 258, 'Torva platelegs (damaged)': 1 / 258, 'Ancient hilt': 1 / 516 }, pet: 'Nexling', petRate: 1 / 500, note: 'team of 4, 14 kills/h (estimate)' },
  cerberus: { name: 'Cerberus', kph: 65, slayer: true, drops: { 'Primordial crystal': 1 / 520, 'Pegasian crystal': 1 / 520, 'Eternal crystal': 1 / 520, 'Smouldering stone': 1 / 520 }, pet: 'Hellpuppy', petRate: 1 / 3000, note: 'slayer task' },
  hydra: { name: 'Alchemical Hydra', kph: 30, slayer: true, drops: { "Hydra's eye": 1 / 181.1, "Hydra's fang": 1 / 181.1, "Hydra's heart": 1 / 181.1, 'Hydra tail': 1 / 513, 'Hydra leather': 1 / 514, "Hydra's claw": 1 / 1001, 'Dragon thrownaxe': 1 / 2000, 'Dragon knife': 1 / 2001 }, pet: 'Ikkle Hydra', petRate: 1 / 3000, note: 'slayer task' },
  kraken: { name: 'Kraken', kph: 100, slayer: true, drops: { 'Kraken tentacle': 1 / 400, 'Trident of the Seas (full)': 1 / 512 }, pet: 'Pet Kraken', petRate: 1 / 3000, note: 'slayer task' },
  thermy: { name: 'Thermonuclear smoke devil', kph: 150, slayer: true, drops: { 'Occult necklace': 1 / 350, 'Smoke battlestaff': 1 / 512, 'Dragon chainbody': 1 / 2000 }, pet: 'Pet smoke devil', petRate: 1 / 3000, note: 'slayer task' },
  sire: { name: 'Abyssal Sire', kph: 50, slayer: true, drops: { 'Abyssal dagger': 1 / 492.3, 'Abyssal whip': 1 / 1066.7 }, set: { pieces: ['Bludgeon claw', 'Bludgeon spine', 'Bludgeon axon'], any: 1 / 206.5, noDupe: true }, pet: 'Abyssal orphan', petRate: 1 / 2560, note: 'slayer task' },
  gg: { name: 'Grotesque Guardians', kph: 37, slayer: true, drops: { 'Granite maul': 1 / 125, 'Granite gloves': 1 / 250, 'Granite ring': 1 / 250, 'Granite hammer': 1 / 375, 'Black tourmaline core': 1 / 500 } /* 2 rolls per kill */, pet: 'Noon', petRate: 1 / 3000, note: 'slayer task' },
  sarachnis: { name: 'Sarachnis', kph: 110, drops: { 'Sarachnis cudgel': 1 / 384, 'Jar of Eyes': 1 / 2000 }, pet: 'Sraracha', petRate: 1 / 3000 },
  kbd: { name: 'King Black Dragon', kph: 130, drops: { 'Kbd heads': 1 / 128, 'Dragon pickaxe': 1 / 1000, 'Draconic visage': 1 / 5000 }, pet: 'Prince Black Dragon', petRate: 1 / 3000 },
  prime: { name: 'Dagannoth Prime', kph: 105, drops: { 'Seers ring': 1 / 128, 'Mud battlestaff': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Prime', petRate: 1 / 5000 },
  // all three kings in one trip (owner 2026-10-29: "they're all in the same room"): kph = trips round all three per hour,
  // OSRS Wiki MMG "Killing Dagannoth Kings (Solo tribrid)" kph 25 — already a normal player's rate, so no ×REAL (`realRate`).
  dks: { name: 'Dagannoth Kings', kph: 25, realRate: true, unit: 'trips (all three kings)', drops: { 'Berserker ring': 1 / 128, 'Warrior ring': 1 / 128, 'Seers ring': 1 / 128, 'Archers ring': 1 / 128, 'Mud battlestaff': 1 / 128, 'Seercull': 1 / 128, 'Dragon axe': 3 / 128 }, pet: 'a Dagannoth Kings pet', petRate: 3 / 5000 },
  supreme: { name: 'Dagannoth Supreme', kph: 105, drops: { 'Archers ring': 1 / 128, 'Seercull': 1 / 128, 'Dragon axe': 1 / 128 }, pet: 'Pet Dagannoth Supreme', petRate: 1 / 5000 },
  leviathan: { name: 'The Leviathan', kph: 31, vestige: { item: 'Venator vestige', progress: 3 / 768 }, drops: { 'Chromium ingot': 3 / 768, "Leviathan's lure": 1 / 768, 'Virtus mask': 1 / 2304, 'Virtus robe top': 1 / 2304, 'Virtus robe bottom': 1 / 2304, 'Smoke quartz': 1 / 206 }, pet: "Lil'viathan", petRate: 1 / 2500 },
  whisperer: { name: 'The Whisperer', kph: 22, vestige: { item: 'Bellator vestige', progress: 3 / 512 }, drops: { 'Chromium ingot': 3 / 512, "Siren's staff": 1 / 512, 'Virtus mask': 1 / 1536, 'Virtus robe top': 1 / 1536, 'Virtus robe bottom': 1 / 1536, 'Shadow quartz': 1 / 209.3 }, pet: 'Wisp', petRate: 1 / 2000 },
  cg: { name: 'Corrupted Gauntlet', kph: 7.2, unit: 'runs', drops: { 'Crystal weapon seed': 1 / 50, 'Crystal armour seed': 1 / 50, 'Enhanced crystal weapon seed': 1 / 400 }, pet: 'Youngllef', petRate: 1 / 800 },
  // Callisto / Vet'ion / Venenatis (owner 2026-10-30): done as a TEAM, deep Wilderness; group kills split ONE loot by damage
  // (OSRS Wiki). team kph = 2× the wiki's solo money-making rate (25 / 37 / 26 kills/h) — owner 2026-10-30: "sounds about right".
  // Artio / Calvar'ion / Spindel stay solo.
  callisto: { name: 'Callisto', kph: 50, team: true, wild: true, drops: { 'Claws of Callisto': 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker hilt': 1 / 360, 'Tyrannical ring': 1 / 512 }, pet: 'Callisto cub', petRate: 1 / 1500 },
  vetion: { name: "Vet'ion", kph: 74, team: true, wild: true, drops: { "Skull of Vet'ion": 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker blade': 1 / 360, 'Ring of the gods': 1 / 512 }, pet: "Vet'ion Jr.", petRate: 1 / 1500 },
  venenatis: { name: 'Venenatis', kph: 52, team: true, wild: true, drops: { 'Fangs of Venenatis': 1 / 196, 'Dragon 2h sword': 1 / 256, 'Dragon pickaxe': 1 / 256, 'Voidwaker gem': 1 / 360, 'Treasonous ring': 1 / 512 }, pet: 'Venenatis spiderling', petRate: 1 / 1500 },
  artio: { name: 'Artio', kph: 60, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, 'Claws of Callisto': 1 / 618, 'Tyrannical ring': 1 / 716, 'Voidwaker hilt': 1 / 912 }, pet: 'Callisto cub', petRate: 1 / 2800 },
  calvarion: { name: "Calvar'ion", kph: 55, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, "Skull of Vet'ion": 1 / 618, 'Ring of the gods': 1 / 716, 'Voidwaker blade': 1 / 912 }, pet: "Vet'ion Jr.", petRate: 1 / 2800 },
  spindel: { name: 'Spindel', kph: 55, wild: true, drops: { 'Dragon 2h sword': 1 / 358, 'Dragon pickaxe': 1 / 358, 'Fangs of Venenatis': 1 / 618, 'Treasonous ring': 1 / 716, 'Voidwaker gem': 1 / 912 }, pet: 'Venenatis spiderling', petRate: 1 / 2800 },
  chaosele: { name: 'Chaos Elemental', kph: 120, wild: true, drops: { 'Dragon pickaxe': 1 / 256, 'Dragon 2h sword': 1 / 64.25 }, pet: 'Pet chaos elemental', petRate: 1 / 300 },
  scorpia: { name: 'Scorpia', kph: 130, wild: true, drops: { 'Odium shard 3': 1 / 256, 'Malediction shard 3': 1 / 256 }, pet: "Scorpia's offspring", petRate: 1 / 2015.75 },
  tempoross: { name: 'Tempoross', kph: 60, unit: 'permits', drops: { 'Fish barrel': 1 / 400, 'Tackle box': 1 / 400, 'Big harpoonfish': 1 / 1600, 'Tome of Water (empty)': 1 / 1600, 'Dragon harpoon': 1 / 8000 }, pet: 'Tiny tempor', petRate: 1 / 8000 },
  wintertodt: { name: 'Wintertodt', kph: 35, unit: 'rewards', drops: { 'Warm gloves': 1 / 150.2, 'Bruma torch': 1 / 151.2, 'Tome of Fire (empty)': 1 / 1000.3, 'Dragon axe': 1 / 10000.2 }, set: { pieces: ['Pyromancer hood', 'Pyromancer garb', 'Pyromancer robe', 'Pyromancer boots'], any: 1 / 150, noDupe: true }, pet: 'Phoenix', petRate: 1 / 5000 },
  // party 2 (owner 2026-10-30): a duo kills it and the ONE loot per kill goes to one of them (weighted by damage), so a
  // kill costs two players' time while the drop rate per kill stays the same.
  titans: { name: 'Royal Titans', kph: 55, party: 2, drops: { 'Giantsoul amulet': 1 / 16, 'Fire element staff crown': 1 / 150, 'Ice element staff crown': 1 / 150 }, pet: 'Bran', petRate: 1 / 3000, note: 'one titan looted per kill: each crown 1/75 from its titan' },
  doom: { name: 'Doom of Mokhaiotl', kph: 20, unit: 'deep delves', drops: { 'Avernic treads': 1 / 540, 'Eye of Ayak (uncharged)': 1 / 540, 'Mokhaiotl cloth': 1 / 540 }, pet: 'Dom', petRate: 1 / 250 },
  yama: { name: 'Yama', kph: 18, party: 2, drops: { 'Soulflame horn': 2 / 600, 'Oathplate helm': 1 / 600, 'Oathplate chest': 1 / 600, 'Oathplate legs': 1 / 600 }, pet: 'Yami', petRate: 1 / 2500 },
  colosseum: { name: 'Fortis Colosseum', kph: 2.7, unit: 'full runs', drops: { 'Echo crystal': 1 / 12.4, 'Tonalztics of Ralos (uncharged)': 1 / 83.6 }, set: { pieces: ['Sunfire fanatic helm', 'Sunfire fanatic cuirass', 'Sunfire fanatic chausses'], any: 3 / 24.5, noDupe: true }, pet: 'Smol Heredit', petRate: 1 / 200 },
  lunar: { name: 'Moons of Peril', kph: 18, unit: 'chests', drops: Object.fromEntries(['Eclipse atlatl', 'Eclipse Moon helm', 'Eclipse Moon chestplate', 'Eclipse Moon tassets', 'Dual macuahuitl', 'Blood Moon helm', 'Blood Moon chestplate', 'Blood Moon tassets', 'Blue Moon spear', 'Blue Moon helm', 'Blue Moon chestplate', 'Blue Moon tassets'].map((n) => [n, 1 / 224])), pet: null, note: 'per chest with all 3 moons killed' },
  hueycoatl: { name: 'The Hueycoatl', kph: 20, drops: { 'Hueycoatl hide': 11 / 315, 'Tome of Earth (empty)': 1 / 90, 'Dragon hunter wand': 1 / 105 }, pet: 'Huberte', petRate: 1 / 400 },
  // batch 3 (OSRS Wiki drops, fetched 2026-10-29; kph = WOM EHB, or `mmg`: the wiki money making guide's kills per hour — also
  // an efficient player's rate, so ×REAL like EHB). Owner 2026-10-29: smaller rooms → more tasks, so more sources.
  phosani: { name: "Phosani's Nightmare", kph: 9.6, drops: { 'Nightmare staff': 1 / 507.2, "Inquisitor's great helm": 1 / 700, "Inquisitor's hauberk": 1 / 700, "Inquisitor's plateskirt": 1 / 700, "Inquisitor's mace": 1 / 1129, 'Eldritch orb': 1 / 1600, 'Harmonised orb': 1 / 1600, 'Volatile orb': 1 / 1600, 'Jar of Dreams': 1 / 4000 }, pet: 'Little Nightmare', petRate: 1 / 1400 },
  corp: { name: 'Corporeal Beast', kph: 10, mmg: true, drops: { 'Holy elixir': 3 / 512, 'Jar of Spirits': 1 / 1000 }, pet: 'Pet dark core', petRate: 1 / 5000, note: 'solo, wiki money making guide 10 kills/h; sigils (1/585) left out' },
  zalcano: { name: 'Zalcano', kph: 48, mmg: true, drops: { 'Crystal tool seed': 1 / 205.1, 'Zalcano shard': 1 / 750, 'Uncut onyx': 1 / 8000 }, pet: 'Smolcano', petRate: 1 / 2250 },
  brutus: { name: 'Brutus', kph: 250, drops: { 'Cow slippers': 1 / 150, Beef: 1 / 1000 } },
  // batch 4 (owner 2026-10-30 suggestions; OSRS Wiki drops, kph from the wiki's money making guides unless noted)
  shellbane: { name: 'Shellbane Gryphon', kph: 95, drops: { "Belle's folly (tarnished)": 1 / 75, 'Elkhorn frag': 1 / 64, 'Pillar frag': 1 / 64, 'Jar of Feathers': 1 / 2000 }, pet: 'Gull', petRate: 1 / 3000 },
  grail: { name: 'Elven rabbit (Prifddinas)', kph: 1, realRate: true, drops: { 'Crystal grail': 1 }, note: 'always drops; the rabbit respawns every 6 h per world — ~1 h of world-hopping is MY estimate' },
  elves: { name: 'Elves (pickpocketing)', kph: 560, mmg: true, unit: 'pickpockets', drops: { 'Enhanced crystal teleport seed': 1 / 1024 }, note: '85 Thieving, Song of the Elves' },
  vyres: { name: 'Vyres (pickpocketing)', kph: 720, mmg: true, unit: 'pickpockets', drops: { 'Blood shard': 1 / 5000 }, note: '82 Thieving' },
  sentinel: { name: 'Vyrewatch Sentinels', kph: 110, mmg: true, drops: { 'Blood shard': 1 / 1500 } },
  venator: { name: 'Venators', kph: 85, mmg: true, drops: { 'Blood shard': 1 / 860 + 1 / 750 }, note: '1/860, plus a superior 1/150 of the time that drops it 1/5' },
  lizard: { name: 'Lizardman shamans', kph: 180, mmg: true, drops: { 'Dragon warhammer': 1 / 3000 }, note: 'canyon guide 180/h; the guide text says 100–130 is more usual' },
  basknight: { name: 'Basilisk Knights', kph: 85, mmg: true, slayer: true, drops: { 'Basilisk jaw': 1 / 1000 }, note: 'on a basilisk task (1/5000 off task)' },
  // Revenants (Template:Revenants/Drops): revenant orks, unskulled, off task — A = floor(2200 / floor(√105)) = 220; guide 150 kills/h.
  // Sized WITHOUT a skull / Amulet of avarice (owner 2026-10-30: ironmen can't use the amulet); a skull ≈ doubles the rare drops = bonus.
  revenants: { name: 'Revenants', kph: 150, mmg: true, wild: true, drops: { 'Ancient emblem': 1 / 1466.7, 'Ancient totem': 1 / 2200, 'Ancient statuette': 1 / 4400, 'Ancient crystal': 1 / 2933.3, 'Ancient medallion': 1 / 8800, 'Ancient effigy': 1 / 8800, 'Ancient relic': 1 / 8800, 'Amulet of avarice': 1 / 14667, "Craw's bow (u)": 1 / 29334, "Viggora's chainmace (u)": 1 / 29334, "Thammaron's sceptre (u)": 1 / 29334 } },
  // the same on a Krystilia (Wilderness Slayer) task: weapons + Amulet of avarice 5× likelier (factor 0.2); per kill a unique
  // 1/(A·26.667·0.2) = 1/1173, split avarice 2/5, each weapon 1/5. Unskulled — a skull (≈ ×1.8) is the player's risk / bonus.
  revtask: { name: 'Revenants (Krystilia task)', kph: 150, mmg: true, wild: true, slayer: true, drops: { 'Amulet of avarice': 2 / 5 / 1173.3, "Craw's bow (u)": 1 / 5 / 1173.3, "Viggora's chainmace (u)": 1 / 5 / 1173.3, "Thammaron's sceptre (u)": 1 / 5 / 1173.3 } },
  gotr: { name: 'Guardians of the Rift', kph: 30, mmg: true, unit: 'reward searches', drops: { 'Catalytic talisman': 1 / 200, 'Abyssal needle': 1 / 300, 'Abyssal lantern': 1 / 700, 'Abyssal red dye': 1 / 1200, 'Abyssal green dye': 1 / 1200, 'Abyssal blue dye': 1 / 1200 }, pet: 'Abyssal protector', petRate: 1 / 4000, note: '~30 searches/h (wiki guide, 85 Runecraft)' },
  gauntlet: { name: 'The Gauntlet', kph: 10, unit: 'runs', drops: { 'Crystal weapon seed': 1 / 120, 'Crystal armour seed': 1 / 120, 'Enhanced crystal weapon seed': 1 / 2000 }, pet: 'Youngllef', petRate: 1 / 2000 },
  fanatic: { name: 'Chaos Fanatic', kph: 100, wild: true, drops: { 'Odium shard 1': 1 / 256, 'Malediction shard 1': 1 / 256 }, pet: 'Pet chaos elemental', petRate: 1 / 1000 },
  crazyarch: { name: 'Crazy archaeologist', kph: 75, wild: true, drops: { 'Odium shard 2': 1 / 256, 'Malediction shard 2': 1 / 256, Fedora: 1 / 128 } },
  maggot: { name: 'Maggot King', kph: 30, drops: { 'Elder venator fang': 1 / 340, 'Crimson kisten': 1 / 520 } },
  madangel: { name: 'Mad angel', kph: 60, drops: { Hallowfell: 1 / 127, 'Jar of Light': 1 / 1000 } },
  gorilla: { name: 'Demonic gorillas', kph: 70, mmg: true, drops: { 'Zenyte shard': 1 / 300, 'Ballista limbs': 1 / 500, 'Ballista spring': 1 / 500, 'Light frame': 1 / 750, 'Heavy frame': 1 / 1500, 'Monkey tail': 1 / 1500 } },
  tormented: { name: 'Tormented Demons', kph: 55, mmg: true, drops: { 'Burning claw': 1 / 501, 'Tormented synapse': 1 / 500, 'Smouldering heart': 1 / 125 } },
  gargoyle: { name: 'Gargoyles', kph: 230, mmg: true, drops: { 'Granite maul': 1 / 256, 'Mystic robe top (dark)': 1 / 512 }, note: 'slayer task' },
  kurask: { name: 'Kurasks', kph: 180, mmg: true, drops: { 'Leaf-bladed sword': 1 / 384, 'Mystic robe top (light)': 1 / 512, 'Leaf-bladed battleaxe': 1 / 1026, 'Kurask head': 1 / 3000 }, note: 'slayer task' },
  cavehorror: { name: 'Cave horrors', kph: 300, mmg: true, drops: { 'Black mask (10)': 1 / 512 }, note: 'slayer task' },
  wyvern: { name: 'Skeletal Wyverns', kph: 90, mmg: true, drops: { 'Granite legs': 1 / 512, 'Dragon platelegs': 1 / 512, 'Dragon plateskirt': 1 / 512, 'Draconic visage': 1 / 10000 }, note: 'slayer task' },
  amoxliatl: { name: 'Amoxliatl', kph: 85, drops: { 'Pendant of Ates (inert)': 1 / 25, 'Glacial temotli': 1 / 100 }, pet: 'Moxi', petRate: 1 / 3000 },
};
