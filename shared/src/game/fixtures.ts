import type { Board, Room } from './types.js';

import { simpleTask as task } from './engine.js';

/**
 * Tiny two-labyrinth test board:
 *   start ─ a ─ boss1 ─ entry2 ─ b ─ boss2
 *           │              └─[barrier:rune:shortcut]─ boss2
 *           chest(rune:shortcut)   (shortcut around b)
 */
export function tinyBoard(): Board {
  const rooms: Room[] = [
    { id: 'start', labyrinth: 'L1', kind: 'start', name: 'Entrance', x: 0, y: 0 },
    { id: 'a', labyrinth: 'L1', kind: 'task', name: 'Goblin den', x: 1, y: 0, task: task('Goblin mail', 'Goblin mail') },
    { id: 'chest', labyrinth: 'L1', kind: 'chest', name: 'Dusty alcove', x: 1, y: 1, chest: { contents: ['rune:shortcut'] } },
    { id: 'boss1', labyrinth: 'L1', kind: 'boss', name: 'Giant lair', x: 2, y: 0, task: task('Giant key', 'Giant key') },
    { id: 'entry2', labyrinth: 'L2', kind: 'task', name: 'Crypt gate', x: 3, y: 0, task: task('Bones', 'Big bones', 2) },
    { id: 'b', labyrinth: 'L2', kind: 'task', name: 'Ossuary', x: 4, y: 0, task: task('Skull', 'Skull') },
    { id: 'boss2', labyrinth: 'L2', kind: 'boss', name: 'Throne', x: 5, y: 0, task: task('Crown', 'Crown') },
  ];
  return {
    id: 'tiny',
    name: 'Tiny test board',
    labyrinths: [
      { id: 'L1', name: 'Caves', entry: 'start', boss: 'boss1' },
      { id: 'L2', name: 'Crypt', entry: 'entry2', boss: 'boss2' },
    ],
    rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
    edges: [
      { from: 'start', to: 'a' },
      { from: 'a', to: 'chest' },
      { from: 'a', to: 'boss1' },
      { from: 'boss1', to: 'entry2' },
      { from: 'entry2', to: 'b' },
      { from: 'b', to: 'boss2' },
      { from: 'entry2', to: 'boss2', door: { key: 'rune:shortcut' } },
    ],
  };
}

/**
 * Teleport test board (boss-teleport-01): the boss is reached ONLY through a teleport room; no way back.
 *   start ─ a ─ tp ══teleport══▶ boss1 ─ entry2 ─ boss2
 */
export function teleportBoard(): Board {
  const rooms: Room[] = [
    { id: 'start', labyrinth: 'L1', kind: 'start', name: 'Entrance', x: 0, y: 0 },
    { id: 'a', labyrinth: 'L1', kind: 'task', name: 'Goblin den', x: 1, y: 0, task: task('Goblin mail', 'Goblin mail') },
    { id: 'tp', labyrinth: 'L1', kind: 'teleport', name: 'Teleport', x: 2, y: 0 },
    { id: 'boss1', labyrinth: 'L1', kind: 'boss', name: 'Giant lair', x: 3, y: 0, task: task('Giant key', 'Giant key') },
    { id: 'entry2', labyrinth: 'L2', kind: 'start', name: 'Entrance', x: 0, y: 0 },
    { id: 'boss2', labyrinth: 'L2', kind: 'boss', name: 'Throne', x: 1, y: 0, task: task('Crown', 'Crown') },
  ];
  return {
    id: 'teleport',
    name: 'Teleport test board',
    labyrinths: [
      { id: 'L1', name: 'Caves', entry: 'start', boss: 'boss1' },
      { id: 'L2', name: 'Crypt', entry: 'entry2', boss: 'boss2' },
    ],
    rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
    edges: [
      { from: 'start', to: 'a' },
      { from: 'a', to: 'tp' },
      { from: 'tp', to: 'boss1', teleport: true },
      { from: 'boss1', to: 'entry2' },
      { from: 'entry2', to: 'boss2' },
    ],
  };
}
