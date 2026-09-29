import { describe, expect, it } from 'vitest';
import { exits, initialState, move, otherEnd } from '@runecrawl/shared';
import { placeholderBoard as board } from '../game/boards/placeholder.js';
import { firstTaskNeighbour, lockedDoor } from '../game/boards/probe.js';
import { freeMove } from './freeMove.js';

describe('dev free move', () => {
  const start = initialState(board);
  it('leaves a room whose task is not done (the real move refuses)', () => {
    const at = { ...start, currentRoom: firstTaskNeighbour(board), visited: [...start.visited, firstTaskNeighbour(board)], currentRoomDone: false };
    const back = start.currentRoom;
    expect(move(board, at, back).ok).toBe(false);
    const r = freeMove(board, at, back);
    expect(r.ok && r.state.currentRoom).toBe(back);
  });
  it('walks through a locked door without the key', () => {
    const d = lockedDoor(board);
    const r = freeMove(board, { ...start, currentRoom: d.from, currentRoomDone: true }, d.to);
    expect(r.ok && r.state.visited).toContain(d.to);
    expect(r.ok && r.state.openedDoors).toEqual([]); // the door itself stays locked for the real game
  });
  it('still respects walls: a room with no passage to the current one is refused', () => {
    const neighbours = new Set(exits(board, start.currentRoom).map((e) => otherEnd(e, start.currentRoom)));
    const far = Object.keys(board.rooms).find((id) => id !== start.currentRoom && !neighbours.has(id) && !board.edges.some((e) => (e.from === id && e.to === start.currentRoom) || (e.to === id && e.from === start.currentRoom)))!;
    expect(freeMove(board, start, far).ok).toBe(false);
  });
});
