import type { Board, DropTask, Room } from '@runecrawl/shared';

/**
 * Placeholder board: three small labyrinths so the engine, fog and UI have something real to chew on.
 * Real content is brainstormed later; keep the SHAPE interesting (dead-end chests, locked shortcuts, a trapdoor).
 * Item names are the exact in-game names from https://oldschool.runescape.wiki/ (what Dink reports); all verified 2026-09-27.
 * Lives on the server on purpose: chest contents are hidden information.
 */
const task = (title: string, item: string, count = 1): DropTask => ({ title, requires: [{ item, count }] });

type R = [id: string, lab: string, kind: Room['kind'], name: string, x: number, y: number, extra?: Partial<Room>];
const rows: R[] = [
  // Labyrinth 1: The Sewers
  ['s0', 'sewers', 'start', 'Manhole', 0, 1],
  ['s1', 'sewers', 'task', 'Rat tunnels', 1, 1, { task: task('Giant rats: 3 Bones', 'Bones', 3) }],
  ['s2', 'sewers', 'task', 'Slime pool', 2, 0, { task: task('Cave slimes: 5 Swamp tar', 'Swamp tar', 5) }],
  ['s3', 'sewers', 'task', 'Flooded hall', 2, 2, { task: task('Giant rats: 2 Raw rat meat', 'Raw rat meat', 2) }],
  ['s4', 'sewers', 'chest', 'Rusty grate', 1, 0, { chest: { contents: ['key:bronze'] } }],
  ['s5', 'sewers', 'task', 'Spider nest', 3, 2, { task: task('Hill giants: 2 Big bones', 'Big bones', 2) }],
  ['s6', 'sewers', 'chest', 'Forgotten cache', 3, 3, { chest: { contents: ['shield'] } }],
  ['sB', 'sewers', 'boss', 'Moss giant', 4, 1, { task: task('Moss giants: 3 Big bones', 'Big bones', 3) }],
  // Labyrinth 2: The Catacombs
  ['c0', 'catacombs', 'task', 'Bone stairs', 5, 1, { task: task('Skeletons: 5 Bones', 'Bones', 5) }],
  ['c1', 'catacombs', 'task', 'Ossuary', 6, 0, { task: task('Zombies: 10 Fishing bait', 'Fishing bait', 10) }],
  ['c2', 'catacombs', 'task', 'Ghoul pit', 6, 2, { task: task('Ghouls: 4 Bones', 'Bones', 4) }],
  ['c3', 'catacombs', 'chest', 'Sealed niche', 7, 0, { chest: { contents: ['key:iron', 'dash'] } }],
  ['c4', 'catacombs', 'task', 'Ankou crypt', 7, 2, { task: task('Ankou: Left skull half', 'Left skull half') }],
  ['c5', 'catacombs', 'task', 'Shade tomb', 8, 3, { task: task('Shades: 3 Loar remains', 'Loar remains', 3) }],
  ['cB', 'catacombs', 'boss', 'Vampyre lord', 9, 1, { task: task('Vampyre juvinates: Vampyre dust', 'Vampyre dust') }],
  // Labyrinth 3: The Volcano
  ['v0', 'volcano', 'task', 'Ash vents', 10, 1, { task: task('Fire giants: 20 Fire rune', 'Fire rune', 20) }],
  ['v1', 'volcano', 'task', 'Lava maze', 11, 0, { task: task('Fire giants: Rune scimitar', 'Rune scimitar') }],
  ['v2', 'volcano', 'task', 'Obsidian cave', 11, 2, { task: task('TzHaar: 500 Tokkul', 'Tokkul', 500) }],
  ['v3', 'volcano', 'chest', 'Cooled chamber', 12, 3, { chest: { contents: ['skip'] } }],
  ['v4', 'volcano', 'task', 'Dragon roost', 12, 1, { task: task('Green dragons: 2 Dragon bones', 'Dragon bones', 2) }],
  ['vB', 'volcano', 'boss', 'King Black Dragon', 13, 1, { task: task('King Black Dragon: Kbd heads', 'Kbd heads') }],
];

const rooms: Room[] = rows.map(([id, labyrinth, kind, name, x, y, extra]) => ({ id, labyrinth, kind, name, x, y, ...extra }));

export const placeholderBoard: Board = {
  id: 'placeholder-v1',
  name: 'Placeholder dungeon',
  labyrinths: [
    { id: 'sewers', name: 'The Sewers', entry: 's0', boss: 'sB' },
    { id: 'catacombs', name: 'The Catacombs', entry: 'c0', boss: 'cB' },
    { id: 'volcano', name: 'The Volcano', entry: 'v0', boss: 'vB' },
  ],
  rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
  edges: [
    // Sewers: two routes to the boss, chest dead ends, a locked shortcut past the flooded hall
    { from: 's0', to: 's1' },
    { from: 's1', to: 's4' }, // dead-end chest (bronze key)
    { from: 's1', to: 's2' },
    { from: 's1', to: 's3' },
    { from: 's2', to: 'sB' },
    { from: 's3', to: 's5' },
    { from: 's5', to: 's6' }, // dead-end chest (shield)
    { from: 's5', to: 'sB' },
    { from: 's1', to: 'sB', door: { key: 'key:bronze' } }, // shortcut
    { from: 'sB', to: 'c0' }, // boss gate
    // Catacombs: trapdoor from the ossuary drops you into the ghoul pit (one-way, still has a way on)
    { from: 'c0', to: 'c1' },
    { from: 'c0', to: 'c2' },
    { from: 'c1', to: 'c3' }, // dead-end chest (iron key + dash)
    { from: 'c1', to: 'c2', oneWay: true }, // trapdoor
    { from: 'c2', to: 'c4' },
    { from: 'c4', to: 'c5' },
    { from: 'c5', to: 'cB' },
    { from: 'c4', to: 'cB', door: { key: 'key:iron' } }, // shortcut around the shade tomb
    { from: 'cB', to: 'v0' }, // boss gate
    // Volcano
    { from: 'v0', to: 'v1' },
    { from: 'v0', to: 'v2' },
    { from: 'v2', to: 'v3' }, // dead-end chest (skip)
    { from: 'v1', to: 'v4' },
    { from: 'v2', to: 'v4' },
    { from: 'v4', to: 'vB' },
  ],
};
