import { describe, expect, it } from 'vitest';
import { SPECIAL_KINDS, type RoomView, type TeamView } from '@runecrawl/shared';
import { hotbarAction } from './hotbarUse';
import { plaqueFor } from './hud';
import { modalState } from './itemModal';
import { cryptStage, hallMinutesLeft, hallStage, ROOM_CONTENT, ROOM_MODAL_START, roomModalStep, specialRoomHere, type RoomActionDef } from './specialRoom';

const view = (kind: string | undefined, current = 'r1'): TeamView =>
  ({ state: { currentRoom: current }, rooms: [{ id: 'r1', labyrinth: 'l', name: 'x', kind }, { id: 'r2', labyrinth: 'l', name: 'y', kind: 'task' }] }) as unknown as TeamView;
const forge: RoomActionDef = { id: 'forge', label: 'Forge', spend: ['Shield', 'Smoke Bomb'], gain: ['a random uncommon item'] };

describe('special room modal (room-types-03)', () => {
  it('opens in every special room and in no other; leaving the room closes it', () => {
    for (const kind of SPECIAL_KINDS) expect(specialRoomHere(view(kind))?.kind).toBe(kind);
    for (const kind of ['start', 'task', 'chest', 'teleport', 'boss', undefined]) expect(specialRoomHere(view(kind))).toBeNull();
    expect(specialRoomHere(view('anvil', 'r2'))).toBeNull(); // walked on: the open condition is gone
  });

  it('every kind has a title and its text; a trial names its challenge', () => {
    for (const kind of SPECIAL_KINDS) expect(ROOM_CONTENT[kind].title).toBeTruthy();
    const trial = { id: 'r1', labyrinth: 'l', name: 'x', kind: 'trial' as const, trial: { task: { title: 'Trial: 6 Bones', options: [] } } } as unknown as RoomView;
    expect(ROOM_CONTENT.trial.text(trial, view('trial'))).toMatch(/^Trial: 6 Bones\. /);
  });

  it('picking opens the confirm step with what is spent and gained; Back sends nothing', () => {
    const picked = roomModalStep(ROOM_MODAL_START, { type: 'pick', action: forge });
    expect(picked).toEqual({ state: { stage: 'confirm', action: forge, busy: false, reason: null } });
    const back = roomModalStep(picked.state, { type: 'back' });
    expect(back.send).toBeUndefined();
    expect(back.state.stage).toBe('main');
    expect(roomModalStep(ROOM_MODAL_START, { type: 'pick', action: { ...forge, disabled: 'already used' } }).state).toBe(ROOM_MODAL_START);
  });

  it('a double confirm sends once and locks until the answer; a refusal comes back with the reason', () => {
    const picked = roomModalStep(ROOM_MODAL_START, { type: 'pick', action: forge }).state;
    const first = roomModalStep(picked, { type: 'confirm' });
    expect(first.send).toBe(forge);
    expect(first.state.busy).toBe(true);
    const second = roomModalStep(first.state, { type: 'confirm' });
    expect(second.send).toBeUndefined();
    expect(roomModalStep(first.state, { type: 'back' }).state).toBe(first.state); // locked while in flight
    expect(roomModalStep(first.state, { type: 'refused', reason: 'needs 2 items of the same rarity' }).state).toEqual({ ...ROOM_MODAL_START, reason: 'needs 2 items of the same rarity' });
    expect(roomModalStep(first.state, { type: 'done' }).state).toEqual(ROOM_MODAL_START);
  });

  it('confirm without a picked action sends nothing', () => {
    expect(roomModalStep(ROOM_MODAL_START, { type: 'confirm' }).send).toBeUndefined();
  });
});

describe('the crypt in the modal (crypt-04)', () => {
  const task = { title: 'Crypt: 8 Big bones', options: [[{ items: ['Big bones'], count: 8 }]] };
  const room = { id: 'c', labyrinth: 'l', name: 'Crypt', kind: 'crypt', crypt: { task, relic: 'tomb-seers-eye' } } as unknown as RoomView;
  const at = (state: Record<string, unknown>): TeamView =>
    ({ state: { currentRoom: 'c', currentRoomDone: true, progress: {}, inventory: {}, relics: [], cryptRun: null, ...state }, rooms: [room], edges: [] }) as unknown as TeamView;
  const closed = at({});
  const running = at({ cryptRun: { room: 'c', progress: { 'big bones': 3 } }, currentRoomDone: false });
  const cleared = at({ relics: ['tomb-seers-eye'] });

  it('before Start: task, relic and the plain-words warning; Start confirms what it costs', () => {
    expect(cryptStage(closed, room)).toBe('closed');
    const text = ROOM_CONTENT.crypt.text(room, closed);
    expect(text).toBe("The crypt asks for 8 Big bones. Clear it and the Tomb-Seer's Eye is yours for the rest of the event. Once you start, there is no way out until the task is done.");
    const [start] = ROOM_CONTENT.crypt.actions(closed, room);
    expect(start).toMatchObject({ id: 'start', label: 'Start', gain: ["the Tomb-Seer's Eye when the task is done"] });
    expect(start!.spend[0]).toMatch(/no Smoke Bomb, Recall Stone, Random Teleport or Swap Stone/);
  });

  it('running: no actions, it says the crypt holds you; cleared: nothing more to do', () => {
    expect(cryptStage(running, room)).toBe('running');
    expect(ROOM_CONTENT.crypt.actions(running, room)).toEqual([]);
    expect(ROOM_CONTENT.crypt.ask!(running, room)).toBe('Finish the task to get out.');
    expect(cryptStage(cleared, room)).toBe('cleared');
    expect(ROOM_CONTENT.crypt.actions(cleared, room)).toEqual([]);
    expect(ROOM_CONTENT.crypt.text(room, cleared)).toBe("You cleared this crypt. The Tomb-Seer's Eye is yours for the rest of the event.");
  });

  it('the HUD plaque shows a running crypt task with its own progress', () => {
    expect(plaqueFor(running)).toEqual({ title: 'Crypt', lines: [[{ label: 'Big bones', count: '3/8', modified: false, done: false }]] });
    expect(plaqueFor(closed)).toBeNull();
  });

  it('the Bone Rune: its barrier step next to the crypt barrier, its usage line elsewhere; a Null Shard never aims at a crypt barrier', () => {
    const door = { from: 'a', to: 'c', door: { key: 'rune:bone', open: false } };
    const outside = (inventory: Record<string, number>) => ({ ...at({ currentRoom: 'a', inventory }), rooms: [{ id: 'a', labyrinth: 'l', name: 'x', kind: 'task', x: 0, y: 0 }, { ...room, x: 1, y: 0 }], edges: [door] }) as unknown as TeamView;
    expect(hotbarAction(outside({ 'rune:bone': 1 }), 'rune:bone')).toEqual({ kind: 'doors', doors: [{ to: 'c', label: 'the east barrier' }] });
    expect(modalState(outside({ 'rune:bone': 1 }), 'rune:bone')).toEqual({ kind: 'doors', doors: [{ to: 'c', label: 'The east barrier' }] });
    expect(modalState(closed, 'rune:bone')).toEqual({ kind: 'disabled', reason: 'It opens the crypt barrier when you get there.' });
    expect(hotbarAction(outside({ 'null-shard': 1 }), 'null-shard')).toMatchObject({ kind: 'info' });
  });
});

describe('Hall of Champions modal (ca-07)', () => {
  const t0 = Date.parse('2026-10-16T12:00:00Z');
  const hall = (run?: object): RoomView => ({
    id: 'r1', labyrinth: 'l', name: 'Hall of Champions', kind: 'hall',
    hall: { challenges: ['fight-caves-speed-chaser', 'doom-racer', 'showboating'], rewards: [{ items: 1, rarity: 'uncommon' }, { items: 1, rarity: 'rare' }, { items: 1, rarity: 'legendary' }], minutes: 60, ...(run ? { run } : {}) },
  }) as unknown as RoomView;
  const running = { choice: 1, state: 'active', at: new Date(t0).toISOString(), until: new Date(t0 + 3_600_000).toISOString(), from: 'r2' };
  const v = (room: RoomView) => ({ state: { currentRoom: 'r1' }, rooms: [room] }) as unknown as TeamView;

  it('three trials to choose from: the CA name, its tier and prize, the task and what is given up in the confirm', () => {
    const actions = ROOM_CONTENT.hall.actions(v(hall()), hall());
    expect(actions.map((a) => [a.label, a.note, a.args])).toEqual([
      ['Fight Caves Speed-Chaser', 'Hard · an uncommon item', { slot: 0 }],
      ['Doom Racer', 'Extreme · a rare item', { slot: 1 }],
      ['Showboating', 'Prestige · a legendary item', { slot: 2 }],
    ]);
    expect(actions[1]!.detail).toMatch(/^Defeat the Doom of Mokhaiotl levels 1-8 in less than 7:15\. Own it already\?/);
    expect(actions[0]!.detail).not.toMatch(/Own it/); // a kill-time CA needs no repeat setting
    expect([actions[1]!.spend, actions[1]!.gain]).toEqual([['the other two trials'], ['a rare item if you do it here within one hour']]);
    expect(ROOM_CONTENT.hall.text(hall(), v(hall()))).toMatch(/within one hour/);
  });

  it('a running trial names itself and counts down; done and spent close the Hall', () => {
    const room = hall(running);
    expect(hallStage(room, t0 + 60_000)).toBe('running');
    expect(hallMinutesLeft(running as never, t0 + 60_000)).toBe(59);
    expect(ROOM_CONTENT.hall.actions(v(room), room)).toEqual([]);
    expect(ROOM_CONTENT.hall.text(room, v(room))).toMatch(/^Your trial: Doom Racer\. Defeat/);
    expect(plaqueFor(v(room), t0 + 30 * 60_000)).toEqual({ title: 'Doom Racer', state: '30 min left' });
    expect(hallStage(room, t0 + 3_600_001)).toBe('spent');
    expect(hallStage(hall({ ...running, state: 'done' }))).toBe('done');
    expect(hallStage(hall({ ...running, state: 'abandoned' }))).toBe('spent');
    expect(plaqueFor(v(hall({ ...running, state: 'expired' })))).toEqual({ title: 'Doom Racer', state: 'Hall closed' });
  });
});
