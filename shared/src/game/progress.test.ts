import { describe, expect, it } from 'vitest';
import { initialState, move, simpleTask } from './engine.js';
import { tinyBoard } from './fixtures.js';
import { DEFAULT_RULES } from './rules.js';
import { reverseUnit, routeAchievement, routeProgress, routeUnit, trackerComplete } from './progress.js';
import type { Board, TeamState } from './types.js';

const board = tinyBoard();
const inA = (): TeamState => {
  const r = move(board, initialState(board), 'a');
  if (!r.ok) throw new Error(r.reason);
  return r.state;
};
const unit = (item: string, quantity = 1) => ({ item, quantity });
const encounter = (s: TeamState, item = 'Goblin mail', count = 1): TeamState => ({ ...s, encounter: { kind: 'mimic', room: s.currentRoom, task: simpleTask('Mimic', item, count), progress: {} } });
const contract = (s: TeamState, item = 'Zulrah scale', count = 2): TeamState => ({ ...s, contract: { id: 'c1', task: simpleTask('Contract', item, count), progress: {}, lockedRoom: s.currentRoom, by: 'rival' } });

describe('routeProgress (sys-10)', () => {
  it('a plain drop goes to the room task; a drop nothing wants is ignored with a reason', () => {
    const r = routeProgress(board, inA(), [unit('Coins', 12), unit('Goblin mail')]);
    expect(r.counted).toEqual([{ item: 'Goblin mail', quantity: 1, tracker: 'room' }]);
    expect(r.ignored).toEqual([{ item: 'Coins', quantity: 12, reason: 'Coins is not needed here' }]);
    expect(r.state.progress).toEqual({ 'goblin mail': 1 });
    expect(r.state.currentRoomDone).toBe(true);
    expect(trackerComplete(board, r.state, 'room')).toBe(true);
  });

  it('an active encounter in the room counts first; the room task waits even for an item it needs', () => {
    const s = encounter(inA(), 'Goblin mail', 2);
    const r = routeProgress(board, s, [unit('Goblin mail')]);
    expect(r.counted[0]!.tracker).toBe('encounter');
    expect(r.state.encounter!.progress).toEqual({ 'goblin mail': 1 });
    expect(r.state.progress).toEqual({});
    expect(r.state.currentRoomDone).toBe(false);
    expect(trackerComplete(board, r.state, 'encounter')).toBe(false);
    const done = routeProgress(board, r.state, [unit('Goblin mail')]);
    expect(trackerComplete(board, done.state, 'encounter')).toBe(true);
    expect(done.state.currentRoomDone).toBe(false); // the room still waits: the mimic ticket decides what follows
    // an item the fight does not want is ignored, not handed to the room
    const other = routeUnit(board, encounter(inA(), 'Bones'), 'Goblin mail', 1);
    expect(other.tracker).toBeNull();
    expect(other.tracker === null && other.reason).toBe('Goblin mail is not needed for the mimic fight');
  });

  it('an encounter left behind in another room no longer routes', () => {
    const s = { ...encounter(inA()), encounter: { kind: 'bait' as const, room: 'b', task: simpleTask('Bait', 'Goblin mail'), progress: {} } };
    expect(routeUnit(board, s, 'Goblin mail', 1).tracker).toBe('room');
  });

  it('with a contract active, a drop that fits the room task does not advance it; contract items do', () => {
    const s = contract(inA());
    const room = routeUnit(board, s, 'Goblin mail', 1);
    expect(room.tracker).toBeNull();
    expect(room.tracker === null && room.reason).toBe('a Blood Contract is active');
    expect(room.state.progress).toEqual({});
    const r = routeProgress(board, s, [unit('Zulrah scale'), unit('Zulrah scale')]);
    expect(r.counted.map((c) => c.tracker)).toEqual(['contract', 'contract']);
    expect(r.state.contract!.progress).toEqual({ 'zulrah scale': 2 });
    expect(trackerComplete(board, r.state, 'contract')).toBe(true);
    expect(r.state.currentRoomDone).toBe(false);
  });

  it('order: encounter before contract before trial before room', () => {
    const trialBoard: Board = { ...board, rooms: { ...board.rooms, a: { ...board.rooms.a!, trial: { task: simpleTask('Trial', 'Goblin mail', 3) } } } };
    const base: TeamState = { ...inA(), trial: { room: 'a', progress: {} } };
    const both = contract(encounter(base, 'Goblin mail'), 'Goblin mail');
    expect(routeUnit(trialBoard, both, 'Goblin mail', 1).tracker).toBe('encounter');
    expect(routeUnit(trialBoard, { ...both, encounter: null }, 'Goblin mail', 1).tracker).toBe('contract');
    const trial = routeUnit(trialBoard, base, 'Goblin mail', 1);
    expect(trial.tracker).toBe('trial');
    expect(trial.state.trial!.progress).toEqual({ 'goblin mail': 1 });
    expect(trial.state.progress).toEqual({}); // one unit, one tracker
    expect(trackerComplete(trialBoard, trial.state, 'trial')).toBe(false);
    // the trial only counts in its own chamber; elsewhere the room task gets the unit
    expect(routeUnit(trialBoard, { ...base, trial: { room: 'b', progress: {} } }, 'Goblin mail', 1).tracker).toBe('room');
    // a trial without a built task (room-types-12 not generated) is a no-op
    expect(routeUnit(board, base, 'Goblin mail', 1).tracker).toBe('room');
  });

  it('routes units in order so a later unit sees the earlier one', () => {
    const r = routeProgress(board, encounter(inA(), 'Goblin mail', 1), [unit('Goblin mail'), unit('Goblin mail')]);
    expect(r.counted.map((c) => c.tracker)).toEqual(['encounter', 'encounter']); // the fight stays active until its ticket resolves it
    expect(r.state.encounter!.progress).toEqual({ 'goblin mail': 2 });
    expect(routeProgress(board, inA(), [unit('Goblin mail', 0)]).ignored[0]!.reason).toBe('nothing dropped');
  });
});

describe('routeAchievement (sys-10, CA bonus in parallel)', () => {
  const caBoard: Board = { ...board, rooms: { ...board.rooms, a: { ...board.rooms.a!, caBonus: { caId: 'goblin-slayer' } } } };
  it('counts the room bonus without touching the task, once, only in the room, never when bypassed', () => {
    const s = inA();
    const r = routeAchievement(caBoard, s, 'goblin-slayer');
    expect(r.tracker).toBe('ca-bonus');
    expect(r.state.ca.roomBonus).toEqual(['a']);
    expect(r.state.progress).toEqual({});
    expect(r.state.currentRoomDone).toBe(false);
    expect(trackerComplete(caBoard, r.state, 'ca-bonus')).toBe(true);
    // the room task still completes exactly as without a bonus
    expect(routeUnit(caBoard, r.state, 'Goblin mail', 1).state.currentRoomDone).toBe(true);
    expect(routeAchievement(caBoard, r.state, 'goblin-slayer')).toMatchObject({ tracker: null, reason: 'CA bonus already earned here' });
    expect(routeAchievement(caBoard, s, 'other-ca')).toMatchObject({ tracker: null, reason: "other-ca is not this room's CA bonus" });
    expect(routeAchievement(board, s, 'goblin-slayer')).toMatchObject({ tracker: null, reason: 'this room has no CA bonus' });
    expect(routeAchievement(caBoard, { ...s, bypassed: ['a'] }, 'goblin-slayer')).toMatchObject({ tracker: null, reason: 'the room was bypassed' });
  });
});

describe('reverseUnit (admin undo)', () => {
  it('takes the unit back off exactly the tracker it advanced', () => {
    const e = routeUnit(board, encounter(inA(), 'Goblin mail', 2), 'Goblin mail', 1).state;
    expect(reverseUnit(e, 'encounter', 'Goblin mail', 1, 'a').encounter!.progress).toEqual({});
    expect(reverseUnit(e, 'encounter', 'Goblin mail', 1, 'b')).toBe(e); // another room's encounter drop: nothing to reverse
    const c = routeUnit(board, contract(inA()), 'Zulrah scale', 2).state;
    expect(reverseUnit(c, 'contract', 'Zulrah scale', 1, 'a').contract!.progress).toEqual({ 'zulrah scale': 1 });
    expect(reverseUnit({ ...c, contract: null }, 'contract', 'Zulrah scale', 1, 'a').contract).toBeNull();
    const t: TeamState = { ...inA(), trial: { room: 'a', progress: { 'goblin mail': 1 } } };
    expect(reverseUnit(t, 'trial', 'Goblin mail', 5, 'a').trial!.progress).toEqual({});
    const ca: TeamState = { ...inA(), ca: { roomBonus: ['a', 'b'], halls: {}, doors: [] } };
    expect(reverseUnit(ca, 'ca-bonus', '', 1, 'a').ca.roomBonus).toEqual(['b']);
  });
});

describe("Forager's Pouch (crypt-03)", () => {
  const forager = (s: TeamState): TeamState => ({ ...s, relics: ['foragers-pouch'] });
  const worth = (item: string, value: number, quantity = 1) => ({ item, quantity, value });
  it('only off-task lines worth pouchMinValue (100k) or more fill the pouch, one per line, and only with the relic', () => {
    const r = routeProgress(board, forager(inA()), [worth('Coins', 150_000, 150_000), worth('Goblin mail', 500_000), worth('Bones', 300, 3), worth('Dragon med helm', 100_000), unit('Unpriced thing')]);
    expect(r.counted.map((c) => c.item)).toEqual(['Goblin mail']);
    expect(r.pouched).toBe(2); // the coin stack (by its total) and the helm at exactly 100k; bones too cheap, no price never counts
    expect(r.state.pouch).toBe(2);
    expect(routeProgress(board, inA(), [worth('Coins', 1e6)]).state.pouch).toBe(0); // no relic
    expect(routeProgress(board, forager(inA()), [worth('Goblin mail', 1e6)]).pouched).toBe(0); // on-task
    expect(routeProgress(board, forager(inA()), [worth('Bones', 300)], { ...DEFAULT_RULES, crypt: { ...DEFAULT_RULES.crypt, pouchMinValue: 0 } }).pouched).toBe(1);
  });
  it('a done room, a Blood Contract that does not want the item and an empty line count as off-task / nothing', () => {
    const done = routeProgress(board, forager(inA()), [unit('Goblin mail')]).state;
    expect(routeProgress(board, done, [worth('Goblin mail', 2e5)]).pouched).toBe(1); // the room is complete: it counts toward no task
    expect(routeProgress(board, contract(forager(inA())), [worth('Coins', 2e5)]).pouched).toBe(1);
    expect(routeProgress(board, contract(forager(inA())), [worth('Zulrah scale', 2e5)]).pouched).toBe(0);
    expect(routeProgress(board, forager(inA()), [worth('Coins', 2e5, 0)]).pouched).toBe(0);
  });
});
