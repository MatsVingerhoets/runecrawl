import { DEFAULT_RULES, simpleTask as t, type DropTask } from '@runecrawl/shared';
import { gridBoard, type GridRules, type GridSpec } from './grid.js';

/**
 * Placeholder board: three rectangular grid labyrinths of ≈ 75 rooms — 9×9, 7×10 (tall) and 12×6 (a long gallery; board-size-15x, owner 2026-10-29:
 * 1.5× for the smaller 7–10 h rooms, ≈ 162 Monster Rooms), each starting in another corner
 * (owner, 2026-09-30: rectangles fit better than the L / U shapes; board-layouts-01), raid-gated in the order ToA → CoX → ToB (themes toa/cox/tob). Real content is brainstormed later.
 * Item names are exact in-game names from https://oldschool.runescape.wiki/ (what Dink reports); so are the bosses' pets
 * (owner 2026-10-22: a pet clears the boss's task at once).
 */
const anyOf = (title: string, items: string[], count = 1, pet?: string): DropTask => ({ title, options: [[{ items, count }]], ...(pet ? { pet } : {}) });

/** Boss rooms (owner 2026-10-31): N purples, or the raid's best item on its own. */
const orOne = (task: DropTask, item: string): DropTask => ({ ...task, options: [...task.options, [{ items: [item], count: 1 }]] });

const coxUniques = ['Dexterous prayer scroll', 'Arcane prayer scroll', 'Twisted buckler', 'Dragon hunter crossbow', "Dinh's bulwark", 'Ancestral hat', 'Ancestral robe top', 'Ancestral robe bottom', 'Dragon claws', 'Elder maul', 'Kodai insignia', 'Twisted bow'];
const tobUniques = ['Avernic defender hilt', 'Ghrazi rapier', 'Sanguinesti staff (uncharged)', 'Justiciar faceguard', 'Justiciar chestguard', 'Justiciar legguards', 'Scythe of vitur (uncharged)'];
const toaUniques = ["Osmumten's fang", 'Lightbearer', "Elidinis' ward", 'Masori mask', 'Masori body', 'Masori chaps', "Tumeken's shadow (uncharged)"];

const specs: GridSpec[] = [
  {
    id: 'sewers',
    name: 'The Sunken Tombs',
    theme: 'toa',
    cols: 9,
    rows: 9,
    seed: 2407,
    loops: 10,
    tasks: [
      t('Giant rats: 3 Bones', 'Bones', 3),
      t('Giant rats: 2 Raw rat meat', 'Raw rat meat', 2),
      t('Cave slimes: 5 Swamp tar', 'Swamp tar', 5),
      t('Hill giants: 2 Big bones', 'Big bones', 2),
      t('Zombies: 10 Fishing bait', 'Fishing bait', 10),
      t('Moss giants: 3 Big bones', 'Big bones', 3),
      t('Skeletons: 5 Bones', 'Bones', 5),
      t('Ghouls: 4 Bones', 'Bones', 4),
      { title: 'Fang + Lightbearer, or a Shadow', options: [[{ items: ["Osmumten's fang"], count: 1 }, { items: ['Lightbearer'], count: 1 }], [{ items: ["Tumeken's shadow (uncharged)"], count: 1 }]] },
      { ...t('Corrupted Gauntlet: 7 Crystal shard', 'Crystal shard', 7), activity: 'corrupted-gauntlet', pet: 'Youngllef' }, // ca-04: CA-activity tasks (OSRS Wiki drops)
      { ...t('Araxxor: Araxyte venom sac', 'Araxyte venom sac'), activity: 'araxxor', pet: 'Nid' },
    ],
    chests: [['null-shard'], ['shield'], ['smoke-bomb']],
    boss: { name: 'Tombs of Amascut', task: orOne(anyOf("Tombs of Amascut: 3 purples or a Tumeken's shadow", toaUniques, 3, "Tumeken's guardian"), "Tumeken's shadow (uncharged)") },
  },
  {
    id: 'catacombs',
    name: 'The Mossy Chambers',
    theme: 'cox',
    cols: 7,
    rows: 10,
    start: { x: 0, y: 9 }, // bottom-left
    seed: 3508,
    loops: 9,
    tasks: [
      t('Ankou: Left skull half', 'Left skull half'),
      t('Shades: 3 Loar remains', 'Loar remains', 3),
      t('Vampyre juvinates: Vampyre dust', 'Vampyre dust'),
      t('Fire giants: 20 Fire rune', 'Fire rune', 20),
      t('Fire giants: Rune scimitar', 'Rune scimitar'),
      t('TzHaar: 500 Tokkul', 'Tokkul', 500),
      {
        title: '150p Bandos',
        options: [[{ items: ['Bandos chestplate', 'Bandos tassets', 'Bandos boots', 'Bandos hilt', 'Godsword shard 1', 'Godsword shard 2', 'Godsword shard 3'], count: 150, points: { 'Bandos chestplate': 100, 'Bandos tassets': 100, 'Bandos boots': 50, 'Bandos hilt': 150, 'Godsword shard 1': 25, 'Godsword shard 2': 25, 'Godsword shard 3': 25 } }]],
        pet: 'Pet General Graardor',
      },
      { ...t('Doom of Mokhaiotl: 100 Demon tear', 'Demon tear', 100), activity: 'doom-of-mokhaiotl', pet: 'Dom' },
      { ...t('Corrupted Gauntlet: 7 Crystal shard', 'Crystal shard', 7), activity: 'corrupted-gauntlet', pet: 'Youngllef' },
    ],
    chests: [['null-shard', 'footprints'], ['clairvoyance'], ['shield']],
    boss: { name: 'Chambers of Xeric', task: orOne(anyOf('Chambers of Xeric: 3 purples or a Twisted bow', coxUniques, 3, 'Olmlet'), 'Twisted bow') },
  },
  {
    id: 'volcano',
    name: 'The Blood Crypts',
    theme: 'tob',
    cols: 12,
    rows: 6,
    start: { x: 11, y: 0 }, // top-right (next to the old right-edge boss exit until boss-teleport-02 replaces it with the teleport)
    seed: 4609,
    loops: 7,
    tasks: [
      t('Green dragons: 2 Dragon bones', 'Dragon bones', 2),
      { ...t('King Black Dragon: Kbd heads', 'Kbd heads'), pet: 'Prince Black Dragon' },
      t('Fire giants: Rune scimitar', 'Rune scimitar'),
      t('TzHaar: 500 Tokkul', 'Tokkul', 500),
      t('Vampyre juvinates: Vampyre dust', 'Vampyre dust'),
      { ...t('Araxxor: Araxyte venom sac', 'Araxyte venom sac'), activity: 'araxxor', pet: 'Nid' },
      { ...t('Doom of Mokhaiotl: 100 Demon tear', 'Demon tear', 100), activity: 'doom-of-mokhaiotl', pet: 'Dom' },
    ],
    chests: [['cloak'], ['thiefs-hand'], ['null-shard']],
    boss: { name: 'Theatre of Blood', task: orOne(anyOf('Theatre of Blood: 2 purples or a Scythe of vitur', tobUniques, 2, "Lil' Zik"), 'Scythe of vitur (uncharged)') },
  },
];

export const PLACEHOLDER_ID = 'placeholder-v2';

/** The labyrinths' seeds (scripts/board-seed-scan.ts shifts them to find a board the tests' assumptions hold on). */
export const placeholderSeeds = (): number[] => specs.map((s) => s.seed);

/** The placeholder board under an event's rules (room-types-02: the room-type distribution comes from them). */
export const buildPlaceholder = (rules: GridRules, seedOffset = 0) =>
  gridBoard(PLACEHOLDER_ID, 'Placeholder dungeon', seedOffset ? specs.map((s) => ({ ...s, seed: s.seed + seedOffset })) : specs, rules);

/** The placeholder board under the default rules (every event without room / crypt overrides plays this one). */
export const placeholderBoard = buildPlaceholder(DEFAULT_RULES);
