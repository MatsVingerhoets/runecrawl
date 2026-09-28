import type { TeamToken, TeamView } from '@runecrawl/shared';

/** Dev-only fixture for /preview: a fogged 7×7 grid a few moves in. No server needed. */
const t = (title: string, item: string, count = 1) => ({ title, options: [[{ items: [item], count }]] });

export const previewView: TeamView = {
  board: {
    id: 'placeholder-v2',
    name: 'Placeholder dungeon',
    labyrinths: [
      { id: 'sewers', name: 'The Sunken Tombs', theme: 'toa', grid: { cols: 7, rows: 7 } },
      { id: 'catacombs', name: 'The Mossy Chambers', theme: 'cox', grid: { cols: 7, rows: 7 } },
      { id: 'volcano', name: 'The Blood Crypts', theme: 'tob', grid: { cols: 7, rows: 7 } },
    ],
  },
  rooms: [
    { id: 'sewers-0-0', labyrinth: 'sewers', kind: 'start', name: 'Entrance', x: 0, y: 0, visited: true },
    { id: 'sewers-0-1', labyrinth: 'sewers', kind: 'task', name: 'Giant rats: 3 Bones', x: 1, y: 0, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
    { id: 'sewers-1-1', labyrinth: 'sewers', kind: 'task', name: 'Cave slimes: 5 Swamp tar', x: 1, y: 1, visited: true, task: t('Cave slimes: 5 Swamp tar', 'Swamp tar', 5) },
    { id: 'sewers-1-0', labyrinth: 'sewers', kind: 'chest', name: 'Chest', x: 0, y: 1, visited: true, chest: { emptied: false }, reward: 'key' },
    { id: 'sewers-1-2', labyrinth: 'sewers', kind: 'task', name: 'Hill giants: 2 Big bones', x: 2, y: 1, visited: false, task: t('Hill giants: 2 Big bones', 'Big bones', 2) },
    { id: 'sewers-2-1', labyrinth: 'sewers', kind: 'task', name: 'Zombies: 10 Fishing bait', x: 1, y: 2, visited: false, task: t('Zombies: 10 Fishing bait', 'Fishing bait', 10) },
    { id: 'sewers-0-2', labyrinth: 'sewers', kind: 'task', name: 'Skeletons: 5 Bones', x: 2, y: 0, visited: false, task: t('Skeletons: 5 Bones', 'Bones', 5) },
    // exit cell + boss room known, so /preview also shows the alcove and corridor
    { id: 'sewers-3-6', labyrinth: 'sewers', kind: 'task', name: 'Ghouls: 4 Bones', x: 6, y: 3, visited: true, task: t('Ghouls: 4 Bones', 'Bones', 4) },
    { id: 'sewers-boss', labyrinth: 'sewers', kind: 'boss', name: 'Tombs of Amascut', x: 7, y: 3, visited: false, task: { title: 'Tombs of Amascut: any unique', options: [[{ items: ["Osmumten's fang", 'Lightbearer'], count: 1 }]] } },
  ],
  edges: [
    { from: 'sewers-0-0', to: 'sewers-0-1' },
    { from: 'sewers-0-0', to: 'sewers-1-0' },
    { from: 'sewers-0-1', to: 'sewers-1-1' },
    { from: 'sewers-1-1', to: 'sewers-1-2' },
    { from: 'sewers-1-1', to: 'sewers-2-1' },
    { from: 'sewers-0-1', to: 'sewers-0-2', door: { key: 'key:bronze', open: false } },
    { from: 'sewers-3-6', to: 'sewers-boss' },
  ],
  state: {
    currentRoom: 'sewers-1-1',
    currentRoomDone: true,
    progress: { 'swamp tar': 5 },
    inventory: { 'key:bronze': 1 },
    finished: false,
    moves: [{ to: 'sewers-0-1' }, { to: 'sewers-1-2' }, { to: 'sewers-2-1' }],
  },
};

export const previewTeams: TeamToken[] = [
  { teamId: 'me', name: 'Team Mats', color: '#e63946', room: 'sewers-1-1', finished: false, roomsVisited: 4 },
  { teamId: 'other', name: 'Team Green', color: '#2a9d8f', room: 'sewers-0-1', finished: false, roomsVisited: 2 },
  { teamId: 'far', name: 'Team Blue', color: '#457b9d', room: 'sewers-3-6', finished: false, roomsVisited: 30 },
];
