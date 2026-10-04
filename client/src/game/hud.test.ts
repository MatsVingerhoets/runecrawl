import { describe, expect, it } from 'vitest';
import type { TeamView } from '@runecrawl/shared';
import { hereAction, hudScale, plaqueFor, taskLines } from './hud';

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

describe('HUD row scale (hud-05)', () => {
  it('takes the biggest even scale that fits the full row (48-px RD icons stay at a whole 1× / 2× / 3×)', () => {
    expect(hudScale(1229)).toBe(4); // 1280-px window: 112-px slots, 96-px icons
    expect(hudScale(1846)).toBe(6); // 1920-px window: 168-px slots, 144-px icons
    expect(hudScale(2400)).toBe(8);
  });
  it('returns 0 (stylesheet default ×2) below the ×4 width, also where ×3 would fit', () => {
    expect(hudScale(1100)).toBe(0);
    expect(hudScale(1008)).toBe(0);
    expect(hudScale(390)).toBe(0);
  });
});

