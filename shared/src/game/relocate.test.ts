import { describe, expect, it } from 'vitest';
import { applyDrop, escapeTo, initialState, move, openDoor, randomTeleport, randomTeleportCandidates, recallTo, relocate, teleport } from './engine.js';
import { teleportBoard, tinyBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import type { Board, TeamState } from './types.js';

const board = tinyBoard();
const ok = (r: { ok: boolean; state?: TeamState; reason?: string }): TeamState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state!;
};
const inDen = () => ok(move(board, initialState(board), 'a'));

describe('previousRoom (item-03): set on every arrival', () => {
  it('walk, teleport and relocation all record where the team came from', () => {
    expect(initialState(board).previousRoom).toBeNull();
    expect(inDen().previousRoom).toBe('start');
    const tb = teleportBoard();
    let t = ok(move(tb, initialState(tb), 'a'));
    t = ok(applyDrop(tb, t, 'Goblin mail'));
    t = ok(move(tb, t, 'tp'));
    expect(ok(teleport(tb, t)).previousRoom).toBe('tp');
    expect(ok(relocate(board, inDen(), 'chest')).previousRoom).toBe('a');
  });
});

describe('relocate', () => {
  it('lands by arrival rules: progress dropped, fight abandoned, visited updated, done rooms done', () => {
    let s = inDen();
    s = { ...s, progress: { 'goblin mail': 0 }, encounter: { kind: 'mimic', room: 'a', task: board.rooms.a!.task!, progress: {} } };
    const r = ok(relocate(board, s, 'chest'));
    expect(r).toMatchObject({ currentRoom: 'chest', currentRoomDone: true, progress: {}, encounter: null, previousRoom: 'a' });
    expect(r.visited).toEqual(['start', 'a', 'chest']);
    expect(ok(relocate(board, r, 'a')).currentRoomDone).toBe(false); // the den is still not done
    expect(relocate(board, r, 'chest')).toEqual({ ok: false, reason: 'already there' });
    expect(relocate(board, r, 'nope')).toEqual({ ok: false, reason: 'no room nope' });
  });
});

describe('Smoke Bomb (item-03)', () => {
  it('returns the team to the previous room, resets progress, clears the fight, grants nothing', () => {
    let s = inDen();
    s = { ...s, progress: { 'goblin mail': 0 }, encounter: { kind: 'bait', room: 'a', task: board.rooms.a!.task!, progress: { x: 1 } }, inventory: { 'smoke-bomb': 1 } };
    const r = ok(escapeTo(board, s));
    expect(r).toMatchObject({ currentRoom: 'start', previousRoom: 'a', progress: {}, encounter: null, completed: [], inventory: { 'smoke-bomb': 1 } });
    // re-entering the den starts from zero
    expect(ok(move(board, r, 'a'))).toMatchObject({ currentRoomDone: false, progress: {} });
  });

  it('also works out of a fight in a room without a task of its own', () => {
    const chest = ok(move(board, { ...inDen(), currentRoomDone: true }, 'chest'));
    expect(escapeTo(board, chest)).toEqual({ ok: false, reason: 'nothing to escape from' });
    const fight: TeamState = { ...chest, encounter: { kind: 'mimic', room: 'chest', task: board.rooms.a!.task!, progress: {} } };
    expect(ok(escapeTo(board, fight))).toMatchObject({ currentRoom: 'a', encounter: null });
  });

  it('is refused (item kept) in the boss room, without a previous room, across labyrinths, or with nothing to escape', () => {
    const boss: TeamState = { ...inDen(), currentRoom: 'boss1', previousRoom: 'a', currentRoomDone: false };
    expect(escapeTo(board, boss)).toEqual({ ok: false, reason: 'no way back from the boss room' });
    expect(escapeTo(board, { ...inDen(), previousRoom: null })).toEqual({ ok: false, reason: 'nowhere to run back to' });
    const entry2: TeamState = { ...inDen(), currentRoom: 'entry2', previousRoom: 'boss1', currentRoomDone: false };
    expect(escapeTo(board, entry2)).toEqual({ ok: false, reason: 'the way back is sealed' });
    expect(escapeTo(board, ok(applyDrop(board, inDen(), 'Goblin mail')))).toEqual({ ok: false, reason: 'nothing to escape from' });
  });

  it('keeps an active Blood Contract', () => {
    const bound: TeamState = { ...inDen(), contract: { id: 'c', task: board.rooms.a!.task!, progress: { a: 1 }, lockedRoom: 'a', by: 'x' } };
    expect(ok(escapeTo(board, bound)).contract).toEqual(bound.contract);
  });
});

describe('Recall Stone (item-04)', () => {
  it('goes to the entrance of the labyrinth you are in, whether or not the task is done', () => {
    const l2: TeamState = { ...inDen(), currentRoom: 'b', previousRoom: 'entry2', currentRoomDone: false, progress: { skull: 0 } };
    expect(ok(recallTo(board, l2))).toMatchObject({ currentRoom: 'entry2', previousRoom: 'b', progress: {} });
    expect(ok(recallTo(board, { ...inDen(), currentRoomDone: true })).currentRoom).toBe('start');
  });

  it('is refused at the entrance and in the boss room', () => {
    expect(recallTo(board, initialState(board))).toEqual({ ok: false, reason: 'you are at the entrance already' });
    expect(recallTo(board, { ...inDen(), currentRoom: 'boss1' })).toEqual({ ok: false, reason: 'no way back from the boss room' });
  });
});

describe('Random Teleport (item-04)', () => {
  const rules = DEFAULT_RULES;
  /** L2 with a side room behind the bronze door: entry2 ─ b ─ boss2, entry2 ─[door]─ vaultish (task) */
  const withLockedSide = (): Board => {
    const b = tinyBoard();
    b.rooms.side = { id: 'side', labyrinth: 'L2', kind: 'task', name: 'Side', x: 4, y: 1, task: board.rooms.b!.task! };
    b.edges.push({ from: 'entry2', to: 'side', door: { key: 'rune:shortcut' } });
    return b;
  };

  it('offers the rooms of the current labyrinth minus the current one, excluded kinds and anything behind an unopened door', () => {
    const b = withLockedSide();
    const s: TeamState = { ...initialState(b), currentRoom: 'entry2', currentRoomDone: true, visited: ['entry2'] };
    expect(randomTeleportCandidates(b, s, rules)).toEqual(['b']); // boss2 excluded, side locked, entry2 = here
    const opened = openDoor(s, b.edges.find((e) => e.to === 'side')!);
    expect(randomTeleportCandidates(b, opened, rules)).toEqual(['b', 'side']);
    expect(randomTeleportCandidates(b, { ...s, currentRoom: 'b' }, rules)).toEqual(['entry2']);
    // the exclusion list comes from the rules
    expect(randomTeleportCandidates(b, s, { randomTeleport: { exclude: [] } })).toEqual(['b', 'boss2']);
    expect(randomTeleportCandidates(b, s, { randomTeleport: { exclude: ['task'] } })).toEqual(['boss2']);
  });

  it('never crosses a teleport edge or into another labyrinth', () => {
    const tb = teleportBoard();
    const s: TeamState = { ...initialState(tb), currentRoom: 'a', visited: ['start', 'a'] };
    expect(randomTeleportCandidates(tb, s, { randomTeleport: { exclude: [] } })).toEqual(['start', 'tp']); // boss1 only via the teleport
  });

  it('picks deterministically per seed, lands by arrival rules, and is refused with nowhere to go or from the boss room', () => {
    const b = withLockedSide();
    const s: TeamState = { ...initialState(b), currentRoom: 'entry2', currentRoomDone: true, visited: ['entry2'], openedDoors: [] };
    const opened = openDoor(s, b.edges.find((e) => e.to === 'side')!);
    const seen = new Set<string>();
    for (const v of [0, 0.2, 0.49, 0.5, 0.74, 0.99, 1]) {
      const r = ok(randomTeleport(b, opened, rules, () => v));
      expect(['b', 'side']).toContain(r.currentRoom);
      expect(r).toMatchObject({ previousRoom: 'entry2', currentRoomDone: false, progress: {} });
      seen.add(r.currentRoom);
    }
    expect([...seen].sort()).toEqual(['b', 'side']);
    expect(randomTeleport(board, initialState(board), { randomTeleport: { exclude: ['task', 'chest', 'boss'] } }, () => 0)).toEqual({ ok: false, reason: 'nowhere to teleport to' });
    expect(randomTeleport(board, { ...inDen(), currentRoom: 'boss1' }, rules, () => 0)).toEqual({ ok: false, reason: 'no way back from the boss room' });
  });
});
