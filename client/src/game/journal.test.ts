import { describe, expect, it } from 'vitest';
import { unreadCount } from './journal';

describe('journal unread (hud-03)', () => {
  const entries = [{ at: '2026-10-03T10:00:00.000Z' }, { at: '2026-10-03T11:00:00.000Z' }, { at: '2026-10-03T12:00:00.000Z' }];
  it('counts entries newer than the last opening; never opened counts all', () => {
    expect(unreadCount(entries, null)).toBe(3);
    expect(unreadCount(entries, '2026-10-03T10:30:00.000Z')).toBe(2);
    expect(unreadCount(entries, '2026-10-03T12:00:00.000Z')).toBe(0);
    expect(unreadCount([], null)).toBe(0);
  });
});
