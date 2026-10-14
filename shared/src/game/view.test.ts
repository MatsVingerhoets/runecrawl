import { describe, expect, it } from 'vitest';
import { initialState, move } from './engine.js';
import { teleportBoard, tinyBoard } from './fixtures.js';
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
    expect(json).not.toContain('rune:shortcut');
    expect(json).not.toContain('contents');
    expect(json).not.toContain('entry2');
    expect(json).not.toContain('boss2');
    expect(JSON.parse(json).rooms.find((r: { id: string }) => r.id === 'chest').chest).toEqual({ emptied: false });
  });

  it('reports doors as locked/open for this team and includes available moves', () => {
    const s: TeamState = { ...initialState(board), currentRoom: 'entry2', currentRoomDone: true, visited: ['start', 'a', 'boss1', 'entry2'] };
    const v = buildTeamView(board, s, []);
    expect(v.edges.find((e) => e.door)?.door).toEqual({ key: 'rune:shortcut', open: false });
    expect(v.state.moves).toContainEqual({ to: 'boss2', blocked: 'locked', door: 'rune:shortcut' });
    expect(v.state.moves).toContainEqual({ to: 'b' });
    const opened = buildTeamView(board, { ...s, openedDoors: ['boss2|entry2'] }, ['chest']);
    expect(opened.edges.find((e) => e.door)?.door?.open).toBe(true);
    expect(opened.rooms.find((r) => r.id === 'chest')?.chest?.emptied).toBe(true);
  });
});

describe('fog of war view: boss teleport (boss-teleport-01)', () => {
  const board = teleportBoard();
  const at = (room: string, visited: string[]): TeamState => ({ ...initialState(board), currentRoom: room, currentRoomDone: true, visited });
  it('in the teleport room: the room shows its portal, the move is a teleport, the boss room stays unknown', () => {
    const v = buildTeamView(board, at('tp', ['start', 'a', 'tp']), []);
    expect(v.rooms.find((r) => r.id === 'tp')!.portal).toBe(true);
    expect(v.state.moves.find((m) => m.to === 'boss1')).toEqual({ to: 'boss1', teleport: true });
    expect(v.rooms.some((r) => r.id === 'boss1')).toBe(false);
    expect(v.edges.some((e) => e.teleport)).toBe(false);
  });
  it('after teleporting the boss room is known and the teleport edge is sent', () => {
    const v = buildTeamView(board, at('boss1', ['start', 'a', 'tp', 'boss1']), []);
    expect(v.rooms.some((r) => r.id === 'boss1')).toBe(true);
    expect(v.edges.find((e) => e.teleport)).toEqual({ from: 'tp', to: 'boss1', teleport: true });
  });
});

describe('fog of war view: boss exit door (boss-exit-door)', () => {
  const board = teleportBoard();
  it('the boss room door is sealed until this team has beaten the boss, then open (also after a reload)', () => {
    const inBoss: TeamState = { ...initialState(board), currentRoom: 'boss1', currentRoomDone: false, visited: ['start', 'a', 'tp', 'boss1'] };
    expect(buildTeamView(board, inBoss, []).rooms.find((r) => r.id === 'boss1')!.exitDoor).toBe('sealed');
    const beaten = { ...inBoss, currentRoomDone: true, completed: ['boss1'] };
    expect(buildTeamView(board, beaten, []).rooms.find((r) => r.id === 'boss1')!.exitDoor).toBe('open');
  });
});

describe('task modifiers in the view (sys-08)', () => {
  it('shows the effective task with the base and the sources for the own team only; an untouched room carries no base', () => {
    const s1 = (move(board, initialState(board), 'a') as { state: TeamState }).state;
    const cursed: TeamState = { ...s1, taskModifiers: [{ id: 'c1', target: { room: 'a' }, delta: 1, source: 'curse-of-burden' }] };
    const v = buildTeamView(board, cursed, []);
    const a = v.rooms.find((r) => r.id === 'a')!;
    expect(a.task!.options[0]![0]!.count).toBe(2);
    expect(a.taskBase!.options[0]![0]!.count).toBe(1);
    expect(a.taskModifiers).toEqual([{ source: 'curse-of-burden', delta: 1 }]);
    const plain = buildTeamView(board, s1, []).rooms.find((r) => r.id === 'a')!;
    expect(plain.task!.options[0]![0]!.count).toBe(1);
    expect(plain.taskBase).toBeUndefined();
    expect(plain.taskModifiers).toBeUndefined();
  });
});

describe("Tomb-Seer's Eye (crypt-02)", () => {
  const seer = (s: TeamState): TeamState => ({ ...s, relics: ['tomb-seers-eye'] });
  it('adds the ring one step beyond the fog, kind only: no name, task or chest contents; only the passage in from the fog', () => {
    const s1 = (move(board, initialState(board), 'a') as { state: TeamState }).state; // fog: start, a, boss1, chest
    expect(buildTeamView(board, s1, []).rooms.map((r) => r.id)).not.toContain('entry2');
    const v = buildTeamView(board, seer(s1), []);
    expect(v.rooms.find((r) => r.id === 'entry2')).toEqual({ id: 'entry2', labyrinth: 'L2', kind: 'task', name: '', x: 3, y: 0, visited: false, intel: { kind: true } });
    // the passage boss1 → entry2 shows (owner option B); entry2's own exits (to b, the door to boss2) do not
    expect(v.edges.filter((e) => e.from === 'entry2' || e.to === 'entry2')).toEqual([{ from: 'boss1', to: 'entry2' }]);
    expect(buildTeamView(board, s1, []).edges.some((e) => e.to === 'entry2')).toBe(false);
    expect(JSON.stringify(v)).not.toContain('Big bones');
    // from the entrance: the chest room two steps out shows it is a chest, never whether it was emptied
    const chest = buildTeamView(board, seer(initialState(board)), []).rooms.find((r) => r.id === 'chest');
    expect(chest).toMatchObject({ kind: 'chest', name: '', intel: { kind: true } });
    expect(chest?.chest).toBeUndefined();
  });
  it('fog rooms stay as they are, stored intel keeps its extra layers, and a teleport is never seen through', () => {
    const s0 = seer(initialState(board));
    expect(buildTeamView(board, s0, []).rooms.find((r) => r.id === 'a')?.intel).toBeUndefined();
    const withExits = buildTeamView(board, { ...s0, intel: { boss1: { exits: true } } }, []).rooms.find((r) => r.id === 'boss1');
    expect(withExits?.intel).toEqual({ kind: true, exits: true });
    const tb = teleportBoard();
    const atTp: TeamState = { ...seer(initialState(tb)), currentRoom: 'a', visited: ['start', 'a'] }; // fog: start, a, tp
    expect(buildTeamView(tb, atTp, []).rooms.map((r) => r.id)).not.toContain('boss1');
  });
});

describe('special rooms in the view (room-types-01)', () => {
  const trialBoard = () => {
    const b = tinyBoard();
    b.rooms.chest = { ...b.rooms.chest!, chest: { contents: ['shield'], mimic: true } };
    b.rooms.b = { ...b.rooms.b!, kind: 'trial', task: undefined, trial: { task: { title: 'Trial', options: [[{ items: ['Rope'], count: 3 }]] } } };
    return b;
  };
  it('never sends the mimic flag, not even with revealAll', () => {
    const b = trialBoard();
    const s: TeamState = { ...initialState(b), currentRoom: 'chest', visited: ['start', 'a', 'chest'] };
    for (const all of [false, true]) expect(JSON.stringify(buildTeamView(b, s, [], all))).not.toContain('mimic');
  });
  it('a special room shows its kind in the fog; its payload (trial challenge) with content; kind-only intel shows no payload', () => {
    const b = trialBoard();
    const far = buildTeamView(b, initialState(b), []);
    expect(far.rooms.find((r) => r.id === 'b')).toBeUndefined(); // two labyrinths away
    const kindOnly = buildTeamView(b, { ...initialState(b), intel: { b: { kind: true } } }, []).rooms.find((r) => r.id === 'b');
    expect(kindOnly).toMatchObject({ kind: 'trial', name: '' });
    expect(kindOnly?.trial).toBeUndefined();
    const content = buildTeamView(b, { ...initialState(b), intel: { b: { content: true } } }, []).rooms.find((r) => r.id === 'b');
    expect(content).toMatchObject({ kind: 'trial', trial: { task: { title: 'Trial' } } });
    const near: TeamState = { ...initialState(b), currentRoom: 'entry2', visited: ['start', 'a', 'boss1', 'entry2'] };
    expect(buildTeamView(b, near, []).rooms.find((r) => r.id === 'b')).toMatchObject({ kind: 'trial', visited: false, trial: { task: { title: 'Trial' } } });
  });
});

