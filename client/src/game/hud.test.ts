import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { hereAction, hudIcon, hudLayout, plaqueFor, taskLines } from './hud';

const task = { title: 'Zombies: 10 Fishing bait', options: [[{ items: ['Fishing bait'], count: 10 }]] } as unknown as TeamView['rooms'][number]['task'] & object;
const view = (over: Partial<TeamView['state']>, room: Partial<TeamView['rooms'][number]> = {}): TeamView =>
  ({
    rooms: [{ id: 'r1', name: 'Zombies', kind: 'task', task, ...room }],
    state: { currentRoom: 'r1', currentRoomDone: false, finished: false, progress: {}, ...over },
  }) as unknown as TeamView;

describe('HUD task plaque (hud-01)', () => {
  it('shows each requirement with its count, capped at the requirement', () => {
    expect(taskLines(view({ progress: { 'fishing bait': 3 } }), task!)).toEqual([[{ label: 'Fishing bait', count: '3/10', modified: false, done: false }]]);
    expect(taskLines(view({ progress: { 'fishing bait': 14 } }), task!)[0]![0]).toMatchObject({ count: '10/10', done: true });
  });
  it('marks a modified count and names the room state when there is nothing to collect', () => {
    const base = { ...task!, options: [[{ items: ['Fishing bait'], count: 8 }]] };
    expect(taskLines(view({}), task!, base)[0]![0]!.modified).toBe(true);
    expect(plaqueFor(view({ currentRoomDone: true }))).toEqual({ title: 'Zombies', state: 'cleared' });
    expect(plaqueFor(view({}, { task: undefined, chest: { emptied: false } as never }))).toEqual({ title: 'Zombies', state: 'a chest' });
    expect(plaqueFor(view({}, { task: undefined }))).toBeNull();
    expect(plaqueFor(view({ finished: true }))).toEqual({ title: 'Zombies', state: 'dungeon cleared' });
  });
});

describe('tap on the own room (hud-02)', () => {
  it('opens a chest, reports an emptied one, brings a boss prompt back, else nothing', () => {
    expect(hereAction(view({}, { task: undefined, chest: { emptied: false } as never }), null)).toBe('chest');
    expect(hereAction(view({}, { task: undefined, chest: { emptied: true } as never }), null)).toBe('chest-empty');
    expect(hereAction(view({}, { task: undefined }), 'teleport')).toBe('prompt');
    expect(hereAction(view({}), null)).toBeNull();
  });
});

describe('HUD row layout (hud-05)', () => {
  it('keeps ×3 slots (84 px, 48-px icons) and adds slots to fill the row', () => {
    expect(hudLayout(1229)).toEqual({ scale: 3, slots: 14 }); // 1280-px window
    expect(hudLayout(1846)).toEqual({ scale: 3, slots: 21 }); // 1920-px window
    expect(hudIcon(3)).toBe(48);
    expect(hudIcon(4)).toBe(96);
  });
  it('falls back to the stylesheet default and ten slots when ten ×4 slots do not fit', () => {
    expect(hudLayout(800)).toEqual({ scale: 0, slots: 10 });
    expect(hudLayout(390)).toEqual({ scale: 0, slots: 10 });
  });
});
