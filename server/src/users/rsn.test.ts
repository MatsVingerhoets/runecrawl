import { describe, expect, it } from 'vitest';
import { canChangeRsn } from './rsn.js';

describe('canChangeRsn', () => {
  it('allows changes when no event exists', () => {
    expect(canChangeRsn(null)).toBe(true);
  });
  it('allows changes for draft and finished events', () => {
    expect(canChangeRsn({ status: 'draft' })).toBe(true);
    expect(canChangeRsn({ status: 'finished' })).toBe(true);
  });
  it('rejects changes while an event is running', () => {
    expect(canChangeRsn({ status: 'running' })).toBe(false);
  });
});
