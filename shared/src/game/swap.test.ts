import { describe, expect, it } from 'vitest';
import { initialState, simpleTask } from './engine.js';
import { swapReason, swapTeams } from './swap.js';
import type { Board } from './types.js';

// two labyrinths: A (entry a0, task a1, boss ab) and B (entry b0); no edges needed: a swap is not a walk
const board: Board = {
  id: 'b', name: 'b',
  labyrinths: [{ id: 'A', name: 'A', entry: 'a0', boss: 'ab' }, { id: 'B', name: 'B', entry: 'b0', boss: 'bb' }],
  rooms: {
    a0: { id: 'a0', labyrinth: 'A', kind: 'start', name: 'Entrance', x: 0, y: 0 },
    a1: { id: 'a1', labyrinth: 'A', kind: 'task', name: 'Goblins', x: 1, y: 0, task: simpleTask('Goblins: 2 Bones', 'Bones', 2) },
    a2: { id: 'a2', labyrinth: 'A', kind: 'task', name: 'Rats', x: 2, y: 0, task: simpleTask('Rats: 1 Tail', 'Tail') },
    at: { id: 'at', labyrinth: 'A', kind: 'teleport', name: 'Portal', x: 3, y: 0 },
    ab: { id: 'ab', labyrinth: 'A', kind: 'boss', name: 'Boss', x: 4, y: 0 },
    b0: { id: 'b0', labyrinth: 'B', kind: 'start', name: 'Entrance B', x: 0, y: 0 },
    bb: { id: 'bb', labyrinth: 'B', kind: 'boss', name: 'Boss B', x: 1, y: 0 },
  },
  edges: [],
};
const at = (room: string, extra = {}) => ({ ...initialState(board), currentRoom: room, visited: ['a0', room], ...extra });

describe('swap stone rules (item-05)', () => {
  it('refuses finished teams, other labyrinths, the same room, boss / teleport rooms on either side, and trials', () => {
    expect(swapReason(board, at('a1', { finished: true }), at('a2'))).toBe('your team has finished');
    expect(swapReason(board, at('a1'), at('a2', { finished: true }))).toBe('that team has finished');
    expect(swapReason(board, at('a1'), at('b0'))).toBe('that team is in another labyrinth');
    expect(swapReason(board, at('a1'), at('a1'))).toBe('you are in the same room already');
    expect(swapReason(board, at('ab'), at('a1'))).toBe('not out of a boss room');
    expect(swapReason(board, at('a1'), at('at'))).toBe('not into a teleport room');
    expect(swapReason(board, at('a1', { trial: { room: 'a1', progress: {} } }), at('a2'))).toBe('a trial holds your team here');
    expect(swapReason(board, at('a1'), at('a2', { trial: { room: 'a2', progress: {} } }))).toBe('a trial holds that team where it is');
    expect(swapReason(board, at('a1'), at('a2'))).toBeNull();
  });

  it('swaps: both arrive by relocation rules — progress reset, previousRoom set, done only if that team itself completed the room', () => {
    const user = at('a1', { progress: { Bones: 1 }, currentRoomDone: false, completed: ['a2'] });
    const other = at('a2', { currentRoomDone: true, completed: ['a2'], encounter: { kind: 'x' } as never });
    const r = swapTeams(board, user, other);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.user).toMatchObject({ currentRoom: 'a2', previousRoom: 'a1', progress: {}, currentRoomDone: true, visited: ['a0', 'a1', 'a2'] });
    expect(r.other).toMatchObject({ currentRoom: 'a1', previousRoom: 'a2', progress: {}, currentRoomDone: false, encounter: null, visited: ['a0', 'a2', 'a1'] });
    expect(swapTeams(board, at('a1'), at('b0'))).toEqual({ ok: false, reason: 'that team is in another labyrinth' });
  });
});
