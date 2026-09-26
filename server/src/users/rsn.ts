import type { schema } from '../db/index.js';

export type EventStatus = (typeof schema.eventStatus.enumValues)[number];

/** RSNs are locked while an event runs: a mid-event name change would break drop matching. */
export function canChangeRsn(runningEvent: { status: EventStatus } | null | undefined): boolean {
  return !runningEvent || runningEvent.status !== 'running';
}

export class RsnLockedError extends Error {
  constructor() {
    super('RSN is locked while an event is running');
    this.name = 'RsnLockedError';
  }
}
