import { simpleTask as t, type DropTask } from '@runecrawl/shared';
import { gridBoard } from './grid.js';

/**
 * Placeholder board: three grid labyrinths — a 7×7 square, an L and a U (owner, 2026-09-30; board-layouts-01), raid-gated in the order ToA → CoX → ToB (themes toa/cox/tob). Real content is brainstormed later.
 * Item names are exact in-game names from https://oldschool.runescape.wiki/ (what Dink reports).
 */
const anyOf = (title: string, items: string[], count = 1): DropTask => ({ title, options: [[{ items, count }]] });

const coxUniques = ['Dexterous prayer scroll', 'Arcane prayer scroll', 'Twisted buckler', 'Dragon hunter crossbow', "Dinh's bulwark", 'Ancestral hat', 'Ancestral robe top', 'Ancestral robe bottom', 'Dragon claws', 'Elder maul', 'Kodai insignia', 'Twisted bow'];
const tobUniques = ['Avernic defender hilt', 'Ghrazi rapier', 'Sanguinesti staff (uncharged)', 'Justiciar faceguard', 'Justiciar chestguard', 'Justiciar legguards', 'Scythe of vitur (uncharged)'];
const toaUniques = ["Osmumten's fang", 'Lightbearer', "Elidinis' ward", 'Masori mask', 'Masori body', 'Masori chaps', "Tumeken's shadow (uncharged)"];

/** Labyrinth 2: an L (48 rooms) — the start top-left, the far end out on the bottom-right leg. */
const L_SHAPE = ['####....', '####....', '####....', '####....', '########', '########', '########', '########'];
/** Labyrinth 3: a U (48 rooms) — the start at the top of the left arm, the far end up the right arm. */
const U_SHAPE = ['###..###', '###..###', '###..###', '###..###', '########', '########', '########'];

export const placeholderBoard = gridBoard('placeholder-v2', 'Placeholder dungeon', [
  {
    id: 'sewers',
    name: 'The Sunken Tombs',
    theme: 'toa',
    cols: 7,
    rows: 7,
    seed: 1101,
    loops: 6,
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
    ],
    chests: [['key:bronze'], ['shield'], ['dash']],
    doorKeys: ['key:bronze'],
    boss: { name: 'Tombs of Amascut', task: anyOf('Tombs of Amascut: any unique', toaUniques) },
  },
  {
    id: 'catacombs',
    name: 'The Mossy Chambers',
    theme: 'cox',
    cols: 8,
    rows: 8,
    mask: L_SHAPE,
    seed: 2202,
    loops: 6,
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
      },
    ],
    chests: [['key:iron', 'dash'], ['clairvoyance'], ['shield']],
    doorKeys: ['key:iron'],
    boss: { name: 'Chambers of Xeric', task: anyOf('Chambers of Xeric: any unique', coxUniques) },
  },
  {
    id: 'volcano',
    name: 'The Blood Crypts',
    theme: 'tob',
    cols: 8,
    rows: 7,
    mask: U_SHAPE,
    seed: 3303,
    loops: 5,
    tasks: [
      t('Green dragons: 2 Dragon bones', 'Dragon bones', 2),
      t('King Black Dragon: Kbd heads', 'Kbd heads'),
      t('Fire giants: Rune scimitar', 'Rune scimitar'),
      t('TzHaar: 500 Tokkul', 'Tokkul', 500),
      t('Vampyre juvinates: Vampyre dust', 'Vampyre dust'),
    ],
    chests: [['skip'], ['steal'], ['key:steel']],
    doorKeys: ['key:steel'],
    boss: { name: 'Theatre of Blood', task: anyOf('Theatre of Blood: any unique', tobUniques) },
  },
]);
