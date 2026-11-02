import { describe, expect, it } from 'vitest';
import { teleportBoard, tinyBoard } from './fixtures.js';
import { simpleTask } from './engine.js';
import { validateBoard } from './validate.js';
import type { DungeonTier } from './rules.js';
import type { Board, Room } from './types.js';

describe('validateBoard', () => {
  it('accepts the tiny board', () => {
    expect(validateBoard(tinyBoard())).toEqual({ ok: true, problems: [] });
  });

  it('a CA bonus sits on a Monster Room of its CA activity only (ca-04)', () => {
    const b = tinyBoard();
    b.rooms.a = { ...b.rooms.a!, task: { ...b.rooms.a!.task!, activity: 'corrupted-gauntlet' }, caBonus: { caId: 'corrupted-gauntlet-speed-runner' } };
    expect(validateBoard(b).problems).toEqual([]);
    b.rooms.b = { ...b.rooms.b!, caBonus: { caId: 'corrupted-gauntlet-speed-runner' } }; // no activity on its task
    b.rooms.chest = { ...b.rooms.chest!, caBonus: { caId: 'nope' } };
    expect(validateBoard(b).problems).toEqual(['room chest has an unknown CA bonus nope', 'room b: CA bonus corrupted-gauntlet-speed-runner needs a Monster Room of corrupted-gauntlet']);
  });

  it('rejects a locked door that is the only way forward', () => {
    const b = tinyBoard();
    b.edges = b.edges.filter((e) => !(e.from === 'entry2' && e.to === 'b')); // now only the locked shortcut leads on
    const r = validateBoard(b);
    expect(r.ok).toBe(false);
    expect(r.problems.join('\n')).toMatch(/soft-lock: from entry2/);
  });

  it('rejects a one-way tunnel into a dead end', () => {
    const b = tinyBoard();
    b.rooms.pit = { id: 'pit', labyrinth: 'L2', kind: 'task', name: 'Pit', x: 4, y: 1, task: { title: 'x', options: [[{ items: ['Rope'], count: 1 }]] } };
    b.edges.push({ from: 'b', to: 'pit', oneWay: true });
    const r = validateBoard(b);
    expect(r.ok).toBe(false);
    expect(r.problems.join('\n')).toMatch(/soft-lock: from pit/);
  });

  it('rejects unreachable rooms', () => {
    const b = tinyBoard();
    b.rooms.island = { id: 'island', labyrinth: 'L1', kind: 'chest', name: 'Island', x: 9, y: 9, chest: { contents: [] } };
    b.edges.push({ from: 'island', to: 'a', oneWay: true }); // can leave it, never reach it
    expect(validateBoard(b).problems).toContain('room island is unreachable from the start');
  });

  it('requires a boss gate to the next labyrinth and one boss per labyrinth', () => {
    const b = tinyBoard();
    b.edges = b.edges.filter((e) => !(e.from === 'boss1' && e.to === 'entry2'));
    const r = validateBoard(b);
    expect(r.problems).toContain('boss boss1 has no open edge to next labyrinth entry entry2');

    const c = tinyBoard();
    c.rooms.a!.kind = 'boss';
    expect(validateBoard(c).problems).toContain('labyrinth L1 has 2 boss rooms, expected 1');
  });

  it('rejects structural mistakes', () => {
    const b = tinyBoard();
    delete b.rooms.a!.task;
    b.edges.push({ from: 'a', to: 'nowhere' });
    const r = validateBoard(b);
    expect(r.problems).toContain('room a (task) has no task');
    expect(r.problems).toContain('edge to unknown room nowhere');
  });
});

describe('validateBoard: boss teleport (boss-teleport-01)', () => {
  it('accepts a board whose boss is only reachable through its teleport', () => {
    expect(validateBoard(teleportBoard())).toEqual({ ok: true, problems: [] });
  });
  it('rejects a board whose teleport room cannot be reached (the boss then is unreachable)', () => {
    const b = teleportBoard();
    b.edges = b.edges.filter((e) => !(e.from === 'a' && e.to === 'tp'));
    expect(validateBoard(b).ok).toBe(false);
  });
  it('rejects a teleport that does not start in a teleport room or lead to its own boss', () => {
    const b = teleportBoard();
    b.edges = b.edges.map((e) => (e.teleport ? { ...e, to: 'boss2' } : e));
    expect(validateBoard(b).problems.join()).toMatch(/teleport room tp must have exactly one teleport/);
    const c = teleportBoard();
    c.edges.push({ from: 'a', to: 'boss1', teleport: true });
    expect(validateBoard(c).problems.join()).toMatch(/must start in a teleport room/);
  });
});

describe('special room kinds (room-types-01)', () => {
  const task = { title: 'x', options: [[{ items: ['Rope'], count: 1 }]] };
  /** tinyBoard plus `rooms` in L1, each a dead end hanging off room 'a' (through a door when `door`). */
  const withRooms = (rooms: Partial<Room>[], door?: string): Board => {
    const b = tinyBoard();
    rooms.forEach((r, i) => {
      const id = r.id ?? `s${i}`;
      b.rooms[id] = { id, labyrinth: 'L1', name: id, x: 1, y: 2 + i, kind: 'anvil', ...r } as Room;
      b.edges.push({ from: 'a', to: id, ...(door ? { door: { key: door } } : {}) });
    });
    return b;
  };
  const problems = (b: Board) => validateBoard(b).problems.join('\n');
  const hall = { slots: ['hard', 'extreme', 'prestige'] as DungeonTier[] };
  it('accepts every special kind without a task', () => {
    const b = withRooms([{ kind: 'anvil' }, { kind: 'joker' }, { kind: 'shrine' }, { kind: 'altar' }, { kind: 'hall', hall }, { id: 'pa', kind: 'ancient-portal', portalLink: 'pb' }, { id: 'pb', kind: 'ancient-portal', portalLink: 'pa' }]);
    expect(validateBoard(b)).toEqual({ ok: true, problems: [] });
  });
  it('rejects a task on an anvil, an unlinked or one-sided ancient portal, two halls and two crypts', () => {
    expect(problems(withRooms([{ kind: 'anvil', task }]))).toMatch(/anvil room s0 must not have a task/);
    expect(problems(withRooms([{ kind: 'ancient-portal' }]))).toMatch(/ancient portal s0 has no partner portal in L1 linking back/);
    expect(problems(withRooms([{ id: 'pa', kind: 'ancient-portal', portalLink: 'pb' }, { id: 'pb', kind: 'ancient-portal', portalLink: 'pc' }, { id: 'pc', kind: 'ancient-portal', portalLink: 'pb' }]))).toMatch(/ancient portal pa has no partner/);
    expect(problems(withRooms([{ id: 'pa', kind: 'ancient-portal', portalLink: 'pb', portalPair: 0 }, { id: 'pb', kind: 'ancient-portal', portalLink: 'pa', portalPair: 1 }]))).toMatch(/ancient portal pa has no partner/); // the two ends share a colour
    expect(problems(withRooms([{ kind: 'hall', hall }, { kind: 'hall', hall }]))).toMatch(/2 hall rooms, at most 1/);
    expect(problems(withRooms([{ kind: 'crypt', crypt: { task: simpleTask('Crypt: 8 Big bones', 'Big bones', 8) } }, { kind: 'crypt', crypt: { task: simpleTask('Crypt: 8 Big bones', 'Big bones', 8) } }], 'rune:bone'))).toMatch(/2 crypt rooms, at most 1/);
  });
  it('a hall needs three difficulties, in a dead end without a barrier (ca-06)', () => {
    expect(problems(withRooms([{ kind: 'hall', hall: { slots: ['hard'] } }]))).toMatch(/hall s0 needs three difficulties/);
    expect(problems(withRooms([{ kind: 'hall', hall: { slots: ['hard', 'easy', 'prestige'] as DungeonTier[] } }]))).toMatch(/hall s0 needs three difficulties/);
    expect(problems(withRooms([{ kind: 'hall', hall }], 'rune:vault'))).toMatch(/hall s0 must be a dead end with an open way in/);
    const twoWays = withRooms([{ kind: 'hall', hall }]);
    twoWays.edges.push({ from: 'chest', to: 's0' });
    expect(problems(twoWays)).toMatch(/hall s0 must be a dead end/);
  });
  it('a vault or crypt reached only through its door is no soft-lock: the team inside walks out the way it came', () => {
    expect(validateBoard(withRooms([{ kind: 'crypt', crypt: { task: simpleTask('Crypt: 8 Big bones', 'Big bones', 8) } }], 'rune:bone'))).toEqual({ ok: true, problems: [] });
    expect(validateBoard(withRooms([{ kind: 'vault' }], 'rune:vault'))).toEqual({ ok: true, problems: [] });
    // entered by a keyless one-way tunnel, left only through a door: still a soft-lock
    const b = withRooms([{ kind: 'vault' }], 'rune:vault');
    b.edges.push({ from: 'chest', to: 's0', oneWay: true });
    expect(problems(b)).toMatch(/soft-lock: from s0/);
  });
});

