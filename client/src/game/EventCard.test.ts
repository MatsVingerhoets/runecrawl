import { describe, expect, it } from 'vitest';
import { countdown } from './EventCard';

// layout-01 (owner 2026-10-20): the event card counts down in days, hours, minutes and seconds
describe('countdown', () => {
  const now = Date.parse('2026-10-20T12:00:00Z');
  it('days, zero-padded hours / minutes / seconds', () => {
    expect(countdown('2026-10-22T16:05:09Z', now)).toBe('2d 04h 05m 09s');
  });
  it('under a day still shows 0d', () => {
    expect(countdown('2026-10-20T12:00:30Z', now)).toBe('0d 00h 00m 30s');
  });
  it('ended once the moment has passed', () => {
    expect(countdown('2026-10-20T12:00:00Z', now)).toBe('ended');
    expect(countdown('2026-10-19T12:00:00Z', now)).toBe('ended');
  });
});
