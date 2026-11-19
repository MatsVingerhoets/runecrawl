import { describe, expect, it } from 'vitest';
import { initialState, move, simpleTask, taskComplete, taskWants } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { killItem, killTask } from './kills.js';
import { routeAchievement, routeProgress, trackerComplete } from './progress.js';
import { feedEntry } from './feed.js';
import type { Board, TeamState } from './types.js';
import { applyContract, CONTRACT_POOL, contractById, contractDropTask, contractMinutes, contractPool, drawContractOffer, validateContractPool, type ContractTask } from './contracts.js';
import { DEFAULT_RULES, validateRules } from './rules.js';
import { resolveEventRules } from './rewards.js';
import { seededRng } from './rng.js';

const rules = DEFAULT_RULES;
const withContract = (c: Partial<typeof rules.contract>) => ({ ...rules, contract: { ...rules.contract, ...c } });

describe('Blood Contract pool (contract-01)', () => {
  it('the built-in pool is valid under the default rules', () => expect(validateContractPool(rules)).toEqual([]));
  it('every task is about 90 minutes for a team of 4 (owner 2026-11-16)', () => {
    for (const t of CONTRACT_POOL) {
      expect(contractMinutes(t), t.id).toBeGreaterThanOrEqual(85);
      expect(contractMinutes(t), t.id).toBeLessThanOrEqual(95);
    }
  });
  it('sizes a task from its count, the wiki rate at 0.7 pace and 4 players', () => {
    expect(contractMinutes({ count: 115, kph: 27 })).toBe(91); // Zilyana: 27 listed → about 19 an hour each (owner: "around 20 … maybe even less")
    expect(contractMinutes({ count: 320, kph: 27 })).toBe(254); // the first pool's 320 kills was over 4 hours
  });
  it('each task is a kill requirement on its boss as Dink names it', () => {
    const zulrah = contractDropTask(contractById('zulrah')!);
    expect(zulrah.options).toEqual([[{ items: ['kill:Zulrah'], count: 85 }]]);
    expect(taskWants(zulrah, 'kill:zulrah')).toBe(true);
    expect(taskComplete(zulrah, { 'kill:zulrah': 84 })).toBe(false);
    expect(taskComplete(zulrah, { 'kill:zulrah': 85 })).toBe(true);
    expect(contractDropTask(contractById('barrows')!).options[0]![0]!.items).toEqual(['kill:Barrows']);
    expect(contractDropTask(contractById('corrupted-gauntlet')!).options[0]![0]!.items).toEqual(['kill:Corrupted Gauntlet']); // the LOOT source's name (owner 2026-11-19)
  });
  it('titles say what to do', () => {
    expect(contractById('zulrah')!.title).toBe('Kill Zulrah 85 times');
    expect(contractById('kq')!.title).toBe('Kill the Kalphite Queen 90 times');
    expect(contractById('barrows')!.title).toBe('Open 50 Barrows chests');
  });
  it('rejects duplicates, bad counts, sizes outside the band and prestige activities', () => {
    const base: ContractTask = { id: 'x', title: 'Kill X 84 times', activity: 'x', boss: 'X', count: 84, kph: 20 };
    const errs = (pool: ContractTask[]) => validateContractPool(withContract({ offerSize: 1 }), pool);
    expect(errs([base, { ...base, activity: 'y' }])).toContain('contract x: duplicate id');
    expect(errs([{ ...base, count: 0 }])).toContain('contract x: count must be a whole number of 1 or more');
    expect(errs([{ ...base, count: 10 }])[0]).toMatch(/contract x: \d+ min for a team is outside 75–105/);
    expect(errs([{ ...base, activity: 'fortis-colosseum' }])).toContain('contract x: fortis-colosseum is a prestige activity');
    expect(errs([{ ...base, boss: ' ' }])).toContain('contract x: needs the boss as Dink names it');
    expect(errs([{ ...base, count: 90 }])).toEqual([]); // 90 ÷ (20 × 0.7) ÷ 4 h = 96 min
  });
  it('needs enough different activities to fill one offer', () => {
    const one: ContractTask = { id: 'x', title: 't', activity: 'x', boss: 'X', count: 84, kph: 20 };
    expect(validateContractPool(rules, [one, { ...one, id: 'x2' }, { ...one, id: 'x3' }])).toContain('contract: needs 3 enabled tasks with different activities');
  });
});

describe('per-event control (rules.contract)', () => {
  it('disabled tasks leave the pool and are never drawn', () => {
    const r = withContract({ disabled: ['zulrah', 'vorkath'] });
    expect(contractPool(r).map((t) => t.id)).not.toContain('zulrah');
    for (let seed = 0; seed < 200; seed++) expect(drawContractOffer(r, seededRng('s', seed)).map((t) => t.id)).not.toEqual(expect.arrayContaining(['zulrah']));
  });
  it('an event override merges and validates through the rules loader', () => {
    expect(resolveEventRules({ contract: { disabled: ['zulrah'] } }).contract).toMatchObject({ disabled: ['zulrah'], offerSize: 3, targetMinutes: [75, 105] });
    expect(validateRules({ contract: { disabled: ['nope'] } }, { partial: true }).join()).toMatch(/contract\.disabled/);
    expect(validateRules(withContract({ targetMinutes: [30, 60] })).join()).toMatch(/contract\.targetMinutes \[30, 60\] leaves out zulrah \(91 min\)/);
    expect(validateRules(withContract({ disabled: CONTRACT_POOL.slice(2).map((t) => t.id) })).join()).toMatch(/fewer than contract\.offerSize \(3\)/);
    expect(validateRules(rules)).toEqual([]);
  });
});

describe('drawing an offer', () => {
  it('three different tasks with three different activities', () => {
    for (let seed = 0; seed < 300; seed++) {
      const offer = drawContractOffer(rules, seededRng('event', 'team', seed));
      expect(offer).toHaveLength(3);
      expect(new Set(offer.map((t) => t.activity)).size).toBe(3);
    }
  });
  it('the same seed gives the same offer; another seed another one', () => {
    const ids = (seed: number) => drawContractOffer(rules, seededRng('event', 'team', seed)).map((t) => t.id);
    expect(ids(7)).toEqual(ids(7));
    expect(new Set(Array.from({ length: 40 }, (_, k) => ids(k).join())).size).toBeGreaterThan(20);
  });
  it('every task of the pool comes up over many seeds', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 400; seed++) for (const t of drawContractOffer(rules, seededRng('x', seed))) seen.add(t.id);
    expect(seen.size).toBe(CONTRACT_POOL.length);
  });
  it('offerSize is honoured', () => expect(drawContractOffer(withContract({ offerSize: 5 }), seededRng('a'))).toHaveLength(5));
});

describe('under a Blood Contract (contract-03)', () => {
  const tiny = tinyBoard();
  const board: Board = { ...tiny, rooms: { ...tiny.rooms, a: { ...tiny.rooms.a!, task: simpleTask('Goblin mail', 'Goblin mail', 3) } } }; // a room that needs 3, so kept progress shows
  const inA = (): TeamState => { const r = move(board, initialState(board), 'a'); if (!r.ok) throw new Error(r.reason); return r.state; };
  const need = board.rooms.a!.task!.options[0]![0]!;
  const roomItem = need.items[0]!;
  const bound = (extra: Partial<TeamState> = {}): TeamState => ({ ...inA(), progress: { [roomItem.toLowerCase()]: 1 }, contract: { id: 'c', taskId: 'zulrah', task: killTask('Kill Zulrah 3 times', 'Zulrah', 3), progress: {}, lockedRoom: 'a', by: 'rival' }, ...extra });
  const kills = (n: number) => [{ item: killItem('Zulrah'), quantity: n }];

  it('the contract freezes the room: its drops count nothing and its progress is kept', () => {
    const r = routeProgress(board, bound(), [{ item: roomItem, quantity: 5 }]);
    expect(r.counted).toEqual([]);
    expect(r.ignored[0]!.reason).toBe('a Blood Contract is active');
    expect(r.state.progress).toEqual({ [roomItem.toLowerCase()]: 1 });
    expect(r.state.currentRoomDone).toBe(false);
  });
  it('kills for the contract count for the contract only', () => {
    const r = routeProgress(board, bound(), kills(2));
    expect(r.counted).toEqual([{ item: 'kill:Zulrah', quantity: 2, tracker: 'contract' }]);
    expect(r.state.contract!.progress).toEqual({ 'kill:zulrah': 2 });
    expect(r.fulfilled).toBeUndefined();
    expect(trackerComplete(board, r.state, 'contract')).toBe(false);
  });
  it('the completing kill clears the contract; the room carries on from the progress it had', () => {
    const r = routeProgress(board, bound(), kills(3));
    expect(r.state.contract).toBeNull();
    expect(r.fulfilled).toMatchObject({ id: 'c', taskId: 'zulrah', by: 'rival' });
    expect(trackerComplete(board, r.state, 'contract')).toBe(true);
    expect(r.state.progress).toEqual({ [roomItem.toLowerCase()]: 1 });
    const after = routeProgress(board, r.state, [{ item: roomItem, quantity: need.count - 1 }]);
    expect(after.counted[0]).toMatchObject({ tracker: 'room' });
    expect(after.state.currentRoomDone).toBe(true); // 1 kept + the rest
  });
  it('a drop in the same Dink message after the completing kill already counts for the room again', () => {
    const r = routeProgress(board, bound(), [...kills(3), { item: roomItem, quantity: 1 }]);
    expect(r.counted.map((c) => c.tracker)).toEqual(['contract', 'room']);
  });
  it('moving keeps the contract; a frozen team in a finished room may still walk on', () => {
    const free = bound({ currentRoomDone: true, completed: ['a'] });
    const next = board.edges.map((e) => (e.from === 'a' ? e.to : e.to === 'a' ? e.from : null)).find((id): id is string => !!id && id !== board.labyrinths[0]!.entry)!;
    const moved = move(board, free, next);
    expect(moved.ok && moved.state.contract).toMatchObject({ id: 'c', lockedRoom: 'a' });
  });
  it('a boss task is frozen too, unless the rules leave the boss open', () => {
    const bossId = board.labyrinths[0]!.boss;
    const bossTask = simpleTask('Boss', 'Boss drop', 2);
    const b: Board = { ...board, rooms: { ...board.rooms, [bossId]: { ...board.rooms[bossId]!, task: bossTask } } };
    const atBoss = bound({ currentRoom: bossId, currentRoomDone: false, progress: {} });
    expect(routeProgress(b, atBoss, [{ item: 'Boss drop', quantity: 1 }]).counted).toEqual([]);
    const open = { ...DEFAULT_RULES, contract: { ...DEFAULT_RULES.contract, locksBoss: false } };
    const r = routeProgress(b, atBoss, [{ item: 'Boss drop', quantity: 1 }], open);
    expect(r.counted).toEqual([{ item: 'Boss drop', quantity: 1, tracker: 'room' }]);
    expect(r.state.contract).not.toBeNull();
    // with the boss open, a Monster Room still stays frozen
    expect(routeProgress(board, bound(), [{ item: roomItem, quantity: 1 }], open).counted).toEqual([]);
  });
  it('a mimic fight waits behind the contract by default; with locksOptional off it goes first', () => {
    const fight = bound({ encounter: { kind: 'mimic', room: 'a', task: simpleTask('Mimic', 'Mimic tooth', 2), progress: {} } });
    expect(routeProgress(board, fight, [{ item: 'Mimic tooth', quantity: 1 }]).counted).toEqual([]);
    const loose = { ...DEFAULT_RULES, contract: { ...DEFAULT_RULES.contract, locksOptional: false } };
    expect(routeProgress(board, fight, [{ item: 'Mimic tooth', quantity: 1 }], loose).counted[0]).toMatchObject({ tracker: 'encounter' });
    expect(routeProgress(board, fight, kills(1)).counted[0]).toMatchObject({ tracker: 'contract' });
  });
  it('a room\'s Combat Achievement bonus is frozen with the optional objectives', () => {
    const b: Board = { ...board, rooms: { ...board.rooms, a: { ...board.rooms.a!, caBonus: { caId: 'x' } } } };
    expect(routeAchievement(b, bound(), 'x')).toMatchObject({ tracker: null, reason: 'a Blood Contract is active' });
    expect(routeAchievement(b, bound(), 'x', { ...DEFAULT_RULES, contract: { ...DEFAULT_RULES.contract, locksOptional: false } }).tracker).toBe('ca-bonus');
    expect(routeAchievement(b, { ...bound(), contract: null }, 'x').tracker).toBe('ca-bonus');
  });
  it('applyContract locks the open room and keeps its progress', () => {
    const s = applyContract(board, { ...inA(), progress: { x: 2 } }, contractById('vorkath')!, 'id1', 'red');
    expect(s.contract).toMatchObject({ id: 'id1', taskId: 'vorkath', lockedRoom: 'a', by: 'red', progress: {} });
    expect(s.progress).toEqual({ x: 2 });
  });
});

describe('Blood Contract feed lines', () => {
  const red = { id: 'red', name: 'Red' }, green = { id: 'green', name: 'Green' };
  const src = (detail: Record<string, unknown>, outcome = 'applied', byTeam = red, targetTeam = green) => ({ id: '1', at: '2026-11-16T10:00:00Z', item: 'blood-contract', outcome, detail, byTeam, byUser: 'Mats', targetTeam });
  const hidden = { hostile: { ...DEFAULT_RULES.hostile, revealAttacker: false } }, shown = { hostile: { ...DEFAULT_RULES.hostile, revealAttacker: true } };
  it('the cast: the caster reads what it did, the target what it must do, others nothing', () => {
    const cast = src({ task: 'zulrah', title: 'Kill Zulrah 250 times', spent: [] });
    expect(feedEntry(cast, 'red', hidden)!.text).toBe('Mats used a Blood Contract on Green: their dungeon is frozen until they: Kill Zulrah 250 times.');
    expect(feedEntry(cast, 'green', hidden)!.text).toBe('A rival team used a Blood Contract on you: your dungeon is frozen until you: Kill Zulrah 250 times.');
    expect(feedEntry(cast, 'green', shown)!.text).toMatch(/^Red used a Blood Contract on you/);
    expect(feedEntry(cast, 'blue', shown)).toBeNull();
  });
  it('blocked and reflected read like every hostile item', () => {
    expect(feedEntry(src({ spent: [] }, 'blocked:shield'), 'red', hidden)!.text).toBe('Mats used a Blood Contract on Green: blocked by their Shield.');
    expect(feedEntry(src({ reflected: 'applied', effect: 'no-effect' }, 'no-effect'), 'red', hidden)!.text).toMatch(/it bound no one/);
  });
  it('the end: the bound team reads its tasks are open again, the caster that it is over', () => {
    const done = src({ fulfilled: true, title: 'Kill Zulrah 250 times', task: 'zulrah' }, 'applied', green, red);
    expect(feedEntry(done, 'green', hidden)!.text).toBe('Blood Contract fulfilled (Kill Zulrah 250 times): your dungeon tasks are open again.');
    expect(feedEntry(done, 'red', hidden)!.text).toBe("Green's Blood Contract was fulfilled.");
    expect(feedEntry(done, 'blue', hidden)).toBeNull();
    expect(feedEntry(src({ cleared: true, title: 'T', task: 'zulrah' }, 'applied', green, red), 'green', hidden)!.text).toMatch(/lifted by the dungeon master/);
  });
});

describe('contract titles fit the task button of the item modal (contract-04)', () => {
  it('no title is longer than 33 characters (measured 2026-11-16: the widest, 33 characters, is 240 px in the 272-px button)', () => {
    for (const t of CONTRACT_POOL) expect(t.title.length, t.title).toBeLessThanOrEqual(33);
  });
});
