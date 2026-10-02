import { describe, expect, it } from 'vitest';
import { agoLabel } from './ago';

describe('agoLabel (sys-07)', () => {
  const now = Date.parse('2026-10-02T12:00:00Z');
  it('rounds down to minutes, then hours', () => {
    expect(agoLabel('2026-10-02T11:59:40Z', now)).toBe('just now');
    expect(agoLabel('2026-10-02T11:57:10Z', now)).toBe('2m ago');
    expect(agoLabel('2026-10-02T09:30:00Z', now)).toBe('2h ago');
    expect(agoLabel('2026-10-02T12:05:00Z', now)).toBe('just now'); // clock skew never goes negative
    expect(agoLabel('garbage', now)).toBe('');
  });
});
