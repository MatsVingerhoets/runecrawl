import { describe, expect, it } from 'vitest';
import { DEFAULT_RULES, inShape, simpleTask, validateBoard, type Edge, type Room } from '@runecrawl/shared';
import { gridBoard, gridLabyrinth, TELEPORT_FAR_SHARE, type GridRules, type GridSpec } from './grid.js';

const L = ['####....', '####....', '####....', '####....', '########', '########', '########', '########'];
const U = ['###..###', '###..###', '###..###', '###..###', '########', '########', '########'];
const spec = (over: Partial<GridSpec>): GridSpec => ({
  id: 'lab', name: 'Lab', cols: 8, rows: 8, seed: 1, loops: 5, tasks: [simpleTask('Rats: Bones', 'Bones')], chests: [['null-shard'], ['shield']],
  boss: { name: 'Boss', task: simpleTask('Boss: Bones', 'Bones') }, ...over,
});

describe('shaped grid labyrinths (board-layouts-01)', () => {
  for (const [name, mask, rows] of [['L', L, 8], ['U', U, 7]] as const) {
    it(`${name}: every room lies on the shape, every shape position has a room, the board validates (many seeds)`, () => {
      for (let seed = 1; seed <= 40; seed++) {
        const s = spec({ mask: [...mask], rows, seed });
        const { labyrinth, rooms } = gridLabyrinth(s);
        const cells = rooms.filter((r) => r.kind !== 'boss');
        expect(cells.every((r) => inShape(labyrinth.grid!, r.x!, r.y!))).toBe(true);
        expect(cells.length).toBe(mask.join('').split('#').length - 1);
        expect(validateBoard(gridBoard('b', 'B', [s]))).toEqual({ ok: true, problems: [] });
      }
    });
  }
  it('rejects a shape without the start, or one that falls apart', () => {
    expect(() => gridLabyrinth(spec({ mask: ['.#######', ...L.slice(1)] }))).toThrow(/start/);
    expect(() => gridLabyrinth(spec({ mask: ['####....', '####....', '........', '########', '########', '########', '########', '########'] }))).toThrow(/not connected/);
  });
  it('starts in any corner: the entrance is there and every room is reachable from it', () => {
    for (const start of [{ x: 7, y: 0 }, { x: 0, y: 7 }, { x: 7, y: 7 }]) {
      const s = spec({ start });
      const { labyrinth, rooms } = gridLabyrinth(s);
      const entry = rooms.find((r) => r.id === labyrinth.entry)!;
      expect([entry.kind, entry.x, entry.y]).toEqual(['start', start.x, start.y]);
      expect(rooms.filter((r) => r.kind === 'start')).toHaveLength(1);
      expect(validateBoard(gridBoard('b', 'B', [s]))).toEqual({ ok: true, problems: [] });
    }
  });
  it('without a mask it is the full rectangle, unchanged', () => {
    const { labyrinth, rooms } = gridLabyrinth(spec({ cols: 7, rows: 7 }));
    expect(labyrinth.grid).toEqual({ cols: 7, rows: 7 });
    expect(rooms.length).toBe(50);
  });
});

describe('boss teleport placement (boss-teleport-02)', () => {
  const walk = (rooms: { id: string }[], edges: { from: string; to: string; door?: unknown; teleport?: boolean }[], from: string) => {
    const d = new Map([[from, 0]]);
    const q = [from];
    while (q.length) {
      const c = q.shift()!;
      for (const e of edges) {
        if (e.door || e.teleport) continue;
        const n = e.from === c ? e.to : e.to === c ? e.from : null;
        if (n && !d.has(n)) { d.set(n, d.get(c)! + 1); q.push(n); }
      }
    }
    return d;
  };
  it('one teleport room per labyrinth, in the farthest ~25 % by walking distance without keys; its teleport is the only way to the boss (many seeds, any corner)', () => {
    const rows = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const start = [{ x: 0, y: 0 }, { x: 7, y: 0 }, { x: 0, y: 7 }, { x: 7, y: 7 }][seed % 4]!;
      const { labyrinth, rooms, edges } = gridLabyrinth(spec({ seed, start }));
      const tps = rooms.filter((r) => r.kind === 'teleport');
      expect(tps).toHaveLength(1);
      const dist = walk(rooms, edges, labyrinth.entry);
      const cells = [...dist.values()].sort((a, b) => b - a);
      const cutoff = cells[Math.round(cells.length * TELEPORT_FAR_SHARE) - 1]!;
      expect(dist.get(tps[0]!.id)).toBeGreaterThanOrEqual(cutoff);
      expect(edges.filter((e) => e.to === labyrinth.boss || e.from === labyrinth.boss)).toEqual([{ from: tps[0]!.id, to: labyrinth.boss, teleport: true }]);
      rows.add(tps[0]!.y);
    }
    expect(rows.size).toBeGreaterThan(3); // not always the same spot
  });
});

describe('room-type distribution (room-types-02, crypt-05)', () => {
  const rules = DEFAULT_RULES;
  const shapes: [string, Partial<GridSpec>][] = [
    ['7×7', { cols: 7, rows: 7 }],
    ['6×8', { cols: 6, rows: 8, start: { x: 0, y: 7 } }],
    ['10×5', { cols: 10, rows: 5, start: { x: 9, y: 0 } }],
    ['L', { mask: [...L], rows: 8 }],
  ];
  const ruled = (over: Partial<GridSpec>, r: GridRules = rules): GridSpec => spec({ loops: 6, ...over, rules: r, crypt: true });
  const kinds = (rooms: Room[]) => rooms.filter((r) => r.kind !== 'boss');
  const count = (rooms: Room[], kind: string) => rooms.filter((r) => r.kind === kind).length;
  const gate = (edges: Edge[], id: string) => edges.filter((e) => e.from === id || e.to === id);

  for (const [name, shape] of shapes) {
    it(`${name}: 500 seeds validate, keep the bounds, and wall vaults and crypts off behind one door`, () => {
      for (let seed = 1; seed <= 500; seed++) {
        const s = ruled({ ...shape, seed });
        const { rooms, edges } = gridLabyrinth(s);
        const cells = kinds(rooms);
        const n = cells.length;
        const v = validateBoard(gridBoard('b', 'B', [s]));
        expect(v, `seed ${seed}`).toEqual({ ok: true, problems: [] });
        expect(count(cells, 'task')).toBeGreaterThanOrEqual(Math.ceil(rules.rooms.monsterMinShare * n));
        expect(count(cells, 'chest')).toBeLessThanOrEqual(Math.max(s.chests.length, Math.round((rules.rooms.chests[1] * n) / 49)));
        expect(count(cells, 'ancient-portal') % 2).toBe(0); // portal-links-01: linked pairs, placed outside the pool
        expect(count(cells, 'ancient-portal')).toBeLessThanOrEqual(2 * rules.rooms.portalPairs);
        for (const [kind, { max }] of Object.entries(rules.rooms.specialPool)) if (kind !== 'ancient-portal') expect(count(cells, kind)).toBeLessThanOrEqual(max);
        expect(count(cells, 'crypt'), `seed ${seed}`).toBe(1);
        for (const r of cells.filter((x) => x.kind === 'vault' || x.kind === 'crypt')) {
          const g = gate(edges, r.id);
          expect(g).toHaveLength(1);
          expect(g[0]!.door?.key).toBe(r.kind === 'crypt' ? 'rune:bone' : 'rune:vault');
        }
        for (const r of cells.filter((x) => x.kind === 'crypt')) expect(rules.crypt.taskPool).toContainEqual(r.crypt!.task); // crypt-04
      }
    }, 60_000);
  }

  it('is deterministic per seed + rules, and keeps the maze stream: the teleport is where it was without rules', () => {
    for (let seed = 1; seed <= 50; seed++) {
      expect(gridLabyrinth(ruled({ seed }))).toEqual(gridLabyrinth(ruled({ seed })));
      const tp = (s: GridSpec) => gridLabyrinth(s).rooms.find((r) => r.kind === 'teleport')!.id;
      expect(tp(ruled({ seed }))).toBe(tp(spec({ seed, loops: 6 })));
    }
  });

  it('a pool of only anvils gives at most its max of anvils; another pool without vaults changes only the kinds', () => {
    const only = (kind: string): GridRules => ({ ...rules, rooms: { ...rules.rooms, specialPool: Object.fromEntries(Object.entries(rules.rooms.specialPool).map(([k, v]) => [k, { ...v, weight: k === kind ? 1 : 0 }])) as GridRules['rooms']['specialPool'] } });
    for (let seed = 1; seed <= 50; seed++) {
      const a = gridLabyrinth(ruled({ seed }, only('anvil')));
      const kindsA = kinds(a.rooms).map((r) => r.kind);
      expect(kindsA.filter((k) => !['start', 'teleport', 'task', 'chest', 'trial', 'hall', 'crypt', 'ancient-portal'].includes(k)).every((k) => k === 'anvil')).toBe(true);
      expect(count(a.rooms, 'anvil')).toBeLessThanOrEqual(rules.rooms.specialPool.anvil.max);
      const b = gridLabyrinth(ruled({ seed }, only('joker')));
      expect(b.edges).toEqual(a.edges);
    }
  });

  it('hall: ca.hall.perBoard halls over the board (owner: at least 2 over the 3), at most one per labyrinth, never cutting the keyless way (validator)', () => {
    const counts = new Set<number>();
    for (let seed = 1; seed <= 100; seed++) {
      const specs = shapes.slice(0, 3).map(([, shape], i) => spec({ loops: 6, ...shape, id: `l${i}`, seed: seed * 7 + i }));
      const board = gridBoard('b', 'B', specs, rules);
      const halls = Object.values(board.rooms).filter((r) => r.kind === 'hall');
      counts.add(halls.length);
      expect(halls.length).toBeGreaterThanOrEqual(2);
      expect(halls.length).toBeLessThanOrEqual(3);
      expect(new Set(halls.map((r) => r.labyrinth)).size).toBe(halls.length);
      for (const h of halls) { // ca-06: a dead end offering the three difficulties (the CA is drawn when a team picks)
        expect(board.edges.filter((e) => e.from === h.id || e.to === h.id)).toHaveLength(1);
        expect(h.hall).toEqual({ slots: ['hard', 'extreme', 'prestige'] });
      }
      expect(validateBoard(board)).toEqual({ ok: true, problems: [] });
    }
    expect(counts).toEqual(new Set([2, 3])); // both ends of the [2, 3] default happen
    expect(gridBoard('b', 'B', [spec({ seed: 4 })], { ...rules, ca: { ...rules.ca, hall: { ...rules.ca.hall, perBoard: [0, 0] } } }).rooms).not.toContainEqual(expect.objectContaining({ kind: 'hall' }));
    expect(count(gridLabyrinth(ruled({ seed: 5 })).rooms, 'hall')).toBe(0); // a lone labyrinth without `hall` gets none
    expect(count(gridLabyrinth(ruled({ seed: 5, hall: true })).rooms, 'hall')).toBe(1);
    // no enabled prestige Hall CA: no Hall at all, never a partial one
    const noPrestige = { ...rules, ca: { ...rules.ca, disabled: ['showboating', 'its-dark-down-here'] } };
    expect(count(gridLabyrinth(ruled({ seed: 5, hall: true }, noPrestige)).rooms, 'hall')).toBe(0);
  }, 30_000);

  it('mimics: about rooms.mimicChance of the chests without a key; none with mimicChance 0; never a key chest', () => {
    let chests = 0;
    let mimics = 0;
    const none = { ...rules, rooms: { ...rules.rooms, mimicChance: 0 } };
    for (let seed = 1; seed <= 500; seed++) {
      for (const r of gridLabyrinth(ruled({ seed })).rooms.filter((x) => x.chest)) {
        const hasKey = r.chest!.contents.some((c) => c.startsWith('key:'));
        if (hasKey) expect(r.chest!.mimic).toBeUndefined();
        else {
          chests++;
          if (r.chest!.mimic) mimics++;
        }
      }
      if (seed <= 100) expect(gridLabyrinth(ruled({ seed }, none)).rooms.some((r) => r.chest?.mimic)).toBe(false);
    }
    expect(Math.abs(mimics / chests - rules.rooms.mimicChance)).toBeLessThan(0.05);
  }, 60_000);

  it('no crypt without the flag, and none in a labyrinth past crypt.relics on a board', () => {
    expect(count(gridLabyrinth({ ...ruled({}), crypt: false }).rooms, 'crypt')).toBe(0);
    const board = gridBoard('b', 'B', [spec({ id: 'a' }), spec({ id: 'b', seed: 2 }), spec({ id: 'c', seed: 3 })], rules);
    expect(['a', 'b', 'c'].map((l) => Object.values(board.rooms).filter((r) => r.labyrinth === l && r.kind === 'crypt').length)).toEqual([1, 1, 0]);
  });

  it('the validator refuses a labyrinth where Monster Rooms are not the majority, or a crypt on the only way to the teleport', () => {
    const board = (cols: number) => gridBoard('b', 'B', [spec({ cols, rows: 1, loops: 0, chests: [] })]);
    const cryptAt = (b: ReturnType<typeof board>, id: string) => {
      const flip = structuredClone(b);
      flip.rooms[id] = { ...flip.rooms[id]!, kind: 'crypt', task: undefined, crypt: { task: simpleTask('Crypt: x', 'Bones') } };
      return validateBoard(flip).problems.join('\n');
    };
    expect(cryptAt(board(3), 'lab-0-1')).toMatch(/not the majority/);
    expect(cryptAt(board(9), 'lab-0-4')).toMatch(/without keys or passing a vault, crypt or hall/);
  });
});

describe('Monster-room CA bonuses (ca-04)', () => {
  const cgTask = { ...simpleTask('Corrupted Gauntlet: 7 Crystal shard', 'Crystal shard', 7), activity: 'corrupted-gauntlet' };
  const tasks = [simpleTask('Rats: Bones', 'Bones'), cgTask];
  const withBonus = (chance: number, max: number): GridRules => ({ ...DEFAULT_RULES, ca: { ...DEFAULT_RULES.ca, monsterBonusChance: chance, monsterBonusMaxPerLabyrinth: max } });
  const shapes = [[7, 7], [6, 8], [10, 5]] as const;

  it('only on Monster Rooms of a CA activity, at most the max per labyrinth, at the chance on average (200 seeds per shape)', () => {
    const rules = withBonus(DEFAULT_RULES.ca.monsterBonusChance, 1000);
    for (const [cols, rows] of shapes) {
      let eligible = 0, bonus = 0;
      for (let seed = 1; seed <= 200; seed++) {
        const rooms = gridLabyrinth(spec({ cols, rows, seed, tasks, loops: 6, rules, crypt: false })).rooms;
        for (const r of rooms) {
          if (r.caBonus) {
            expect(r.kind).toBe('task');
            expect(r.task?.activity).toBe('corrupted-gauntlet');
            expect(['corrupted-gauntlet-speed-runner', 'egniol-diet-ii', 'wolf-puncher-ii']).toContain(r.caBonus.caId);
          }
          if (r.kind === 'task' && r.task?.activity) eligible++;
          if (r.caBonus) bonus++;
        }
        const capped = gridLabyrinth(spec({ cols, rows, seed, tasks, loops: 6, rules: withBonus(0.5, 3), crypt: false })).rooms;
        expect(capped.filter((r) => r.caBonus).length).toBeLessThanOrEqual(3);
      }
      expect(Math.abs(bonus / eligible - DEFAULT_RULES.ca.monsterBonusChance)).toBeLessThan(0.03);
    }
  }, 60_000);

  it('same seed, same bonus rooms; chance 0 or the CA switched off → none; the board validates', () => {
    const at = (rules: GridRules) => gridLabyrinth(spec({ seed: 7, tasks, loops: 6, rules, crypt: false })).rooms.filter((r) => r.caBonus).map((r) => r.id);
    const on = withBonus(0.5, 3);
    expect(at(on).length).toBeGreaterThan(0);
    expect(at(on)).toEqual(at(on));
    expect(at(withBonus(0, 3))).toEqual([]);
    expect(at({ ...on, ca: { ...on.ca, disabled: ['corrupted-gauntlet-speed-runner', 'egniol-diet-ii', 'wolf-puncher-ii'] } })).toEqual([]);
    // the bonus draw has its own stream: the maze, kinds and tasks are what the seed gave without it
    const plain = gridLabyrinth(spec({ seed: 7, tasks, loops: 6, rules: withBonus(0, 3), crypt: false })).rooms.map((r) => [r.id, r.kind, r.task?.title]);
    expect(gridLabyrinth(spec({ seed: 7, tasks, loops: 6, rules: on, crypt: false })).rooms.map((r) => [r.id, r.kind, r.task?.title])).toEqual(plain);
    expect(validateBoard(gridBoard('b', 'B', [spec({ seed: 7, tasks, loops: 6 })], on))).toEqual({ ok: true, problems: [] });
  });
});

describe('the board task draw (task-pool-02)', () => {
  const pool = (n: number) => Array.from({ length: n }, (_, i) => simpleTask(`Task ${i}`, `Item ${i}`));
  const rooms = (b: ReturnType<typeof gridBoard>) => Object.values(b.rooms).filter((r) => r.kind === 'task');
  const specs = (seed: number) => [spec({ id: 'a', seed, tasks: [] }), spec({ id: 'b', seed: seed + 1, tasks: [] })];
  it('uses every task once before any repeats, seeded (same seeds → same draw)', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const n = rooms(gridBoard('b', 'B', specs(seed), undefined, pool(1))).length;
      const p = pool(Math.ceil(n * 0.7)), b = gridBoard('b', 'B', specs(seed), undefined, p), rs = rooms(b); // 30 % repeats
      expect(rs.length).toBeGreaterThan(p.length);
      const counts = p.map((t) => rs.filter((r) => r.task === t).length);
      expect(Math.min(...counts)).toBe(1);
      expect(Math.max(...counts)).toBe(2);
      expect(rs.every((r) => r.name === r.task!.title)).toBe(true);
      expect(rooms(gridBoard('b', 'B', specs(seed), undefined, p)).map((r) => r.task!.title)).toEqual(rs.map((r) => r.task!.title));
    }
  });
  it('puts a repeat in another labyrinth while it can, else as far as it can from the first copy', () => {
    for (let seed = 1; seed <= 10; seed++) {
      // 2 × ~60 rooms, a pool of 80 %: ~24 repeats, and each has a first copy in the other labyrinth to pick
      const n = rooms(gridBoard('b', 'B', specs(seed), undefined, pool(1))).length;
      const p = pool(Math.ceil(n * 0.8)), b = gridBoard('b', 'B', specs(seed), undefined, p), rs = rooms(b);
      const pairs = p.map((t) => rs.filter((r) => r.task === t)).filter((x) => x.length === 2);
      expect(pairs.length).toBeGreaterThan(10);
      expect(pairs.every(([x, y]) => x!.labyrinth !== y!.labyrinth)).toBe(true);
    }
    // one labyrinth, a pool of 30 for ~60 rooms: the repeats sit far from their first copies (never closer than 4 rooms' walk)
    const one = gridBoard('b', 'B', [spec({ id: 'a', seed: 3, tasks: [] })], undefined, pool(30)), rs = rooms(one);
    const dist = (a: Room, z: Room) => {
      const d = new Map([[a.id, 0]]);
      for (const q = [a.id]; q.length; ) { const at = q.shift()!; for (const e of one.edges) { const n = e.from === at ? e.to : e.to === at ? e.from : undefined; if (n && !d.has(n)) { d.set(n, d.get(at)! + 1); q.push(n); } } }
      return d.get(z.id)!;
    };
    const gaps = pool(30).map((_, i) => rs.filter((r) => r.task!.title === `Task ${i}`)).filter((x) => x.length === 2).map(([x, y]) => dist(x!, y!)).sort((a, b) => a - b);
    expect(gaps.length).toBeGreaterThan(10);
    expect(gaps[0]!).toBeGreaterThanOrEqual(4);
  });
});
