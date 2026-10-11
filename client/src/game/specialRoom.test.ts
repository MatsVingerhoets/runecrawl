import { describe, expect, it } from 'vitest';
import { SPECIAL_KINDS, type RoomView, type TeamView } from '@runecrawl/shared';
import { ROOM_CONTENT, ROOM_MODAL_START, roomModalStep, specialRoomHere, type RoomActionDef } from './specialRoom';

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
    expect(ROOM_CONTENT.trial.text(trial)).toMatch(/^Trial: 6 Bones\. /);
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
