import { describe, expect, it } from 'vitest';
import { initialState, move } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { buildTeamView, visibleRooms } from './view.js';
import type { TeamState } from './types.js';

const board = tinyBoard();

describe('fog of war view', () => {
  it('shows only visited and adjacent rooms', () => {
    const s0 = initialState(board);
    expect([...visibleRooms(board, s0)].sort()).toEqual(['a', 'start']);
    const s1 = (move(board, s0, 'a') as { state: TeamState }).state;
    expect([...visibleRooms(board, s1)].sort()).toEqual(['a', 'boss1', 'chest', 'start']);
    const v = buildTeamView(board, s1, []);
    expect(v.rooms.map((r) => r.id).sort()).toEqual(['a', 'boss1', 'chest', 'start']);
    expect(v.rooms.find((r) => r.id === 'boss1')?.visited).toBe(false);
    expect(v.rooms.find((r) => r.id === 'a')?.visited).toBe(true);
    // only edges between known rooms
    expect(v.edges.every((e) => ['a', 'boss1', 'chest', 'start'].includes(e.from) && ['a', 'boss1', 'chest', 'start'].includes(e.to))).toBe(true);
  });

  it('never leaks chest contents or unknown rooms', () => {
    const s: TeamState = { ...initialState(board), currentRoom: 'chest', visited: ['start', 'a', 'chest'] };
    const json = JSON.stringify(buildTeamView(board, s, []));
    expect(json).not.toContain('key:bronze');
    expect(json).not.toContain('contents');
    expect(json).not.toContain('entry2');
    expect(json).not.toContain('boss2');
    expect(JSON.parse(json).rooms.find((r: { id: string }) => r.id === 'chest').chest).toEqual({ emptied: false });
  });

  it('reports doors as locked/open for this team and includes available moves', () => {
    const s: TeamState = { ...initialState(board), currentRoom: 'entry2', currentRoomDone: true, visited: ['start', 'a', 'boss1', 'entry2'] };
    const v = buildTeamView(board, s, []);
    expect(v.edges.find((e) => e.door)?.door).toEqual({ key: 'key:bronze', open: false });
    expect(v.state.moves).toContainEqual({ to: 'boss2', blocked: 'locked', door: 'key:bronze' });
    expect(v.state.moves).toContainEqual({ to: 'b' });
    const opened = buildTeamView(board, { ...s, openedDoors: ['boss2|entry2'] }, ['chest']);
    expect(opened.edges.find((e) => e.door)?.door?.open).toBe(true);
    expect(opened.rooms.find((r) => r.id === 'chest')?.chest?.emptied).toBe(true);
  });
});
