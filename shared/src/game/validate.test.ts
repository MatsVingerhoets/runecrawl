import { describe, expect, it } from 'vitest';
import { teleportBoard, tinyBoard } from './fixtures.js';
import { validateBoard } from './validate.js';

describe('validateBoard', () => {
  it('accepts the tiny board', () => {
    expect(validateBoard(tinyBoard())).toEqual({ ok: true, problems: [] });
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
