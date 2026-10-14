import { describe, expect, it } from 'vitest';
import { initialState, openDoor } from './engine.js';
import { teleportBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import { compassHint, nearestUnvisited, shortestPath, useAncientCompass, useBossLocator, useDungeonCompass, walkFrom } from './locate.js';
import type { Board, Room, TeamState } from './types.js';
import { buildTeamView } from './view.js';

/**
 *   N(0,0) ─ M(1,0) ─ T(2,0)=teleport ══▶ boss(3,0)
 *   │                 │
 *   S(0,1) ─[door]─ D(1,1) ─ T       S = start; the keyless walk goes north first, the shortcut east needs the door
 *                    X(1,2) ← one-way from D (X is a special room, kind 'anvil')
 */
const grid = (): Board => {
  const rooms: Room[] = [
    { id: 'S', labyrinth: 'L', kind: 'start', name: 'Entrance', x: 0, y: 1 },
    { id: 'N', labyrinth: 'L', kind: 'task', name: 'North', x: 0, y: 0 },
    { id: 'M', labyrinth: 'L', kind: 'task', name: 'Mid', x: 1, y: 0 },
    { id: 'T', labyrinth: 'L', kind: 'teleport', name: 'Portal', x: 2, y: 0 },
    { id: 'D', labyrinth: 'L', kind: 'chest', name: 'Shortcut', x: 1, y: 1 },
    { id: 'X', labyrinth: 'L', kind: 'anvil' as Room['kind'], name: 'Anvil', x: 1, y: 2 },
    { id: 'Y', labyrinth: 'L', kind: 'joker' as Room['kind'], name: 'Joker', x: 2, y: 1 },
    { id: 'boss', labyrinth: 'L', kind: 'boss', name: 'Boss', x: 3, y: 0 },
  ];
  return {
    id: 'g', name: 'g', labyrinths: [{ id: 'L', name: 'L', entry: 'S', boss: 'boss' }],
    rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
    edges: [
      { from: 'S', to: 'N' }, { from: 'N', to: 'M' }, { from: 'M', to: 'T' },
      { from: 'S', to: 'D', door: { key: 'rune:shortcut' } }, { from: 'D', to: 'T' },
      { from: 'D', to: 'X', oneWay: true }, { from: 'T', to: 'Y' },
      { from: 'T', to: 'boss', teleport: true },
    ],
  };
};
const board = grid();
const atS = (): TeamState => ({ ...initialState(board), currentRoomDone: true });
const path = { dungeonCompass: { mode: 'path' as const } };
const straight = { dungeonCompass: { mode: 'straight' as const } };

describe('path helpers (item-09)', () => {
  it('shortestPath walks keyless exits, honours one-way tunnels, skips unopened doors and teleports', () => {
    expect(shortestPath(board, 'S', 'T', [])).toEqual(['S', 'N', 'M', 'T']);
    expect(shortestPath(board, 'S', 'T', ['D|S'])).toEqual(['S', 'D', 'T']);
    expect(shortestPath(board, 'S', 'boss', [])).toBeNull(); // only through the teleport
    expect(shortestPath(board, 'X', 'S', [])).toBeNull(); // the tunnel into X is one-way
    expect(shortestPath(board, 'S', 'S', [])).toEqual(['S']);
    expect(walkFrom(board, 'S', []).get('Y')).toEqual({ dist: 4, via: 'N' });
  });
});

describe('Dungeon Compass', () => {
  it("'path' says North (the walk starts north), 'straight' says East (the portal is two east, one north)", () => {
    expect(compassHint(board, atS(), path)).toEqual({ ok: true, direction: 'N' });
    expect(compassHint(board, atS(), straight)).toEqual({ ok: true, direction: 'E' });
  });

  it('a locked shortcut counts only once this team opened it', () => {
    const opened = openDoor(atS(), board.edges.find((e) => e.door)!);
    expect(compassHint(board, opened, path)).toEqual({ ok: true, direction: 'E' });
  });

  it('is refused in the portal room and the boss room, never names the room, and leaves a hint from here', () => {
    expect(compassHint(board, { ...atS(), currentRoom: 'T' }, path)).toEqual({ ok: false, reason: 'you are standing in the portal room' });
    expect(compassHint(board, { ...atS(), currentRoom: 'boss' }, path)).toEqual({ ok: false, reason: 'no way back from the boss room' });
    const r = useDungeonCompass(board, atS(), path, 'now');
    expect(r.ok && r.direction).toBe('N');
    expect(r.ok && r.state.hints).toEqual([{ item: 'dungeon-compass', from: 'S', text: 'Compass (from Entrance): North', direction: 'N', at: 'now' }]);
    expect(r.ok && r.state.intel).toEqual({});
    // the straight needle on a tie falls back to the path step
    const tie: Board = { ...board, rooms: { ...board.rooms, T: { ...board.rooms.T!, x: 1, y: 0 }, M: { ...board.rooms.M!, x: 5, y: 5 } } };
    expect(compassHint(tie, atS(), straight)).toEqual({ ok: true, direction: 'N' });
  });
});

describe('Boss Locator', () => {
  it('marks the portal room (kind only) and is refused once known or visited', () => {
    const r = useBossLocator(board, atS(), 'now');
    expect(r.ok && r.room).toBe('T');
    const s = r.ok ? r.state : atS();
    expect(s.intel).toEqual({ T: { kind: true } });
    const v = buildTeamView(board, s, []);
    expect(v.rooms.find((x) => x.id === 'T')).toMatchObject({ kind: 'teleport', portal: true, name: '', visited: false, intel: { kind: true } });
    expect(v.rooms.some((x) => x.id === 'boss' || x.id === 'Y')).toBe(false);
    expect(useBossLocator(board, s, 'later')).toEqual({ ok: false, reason: 'you already know the way' });
    expect(useBossLocator(board, { ...atS(), visited: ['S', 'T'] }, 'x')).toEqual({ ok: false, reason: 'you already know the way' });
    expect(useBossLocator(board, { ...atS(), currentRoom: 'boss' }, 'x')).toEqual({ ok: false, reason: 'no way back from the boss room' });
  });

  it('looks only at the current labyrinth', () => {
    const tb = teleportBoard(); // L2 has no teleport room
    expect(useBossLocator(tb, { ...initialState(tb), currentRoom: 'entry2' }, 'x')).toEqual({ ok: false, reason: 'this labyrinth has no portal to find' });
  });
});

describe('Ancient Compass', () => {
  const kinds = Object.keys(DEFAULT_RULES.rooms.specialPool);
  it('finds the nearest unvisited special room by walking distance, lower id on a tie, and marks it', () => {
    expect(kinds).toEqual(expect.arrayContaining(['anvil', 'joker']));
    // from S without the door: X is unreachable (one-way out of D, D behind the door), Y is 4 away
    expect(nearestUnvisited(board, atS(), kinds)).toEqual({ room: 'Y', dist: 4 });
    const opened = openDoor(atS(), board.edges.find((e) => e.door)!); // now X is 2 away (S→D→X), Y is 3
    expect(nearestUnvisited(board, opened, kinds)).toEqual({ room: 'X', dist: 2 });
    const tie: TeamState = { ...opened, currentRoom: 'D' }; // X and Y... Y is D→T→Y = 2, X = 1
    expect(nearestUnvisited(board, tie, kinds)).toEqual({ room: 'X', dist: 1 });
    expect(nearestUnvisited(board, { ...tie, visited: ['S', 'D', 'X'] }, kinds)).toEqual({ room: 'Y', dist: 2 });
    const r = useAncientCompass(board, opened, DEFAULT_RULES, 'now');
    expect(r.ok && r.room).toBe('X');
    expect(r.ok && r.state.intel).toEqual({ X: { kind: true } });
    expect(r.ok && r.state.hints[0]?.text).toBe('Ancient Compass: an anvil room lies 2 rooms away, marked on your map.');
  });

  it('is refused and keeps the compass when nothing is left, and in the boss room', () => {
    expect(useAncientCompass(board, { ...atS(), visited: ['S', 'X', 'Y'] }, DEFAULT_RULES, 'x')).toEqual({ ok: false, reason: 'nothing left to find in this labyrinth' });
    expect(useAncientCompass(board, { ...atS(), currentRoom: 'boss' }, DEFAULT_RULES, 'x')).toEqual({ ok: false, reason: 'no way back from the boss room' });
    // a two-way tie picks the lower id every time
    const twin: Board = { ...board, edges: [...board.edges, { from: 'S', to: 'X' }, { from: 'S', to: 'Y' }] };
    for (let i = 0; i < 5; i++) expect(nearestUnvisited(twin, atS(), kinds)).toEqual({ room: 'X', dist: 1 });
  });
});
