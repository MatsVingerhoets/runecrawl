import { describe, expect, it } from 'vitest';
import { applyDrop, initialState, normalizeState, taskComplete, taskWants } from './engine.js';
import { killBoss, killIncrease, killItem, killLabel, killSeenKey, killTask } from './kills.js';
import { routeProgress } from './progress.js';
import { tinyBoard } from './fixtures.js';
const demoBoard = tinyBoard();
import type { Board, DropTask } from './types.js';

describe('kill units (sys-09)', () => {
  it('a kill is an item named after the boss as Dink sends it', () => {
    expect(killItem(' Zulrah ')).toBe('kill:Zulrah');
    expect(killBoss('kill:Barrows')).toBe('Barrows');
    expect(killBoss('KILL:zulrah')).toBe('zulrah');
    expect(killBoss('Tanzanite fang')).toBeNull();
  });
  it('reads as kills to players, an ordinary item stays as it is', () => {
    expect(killLabel('kill:Zulrah')).toBe('Zulrah kills');
    expect(killLabel('kill:Barrows')).toBe('Barrows chests');
    expect(killLabel('kill:Corrupted Hunllef')).toBe('Corrupted Gauntlet completions');
    expect(killLabel('Tanzanite fang')).toBe('Tanzanite fang');
  });
  it('one baseline per player and boss, whatever the casing', () => {
    expect(killSeenKey('u1', 'Zulrah')).toBe(killSeenKey('u1', ' zulrah '));
    expect(killSeenKey('u1', 'Zulrah')).not.toBe(killSeenKey('u2', 'Zulrah'));
  });
});

describe('what one KILL_COUNT message is worth (owner 2026-10-01: the increase, never the total)', () => {
  it('the first message counts 1, whatever the total says', () => expect(killIncrease(undefined, 812)).toEqual({ add: 1, seen: 812 }));
  it('the next kill adds 1', () => expect(killIncrease(812, 813)).toEqual({ add: 1, seen: 813 }));
  it('a kill-count interval of N makes the count jump by N, which adds N', () => expect(killIncrease(810, 815)).toEqual({ add: 5, seen: 815 }));
  it('the same or a lower count adds nothing and keeps the baseline (a retry, another client)', () => {
    expect(killIncrease(815, 815)).toEqual({ add: 0, seen: 815 });
    expect(killIncrease(815, 700)).toEqual({ add: 0, seen: 815 });
  });
  it('a message without a count is the one kill it reports', () => expect(killIncrease(815, null)).toEqual({ add: 1, seen: 815 }));
});

describe('kill tasks in the engine', () => {
  const task = killTask('Kill 5 Zulrah', 'Zulrah', 5);
  const mixed: DropTask = { title: '50 Zulrah kills or a Tanzanite fang', options: [[{ items: [killItem('Zulrah')], count: 50 }], [{ items: ['Tanzanite fang'], count: 1 }]] };
  const boardWith = (t: DropTask): { board: Board; room: string } => {
    const room = Object.values(demoBoard.rooms).find((r) => r.task)!;
    return { board: { ...demoBoard, rooms: { ...demoBoard.rooms, [room.id]: { ...room, task: t } } }, room: room.id };
  };
  it('wants its boss\'s kills, in any casing, and nothing else', () => {
    expect(taskWants(task, 'kill:zulrah')).toBe(true);
    expect(taskWants(task, 'kill:Vorkath')).toBe(false);
    expect(taskWants(task, 'Zulrah')).toBe(false);
  });
  it('completes after N kills', () => {
    expect(taskComplete(task, { 'kill:zulrah': 4 })).toBe(false);
    expect(taskComplete(task, { 'kill:zulrah': 5 })).toBe(true);
  });
  it('a room\'s kill task counts kills like drops', () => {
    const { board, room } = boardWith(task);
    let state = { ...initialState(board), currentRoom: room, currentRoomDone: false };
    for (let k = 0; k < 4; k++) { const r = applyDrop(board, state, killItem('Zulrah')); expect(r.ok).toBe(true); if (r.ok) state = r.state; }
    expect(state.currentRoomDone).toBe(false);
    const last = applyDrop(board, state, killItem('Zulrah'));
    expect(last.ok && last.state.currentRoomDone).toBe(true);
    expect(applyDrop(board, { ...initialState(board), currentRoom: room, currentRoomDone: false }, killItem('Vorkath')).ok).toBe(false);
  });
  it('"50 kills or 1 unique": the unique finishes it at 3 / 50 kills', () => {
    expect(taskComplete(mixed, { 'kill:zulrah': 3 })).toBe(false);
    expect(taskComplete(mixed, { 'kill:zulrah': 3, 'tanzanite fang': 1 })).toBe(true);
  });
  it('a kill goes to an active Blood Contract first, the room keeps its progress', () => {
    const { board, room } = boardWith(task);
    const base = { ...initialState(board), currentRoom: room, currentRoomDone: false, progress: { 'kill:zulrah': 2 } };
    const state = { ...base, contract: { id: 'c1', task: killTask('Kill 3 Vorkath', 'Vorkath', 3), progress: {}, lockedRoom: room, by: 'rival' } };
    const vork = routeProgress(board, state, [{ item: killItem('Vorkath'), quantity: 1 }]);
    expect(vork.counted).toEqual([{ item: 'kill:Vorkath', quantity: 1, tracker: 'contract' }]);
    expect(vork.state.contract!.progress).toEqual({ 'kill:vorkath': 1 });
    const zul = routeProgress(board, state, [{ item: killItem('Zulrah'), quantity: 1 }]);
    expect(zul.counted).toEqual([]);
    expect(zul.state.progress).toEqual({ 'kill:zulrah': 2 }); // frozen, not lost
  });
  it('older saves get an empty baseline table', () => {
    const { killSeen: _gone, ...old } = initialState(demoBoard);
    expect(normalizeState(demoBoard, old).killSeen).toEqual({});
  });
});

describe('one name per boss, whichever Dink message reports it (owner 2026-11-19: "lets go with loot and Corrupted Gauntlet")', () => {
  it('the kill-count name of the Gauntlet is the loot name', async () => {
    const { killName, killItem, killSeenKey, killLabel } = await import('./kills.js');
    expect(killName('Corrupted Hunllef')).toBe('Corrupted Gauntlet');
    expect(killName(' corrupted hunllef ')).toBe('Corrupted Gauntlet');
    expect(killName('Corrupted Gauntlet')).toBe('Corrupted Gauntlet');
    expect(killName('Zulrah')).toBe('Zulrah');
    expect(killItem('Corrupted Hunllef')).toBe('kill:Corrupted Gauntlet');
    expect(killSeenKey('u', 'Corrupted Hunllef')).toBe(killSeenKey('u', 'Corrupted Gauntlet')); // one count for both messages
    expect(killLabel('kill:Corrupted Gauntlet')).toBe('Corrupted Gauntlet completions');
  });
});
