import { describe, expect, it } from 'vitest';
import { initialState, simpleTask as task } from './engine.js';
import { revealContent, revealKind } from './intel.js';
import { oracleRooms, roomAt, useCartographersInk, useClairvoyance, useOracleEye } from './scout.js';
import type { Board, Room, TeamState } from './types.js';
import { buildTeamView } from './view.js';

/**
 *  g-0-0 (start, visited) ─ g-1-0 ─ g-2-0 ─ g-3-0        mask row 0: ####
 *     │                      │[iron]                     mask row 1: ##..   (g-2-1 / g-3-1 do not exist)
 *  g-0-1 ──────────────────▶ g-1-1  (one-way)
 */
const grid = (): Board => {
  const rooms: Room[] = [
    { id: 'g-0-0', labyrinth: 'L', kind: 'start', name: 'Entrance', x: 0, y: 0 },
    { id: 'g-1-0', labyrinth: 'L', kind: 'task', name: 'Rats', x: 1, y: 0, task: task('Bones', 'Bones') },
    { id: 'g-2-0', labyrinth: 'L', kind: 'chest', name: 'Alcove', x: 2, y: 0, chest: { contents: ['rune:vault'], mimic: true } as Room['chest'] },
    { id: 'g-3-0', labyrinth: 'L', kind: 'task', name: 'Ghouls', x: 3, y: 0, task: task('Skull', 'Skull') },
    { id: 'g-0-1', labyrinth: 'L', kind: 'task', name: 'Slimes', x: 0, y: 1, task: task('Tar', 'Tar') },
    { id: 'g-1-1', labyrinth: 'L', kind: 'task', name: 'Giants', x: 1, y: 1, task: task('Big bones', 'Big bones') },
    { id: 'boss', labyrinth: 'L', kind: 'boss', name: 'Boss', x: 4, y: 0, task: task('Crown', 'Crown') },
  ];
  return {
    id: 'g', name: 'g', labyrinths: [{ id: 'L', name: 'L', entry: 'g-0-0', boss: 'boss', grid: { cols: 4, rows: 2, mask: ['####', '##..'] } }],
    rooms: Object.fromEntries(rooms.map((r) => [r.id, r])),
    edges: [
      { from: 'g-0-0', to: 'g-1-0' }, { from: 'g-1-0', to: 'g-2-0' }, { from: 'g-2-0', to: 'g-3-0' }, { from: 'g-3-0', to: 'boss' },
      { from: 'g-0-0', to: 'g-0-1' }, { from: 'g-1-0', to: 'g-1-1', door: { key: 'rune:vault' } }, { from: 'g-0-1', to: 'g-1-1', oneWay: true },
    ],
  };
};
const board = grid();
const me = (): TeamState => ({ ...initialState(board), currentRoomDone: true }); // at g-0-0; knows g-1-0 and g-0-1 (fog)
const line = { oracleEye: { rooms: 3, mode: 'line' as const } };
const corridor = { oracleEye: { rooms: 3, mode: 'corridor' as const } };

describe('Clairvoyance (item-10)', () => {
  it('reveals kind + task + the sides it opens to of a known unvisited room; the view never shows chest contents or the mimic flag', () => {
    const r = useClairvoyance(board, me(), 'g-1-0', 'now');
    expect(r.ok && r.state.intel).toEqual({ 'g-1-0': { kind: true, content: true, sides: true } });
    const s = r.ok ? r.state : me();
    expect(s.visited).toEqual(['g-0-0']);
    const v = buildTeamView(board, s, []);
    expect(v.rooms.find((x) => x.id === 'g-1-0')).toMatchObject({ kind: 'task', name: 'Rats', visited: false, task: { title: 'Bones' } });
    // which sides it opens to (owner 2026-11-25) — its doorways only: the rooms beyond do not join the map
    expect(v.rooms.find((x) => x.id === 'g-1-0')!.openings).toEqual(['E', 'S', 'W']);
    expect(v.rooms.map((x) => x.id)).not.toContain('g-2-0');
    expect(v.rooms.map((x) => x.id)).not.toContain('g-1-1');
    expect(v.edges.filter((e) => e.from === 'g-1-0' || e.to === 'g-1-0')).toEqual([{ from: 'g-0-0', to: 'g-1-0' }]);
    // a room the team knows on the far side: the passage between them is drawn (g-0-1 is in the fog; its one-way tunnel into g-1-1)
    const far = useClairvoyance(board, me(), 'g-1-1', 'now');
    const fv = buildTeamView(board, far.ok ? far.state : me(), []);
    expect(fv.rooms.find((x) => x.id === 'g-1-1')!.openings).toEqual(['N', 'W']);
    expect(fv.edges).toContainEqual({ from: 'g-0-1', to: 'g-1-1', oneWay: true });
    // a room whose content is known another way (Oracle Eye, Blood Altar) can still be read for its sides, once
    const half = useClairvoyance(board, revealContent(me(), 'g-1-0'), 'g-1-0', 'now');
    expect(half.ok && half.state.intel['g-1-0']).toEqual({ kind: true, content: true, sides: true });
    // a mimic chest room reads as a chest, nothing more
    const c = useClairvoyance(board, revealKind(me(), 'g-2-0'), 'g-2-0', 'now');
    const cv = buildTeamView(board, c.ok ? c.state : me(), []);
    expect(cv.rooms.find((x) => x.id === 'g-2-0')).toMatchObject({ kind: 'chest', chest: { emptied: false } });
    expect(JSON.stringify(cv)).not.toMatch(/contents|mimic/);
  });

  it('reaches into the mist: a room the team has never seen, by id or by grid position; empty positions and the boss are refused', () => {
    const r = useClairvoyance(board, me(), 'g-3-0', 'x'); // not known at all (two rooms away)
    expect(r.ok && r.room).toBe('g-3-0');
    const byPos = useClairvoyance(board, me(), { labyrinth: 'L', x: 2, y: 0 }, 'x');
    expect(byPos.ok && byPos.room).toBe('g-2-0');
    expect(roomAt(board, 'L', 4, 0)).toBeUndefined(); // the boss room is outside the grid
    expect(useClairvoyance(board, me(), { labyrinth: 'L', x: 2, y: 1 }, 'x')).toEqual({ ok: false, reason: 'there is no room there' }); // outside the mask
    expect(useClairvoyance(board, me(), 'boss', 'x')).toEqual({ ok: false, reason: 'there is no room there' });
    expect(useCartographersInk(board, me(), { labyrinth: 'L', x: 3, y: 0 }, 'x')).toMatchObject({ ok: true, room: 'g-3-0' });
  });

  it('is refused for a visited room and a room already revealed; the hint names the room', () => {
    expect(useClairvoyance(board, me(), 'g-0-0', 'x')).toEqual({ ok: false, reason: 'you have been there already' });
    const once = useClairvoyance(board, me(), 'g-1-0', 'x');
    expect(useClairvoyance(board, once.ok ? once.state : me(), 'g-1-0', 'x')).toEqual({ ok: false, reason: 'you already know what is there' });
    expect(once.ok && once.state.hints[0]!.text).toBe('Clairvoyance: Rats is on your map.');
  });
});

describe("Cartographer's Ink (item-10)", () => {
  it('reveals the exits of a room known only as a position: the iron door shows with its metal, the far end as a bare position, no kind or task', () => {
    const r = useCartographersInk(board, revealKind(me(), 'g-2-0'), 'g-2-0', 'now'); // known by kind only (a locator)
    expect(r.ok && r.state.intel['g-2-0']).toEqual({ kind: true, exits: true });
    const v = buildTeamView(board, r.ok ? r.state : me(), []);
    expect(v.edges).toContainEqual({ from: 'g-2-0', to: 'g-3-0' });
    expect(v.rooms.find((x) => x.id === 'g-3-0')).toMatchObject({ name: '', visited: false });
    expect(v.rooms.find((x) => x.id === 'g-3-0')!.kind).toBeUndefined();
    expect(v.rooms.find((x) => x.id === 'g-3-0')!.task).toBeUndefined();
    const ink = useCartographersInk(board, me(), 'g-1-0', 'now');
    const iv = buildTeamView(board, ink.ok ? ink.state : me(), []);
    expect(iv.edges).toContainEqual({ from: 'g-1-0', to: 'g-1-1', door: { key: 'rune:vault', open: false } });
    expect(useCartographersInk(board, ink.ok ? ink.state : me(), 'g-1-0', 'x')).toEqual({ ok: false, reason: 'you already know its exits' });
    expect(useCartographersInk(board, me(), 'g-0-0', 'x')).toEqual({ ok: false, reason: 'you have been there already' });
  });
});

describe('Oracle Eye (item-10)', () => {
  it("'line' follows the grid east up to the count, stops at the shape edge, skips known rooms without counting them, never the boss", () => {
    expect(oracleRooms(board, me(), 'E', line)).toEqual(['g-1-0', 'g-2-0', 'g-3-0']);
    expect(oracleRooms(board, me(), 'E', { oracleEye: { rooms: 1, mode: 'line' } })).toEqual(['g-1-0']);
    const known = useClairvoyance(board, me(), 'g-1-0', 'x');
    expect(oracleRooms(board, known.ok ? known.state : me(), 'E', { oracleEye: { rooms: 2, mode: 'line' } })).toEqual(['g-2-0', 'g-3-0']);
    expect(oracleRooms(board, me(), 'S', line)).toEqual(['g-0-1']); // row 1 col 0 exists, row 2 does not
    expect(oracleRooms(board, { ...me(), currentRoom: 'g-1-0', visited: ['g-0-0', 'g-1-0'] }, 'S', line)).toEqual(['g-1-1']);
    expect(oracleRooms(board, { ...me(), currentRoom: 'g-3-0', visited: ['g-0-0', 'g-3-0'] }, 'E', line)).toEqual([]); // the boss room is outside the grid
    expect(oracleRooms(board, me(), 'W', line)).toEqual([]);
  });

  it("'corridor' follows the exits that leave in that direction, through doors, honouring one-way tunnels", () => {
    expect(oracleRooms(board, me(), 'E', corridor)).toEqual(['g-1-0', 'g-2-0', 'g-3-0']);
    expect(oracleRooms(board, { ...me(), currentRoom: 'g-1-0', visited: ['g-0-0', 'g-1-0'] }, 'S', corridor)).toEqual(['g-1-1']); // through the iron door
    expect(oracleRooms(board, { ...me(), currentRoom: 'g-1-1', visited: ['g-1-1'] }, 'W', corridor)).toEqual([]); // the tunnel from g-0-1 is one-way
    expect(oracleRooms(board, { ...me(), currentRoom: 'g-0-1', visited: ['g-0-1'] }, 'E', corridor)).toEqual(['g-1-1']);
  });

  it('reveals contents of every room found and says how many; nothing that way → refused', () => {
    const r = useOracleEye(board, me(), 'E', line, 'now');
    expect(r.ok && r.rooms).toEqual(['g-1-0', 'g-2-0', 'g-3-0']);
    expect(r.ok && Object.keys(r.state.intel).sort()).toEqual(['g-1-0', 'g-2-0', 'g-3-0']);
    expect(r.ok && r.state.hints[0]!.text).toBe('Oracle Eye: 3 rooms to the east are on your map.');
    expect(useOracleEye(board, me(), 'W', line, 'x')).toEqual({ ok: false, reason: 'nothing to see that way' });
    const one = useOracleEye(board, me(), 'S', line, 'x');
    expect(one.ok && one.state.hints[0]!.text).toBe('Oracle Eye: 1 room to the south is on your map.');
  });
});
