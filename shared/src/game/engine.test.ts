import { describe, expect, it } from 'vitest';
import { applyDrop, availableMoves, initialState, isMultiBoss, lineScores, move, normalizeState, petGot, requirementMet, requirementProgress, requirementScore, STATE_VERSION, taskBosses, taskComplete, taskWants, teleport, useKey } from './engine.js';
import { teleportBoard, tinyBoard } from './fixtures.js';
import { SPECIAL_KINDS, type TeamState } from './types.js';

const board = tinyBoard();
const ok = (r: { ok: boolean; state?: TeamState; reason?: string }): TeamState => {
  if (!r.ok) throw new Error(r.reason);
  return r.state!;
};

describe('movement', () => {
  it('starts at the entrance, free to move (no task there)', () => {
    const s = initialState(board);
    expect(s.currentRoom).toBe('start');
    expect(s.currentRoomDone).toBe(true);
    expect(availableMoves(board, s)).toEqual([{ to: 'a' }]);
  });

  it('moves exactly one adjacent room by choice', () => {
    const s = ok(move(board, initialState(board), 'a'));
    expect(s.currentRoom).toBe('a');
    expect(s.visited).toEqual(['start', 'a']);
    expect(move(board, initialState(board), 'boss1')).toMatchObject({ ok: false });
  });

  it('cannot leave a room until its task is complete', () => {
    const s = ok(move(board, initialState(board), 'a'));
    expect(s.currentRoomDone).toBe(false);
    expect(availableMoves(board, s).every((o) => o.blocked === 'task-incomplete')).toBe(true);
    expect(move(board, s, 'chest')).toEqual({ ok: false, reason: 'task-incomplete' });
  });

  it('completing the task unlocks movement and resets progress on the next move', () => {
    let s = ok(move(board, initialState(board), 'a'));
    expect(applyDrop(board, s, 'Rune scimitar')).toMatchObject({ ok: false });
    s = ok(applyDrop(board, s, 'goblin MAIL'));
    expect(s.currentRoomDone).toBe(true);
    expect(applyDrop(board, s, 'Goblin mail')).toMatchObject({ ok: false, reason: 'current room already complete' });
    s = ok(move(board, s, 'chest'));
    expect(s.progress).toEqual({});
    expect(s.currentRoomDone).toBe(true); // chest rooms have no task
  });

  it('remembers completed rooms: coming back never asks for the drop again', () => {
    let s = ok(move(board, initialState(board), 'a'));
    s = ok(applyDrop(board, s, 'Goblin mail'));
    expect(s.completed).toEqual(['a']);
    s = ok(move(board, s, 'chest'));
    s = ok(move(board, s, 'a'));
    expect(s.currentRoomDone).toBe(true);
    expect(availableMoves(board, s).every((o) => !o.blocked)).toBe(true);
    expect(applyDrop(board, s, 'Goblin mail')).toMatchObject({ ok: false, reason: 'current room already complete' });
  });

  it('normalises states saved before the completed list existed', () => {
    const old = { currentRoom: 'a', currentRoomDone: true, visited: ['start', 'a'], progress: {}, inventory: {}, openedDoors: [], finished: false };
    const s = normalizeState(board, old as never);
    expect(s.completed).toEqual(['a']);
    expect(normalizeState(board, { ...old, currentRoomDone: false } as never).completed).toEqual([]);
  });

  it('upgrades states saved before the dungeon-system fields (sys-03) to the defaults, keeping what was saved', () => {
    const old = { currentRoom: 'a', currentRoomDone: true, visited: ['start', 'a'], completed: ['a'], progress: {}, inventory: { shield: 1 }, openedDoors: [], finished: false };
    const s = normalizeState(board, old as never);
    expect(s).toEqual({ ...initialState(board), ...old });
    expect(s).toMatchObject({ stateVersion: STATE_VERSION, previousRoom: null, contract: null, pendingRewards: [], ca: { roomBonus: [], halls: {}, doors: [] } });
    expect(normalizeState(board, { ...old, ca: { doors: ['x|y'] } } as never).ca).toEqual({ roomBonus: [], halls: {}, doors: ['x|y'] });
  });

  it('migrates retired backlog items on load: Steal → Thief\'s Hand, Dash and Skip dropped, Clairvoyance and unknown ids kept (sys-02)', () => {
    const old = { currentRoom: 'start', inventory: { steal: 2, 'thiefs-hand': 1, dash: 1, skip: 3, clairvoyance: 1, foo: 1, shield: 1 } };
    const s = normalizeState(board, old as never);
    expect(s.inventory).toEqual({ 'thiefs-hand': 3, clairvoyance: 1, foo: 1, shield: 1 });
    expect(normalizeState(board, s)).toEqual(s); // stable when saved and loaded again
  });

  it('drops the removed Skeleton Key on load, held or sealed in a pouch, and keeps the rest', () => {
    const old = { currentRoom: 'start', inventory: { 'skeleton-key': 1, shield: 2 }, pouched: { 'skeleton-key': 1, shield: 1 } };
    const s = normalizeState(board, old as never);
    expect(s.inventory).toEqual({ shield: 2 });
    expect(s.pouched).toEqual({ shield: 1 });
  });

  it('turns keys into runes on load (barrier-03): metal keys and the Shortcut Rune (gone 2026-10-15) → Null Shard, Bone Key → Bone Rune, Lockpick Set → Null Shard, sealed units too', () => {
    const old = { currentRoom: 'start', inventory: { 'key:bronze': 1, 'key:iron': 2, 'key:steel': 1, 'rune:shortcut': 1, 'bone-key': 1, 'lockpick-set': 2, shield: 1 }, pouched: { 'key:iron': 1, 'lockpick-set': 1 } };
    const s = normalizeState(board, old as never);
    expect(s.inventory).toEqual({ 'null-shard': 7, 'rune:bone': 1, shield: 1 });
    expect(s.pouched).toEqual({ 'null-shard': 2 });
  });

  it('remembers the previous room on every move', () => {
    const s = initialState(board);
    expect(s.previousRoom).toBeNull();
    expect(ok(move(board, s, 'a')).previousRoom).toBe('start');
  });

  it('counts multi-item requirements', () => {
    let s: TeamState = { ...initialState(board), currentRoom: 'entry2', currentRoomDone: false };
    s = ok(applyDrop(board, s, 'Big bones'));
    expect(s.currentRoomDone).toBe(false);
    s = ok(applyDrop(board, s, 'Big bones'));
    expect(s.currentRoomDone).toBe(true);
  });
});

describe('doors, keys and chests', () => {
  const atEntry2 = (): TeamState => ({ ...initialState(board), currentRoom: 'entry2', currentRoomDone: true });

  it('never passes a barrier without its rune', () => {
    const s = atEntry2();
    expect(availableMoves(board, s)).toContainEqual({ to: 'boss2', blocked: 'locked', door: 'rune:vault' });
    expect(move(board, s, 'boss2')).toEqual({ ok: false, reason: 'locked' });
    expect(useKey(board, s, 'boss2')).toEqual({ ok: false, reason: 'needs rune:vault' });
  });

  it('a key opens the door and is consumed (chests: mimic.test.ts)', () => {
    let s: TeamState = { ...initialState(board), currentRoom: 'chest', currentRoomDone: true, inventory: { 'rune:vault': 1 } };

    s = { ...s, currentRoom: 'entry2' };
    s = ok(useKey(board, s, 'boss2'));
    expect(s.inventory).toEqual({ 'rune:vault': 0 });
    expect(useKey(board, s, 'boss2')).toEqual({ ok: false, reason: 'door already open' });
    expect(availableMoves(board, s)).toContainEqual({ to: 'boss2', door: 'rune:vault' });
    s = ok(move(board, s, 'boss2'));
    expect(s.currentRoom).toBe('boss2');
  });

  it('finishing the final boss ends the run', () => {
    let s: TeamState = { ...initialState(board), currentRoom: 'boss2', currentRoomDone: false };
    s = ok(applyDrop(board, s, 'Crown'));
    expect(s.finished).toBe(true);
    expect(availableMoves(board, s).every((o) => o.blocked === 'finished')).toBe(true);
  });
});

describe('one-way tunnels', () => {
  it('can only be taken in their direction', () => {
    const b = tinyBoard();
    b.edges.push({ from: 'a', to: 'entry2', oneWay: true });
    const fromA: TeamState = { ...initialState(b), currentRoom: 'a', currentRoomDone: true };
    expect(availableMoves(b, fromA).map((o) => o.to)).toContain('entry2');
    const fromEntry2: TeamState = { ...initialState(b), currentRoom: 'entry2', currentRoomDone: true };
    expect(availableMoves(b, fromEntry2).map((o) => o.to)).not.toContain('a');
  });
});

describe('task rules', () => {
  const p = (progress: Record<string, number>) => progress;
  it('any-of sets count across items', () => {
    const t = { title: '2x Nex uniques', options: [[{ items: ['Zaryte vambraces', 'Torva full helm', 'Nihil horn'], count: 2 }]] };
    expect(taskComplete(t, p({ 'torva full helm': 1 }))).toBe(false);
    expect(taskComplete(t, p({ 'torva full helm': 1, 'nihil horn': 1 }))).toBe(true);
  });
  it('points weigh items', () => {
    const t = { title: '150p Bandos', options: [[{ items: ['Bandos chestplate', 'Bandos boots', 'Godsword shard 1'], count: 150, points: { 'Bandos chestplate': 100, 'Bandos boots': 50 } }]] };
    expect(taskComplete(t, p({ 'bandos chestplate': 1 }))).toBe(false);
    expect(taskComplete(t, p({ 'bandos chestplate': 1, 'bandos boots': 1 }))).toBe(true);
    expect(taskComplete(t, p({ 'bandos boots': 2, 'godsword shard 1': 50 }))).toBe(true); // shards count 1 each
  });
  it('alternatives: any option completes, all requirements within an option are needed', () => {
    const t = { title: 'Fang + Lightbearer, or a Shadow', options: [[{ items: ["Osmumten's fang"], count: 1 }, { items: ['Lightbearer'], count: 1 }], [{ items: ["Tumeken's shadow (uncharged)"], count: 1 }]] };
    expect(taskComplete(t, p({ "osmumten's fang": 1 }))).toBe(false);
    expect(taskComplete(t, p({ "osmumten's fang": 1, lightbearer: 1 }))).toBe(true);
    expect(taskComplete(t, p({ "tumeken's shadow (uncharged)": 1 }))).toBe(true);
  });
  it('applyDrop accepts any item a task cares about', () => {
    const b = tinyBoard();
    b.rooms.a!.task = { title: 'pair', options: [[{ items: ['Goblin mail', 'Bronze spear'], count: 2 }]] };
    let s = ok(move(b, initialState(b), 'a'));
    s = ok(applyDrop(b, s, 'Bronze spear'));
    expect(s.currentRoomDone).toBe(false);
    s = ok(applyDrop(b, s, 'goblin mail'));
    expect(s.currentRoomDone).toBe(true);
  });
});

describe('boss teleport (boss-teleport-01)', () => {
  const board = teleportBoard();
  const atTeleport = (): TeamState => {
    let s = initialState(board);
    s = ok(move(board, s, 'a'));
    s = ok(applyDrop(board, s, 'Goblin mail'));
    return ok(move(board, s, 'tp'));
  };
  it('the teleport room has no task: arriving there, the team may use it at once', () => {
    const s = atTeleport();
    expect(s.currentRoomDone).toBe(true);
    expect(availableMoves(board, s).find((o) => o.to === 'boss1')).toEqual({ to: 'boss1', teleport: true });
  });
  it('a teleport is not walked through: move() refuses it, teleport() takes the team to the boss room', () => {
    const s = atTeleport();
    expect(move(board, s, 'boss1')).toEqual({ ok: false, reason: 'use-teleport' });
    const t = ok(teleport(board, s));
    expect(t.currentRoom).toBe('boss1');
    expect(t.visited).toContain('boss1');
    expect(t.currentRoomDone).toBe(false); // the boss task waits
    expect(t.previousRoom).toBe('tp'); // set by every way of arriving, the teleport included
  });
  it('there is no way back: the boss room offers only the gate onward, and only once the boss is beaten', () => {
    const t = ok(teleport(board, atTeleport()));
    expect(availableMoves(board, t)).toEqual([{ to: 'entry2', blocked: 'task-incomplete' }]);
    expect(teleport(board, t)).toEqual({ ok: false, reason: 'no teleport here' });
    const beaten = ok(applyDrop(board, t, 'Giant key'));
    expect(availableMoves(board, beaten)).toEqual([{ to: 'entry2' }]);
  });
  it('teleport() anywhere but a teleport room fails; a finished team cannot teleport', () => {
    expect(teleport(board, initialState(board))).toEqual({ ok: false, reason: 'no teleport here' });
    expect(teleport(board, { ...atTeleport(), finished: true })).toEqual({ ok: false, reason: 'finished' });
  });
});

describe('special rooms (room-types-01)', () => {
  it('arriving in any special room leaves the team free to move on: no task of its own', () => {
    for (const kind of SPECIAL_KINDS) {
      const b = tinyBoard();
      b.rooms.chest = { ...b.rooms.chest!, kind, chest: undefined };
      const s = ok(move(b, ok(applyDrop(b, ok(move(b, initialState(b), 'a')), 'Goblin mail')), 'chest'));
      expect(s.currentRoomDone, kind).toBe(true);
      expect(s.completed, kind).not.toContain('chest');
    }
  });
});


describe('a boss pet clears its task (owner 2026-10-22)', () => {
  const vorkath = { title: 'Vorkath', options: [[{ items: ["Vorkath's head"], count: 4 }], [{ items: ['Dragonbone necklace'], count: 1 }]], pet: 'Vorki' };
  it('the pet is wanted and finishes the task on its own, whatever the options need', () => {
    expect(taskWants(vorkath, 'vorki')).toBe(true);
    expect(taskComplete(vorkath, { "vorkath's head": 2 })).toBe(false);
    expect(taskComplete(vorkath, { vorki: 1 })).toBe(true);
    expect(taskComplete({ ...vorkath, pet: undefined }, { vorki: 1 })).toBe(false);
  });
});

describe('multi-boss rooms (multi-room-02): a goal per boss, a pet finishes only its own boss', () => {
  const royal = {
    title: 'The royal court: a Kq head and 2 Dragon pickaxes',
    options: [[
      { items: ['Kq head'], count: 1, boss: 'Kalphite Queen', pet: 'Kalphite princess' },
      { items: ['Dragon pickaxe'], count: 2, boss: 'King Black Dragon', pet: 'Prince black dragon' },
    ]],
  };
  it('names its bosses in card order and counts as a multi-boss task', () => {
    expect(taskBosses(royal)).toEqual(['Kalphite Queen', 'King Black Dragon']);
    expect(isMultiBoss(royal)).toBe(true);
    expect(isMultiBoss({ title: 'Vorkath', options: [[{ items: ["Vorkath's head"], count: 4 }]] })).toBe(false);
  });
  it('wants each boss pet; a pet fills its own line, never the other boss', () => {
    expect(taskWants(royal, 'kalphite princess')).toBe(true);
    expect(taskComplete(royal, { 'kalphite princess': 1 })).toBe(false);
    expect(requirementProgress(royal.options[0]![0]!, { 'kalphite princess': 1 })).toBe(1);
    expect(requirementProgress(royal.options[0]![1]!, { 'kalphite princess': 1 })).toBe(0);
    expect(taskComplete(royal, { 'kalphite princess': 1, 'dragon pickaxe': 2 })).toBe(true);
    expect(taskComplete(royal, { 'kalphite princess': 1, 'prince black dragon': 1 })).toBe(true);
  });
  it('a pet drop in the room fills its line through applyDrop', () => {
    const b = tinyBoard();
    const first = Object.values(b.rooms).find((r) => r.kind === 'task')!;
    b.rooms[first.id] = { ...first, task: royal };
    const s = { ...initialState(b), currentRoom: first.id, currentRoomDone: false };
    const after = ok(applyDrop(b, s, 'Kalphite princess'));
    expect(after.currentRoomDone).toBe(false);
    expect(ok(applyDrop(b, after, 'Prince black dragon')).currentRoomDone).toBe(true);
  });
});

describe('task pool requirements (task-pool-02)', () => {
  it('a drop two lines of one option share counts for one of them, the one missing the most', () => {
    const group = [
      { items: ["Executioner's axe head", 'Virtus mask'], count: 1, boss: 'Vardorvis' },
      { items: ['Eye of the Duke', 'Virtus mask'], count: 1, boss: 'Duke Sucellus' },
    ];
    expect(lineScores(group, { 'virtus mask': 1 })).toEqual([1, 0]);
    expect(lineScores(group, { 'virtus mask': 2 })).toEqual([1, 1]);
    expect(lineScores(group, { "executioner's axe head": 1, 'virtus mask': 1 })).toEqual([1, 1]); // the mask goes where it is missing
    const task = { title: 'DT2', options: [group] };
    expect(taskComplete(task, { 'virtus mask': 1 })).toBe(false);
    expect(taskComplete(task, { 'virtus mask': 2 })).toBe(true);
  });
  it('counts DIFFERENT items for a distinct line', () => {
    const r = { items: ['A', 'B', 'C'], count: 2, distinct: true };
    expect(requirementScore(r, { a: 3 })).toBe(1);
    expect(requirementMet(r, { a: 1, c: 1 })).toBe(true);
  });
  it('credits each boss once for "a unique from N different bosses", a shared item to one boss', () => {
    const r = { items: ['Ultor vestige', 'Magus vestige', 'Virtus mask'], count: 2, sources: { Vardorvis: ['Ultor vestige', 'Virtus mask'], Duke: ['Magus vestige', 'Virtus mask'] } };
    expect(requirementScore(r, { 'virtus mask': 1 })).toBe(1);
    expect(requirementScore(r, { 'ultor vestige': 2 })).toBe(1);
    expect(requirementScore(r, { 'ultor vestige': 1, 'virtus mask': 1 })).toBe(2);
    expect(requirementScore(r, { 'virtus mask': 2 })).toBe(2);
  });
  it("any member's pet finishes a family task", () => {
    const task = { title: 'Raids', options: [[{ items: ['Twisted bow'], count: 1 }]], pets: ['Olmlet', "Lil' Zik"] };
    expect(taskWants(task, "Lil' Zik")).toBe(true);
    expect(taskComplete(task, { "lil' zik": 1 })).toBe(true);
    expect(petGot(task, {})).toBe(false);
  });
});
