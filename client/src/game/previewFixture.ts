import type { TeamToken, TeamView } from '@runecrawl/shared';

/** Dev-only fixture for /preview: a fogged view mid-way through the first labyrinth. No server needed. */
export const previewView: TeamView = {
  board: { id: 'placeholder-v1', name: 'Placeholder dungeon', labyrinths: [{ id: 'sewers', name: 'The Sewers' }] },
  rooms: [
    { id: 's0', labyrinth: 'sewers', kind: 'start', name: 'Manhole', x: 0, y: 1, visited: true },
    { id: 's1', labyrinth: 'sewers', kind: 'task', name: 'Rat tunnels', x: 1, y: 1, visited: true, task: { title: 'Giant rats: 3 Bones', requires: [{ item: 'Bones', count: 3 }] } },
    { id: 's4', labyrinth: 'sewers', kind: 'chest', name: 'Rusty grate', x: 1, y: 0, visited: true, chest: { emptied: true } },
    { id: 's2', labyrinth: 'sewers', kind: 'task', name: 'Slime pool', x: 2, y: 0, visited: false, task: { title: 'Cave slimes: 5 Swamp tar', requires: [{ item: 'Swamp tar', count: 5 }] } },
    { id: 's3', labyrinth: 'sewers', kind: 'task', name: 'Flooded hall', x: 2, y: 2, visited: false, task: { title: 'Giant rats: 2 Raw rat meat', requires: [{ item: 'Raw rat meat', count: 2 }] } },
    { id: 'sB', labyrinth: 'sewers', kind: 'boss', name: 'Moss giant', x: 4, y: 1, visited: false, task: { title: 'Moss giants: 3 Big bones', requires: [{ item: 'Big bones', count: 3 }] } },
  ],
  edges: [
    { from: 's0', to: 's1' },
    { from: 's1', to: 's4' },
    { from: 's1', to: 's2' },
    { from: 's1', to: 's3' },
    { from: 's1', to: 'sB', door: { key: 'key:bronze', open: false } },
  ],
  state: {
    currentRoom: 's1',
    currentRoomDone: true,
    progress: { bones: 3 },
    inventory: { 'key:bronze': 1 },
    finished: false,
    moves: [
      { to: 's0' },
      { to: 's4' },
      { to: 's2' },
      { to: 's3' },
      { to: 'sB', blocked: 'locked', door: 'key:bronze' },
    ],
  },
};

export const previewTeams: TeamToken[] = [
  { teamId: 'me', name: 'Team Mats', color: '#e63946', room: 's1', finished: false, roomsVisited: 3 },
  { teamId: 'other', name: 'Team Green', color: '#2a9d8f', room: 's1', finished: false, roomsVisited: 2 },
  { teamId: 'far', name: 'Team Blue', color: '#457b9d', room: 'c3', finished: false, roomsVisited: 9 },
];
