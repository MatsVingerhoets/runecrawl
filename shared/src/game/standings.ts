import type { TeamToken } from './view.js';

/**
 * The event standing (owner 2026-10-20, FEATURES #36): teams that beat the end boss rank first, in finish order; everyone
 * else by rooms completed across every labyrinth. Ties keep the name order, so the legend never shuffles between refreshes.
 */
export function compareStanding(a: Pick<TeamToken, 'name' | 'roomsCompleted' | 'finishPlace'>, b: Pick<TeamToken, 'name' | 'roomsCompleted' | 'finishPlace'>): number {
  const fa = a.finishPlace ?? Infinity, fb = b.finishPlace ?? Infinity;
  if (fa !== fb) return fa - fb;
  const ra = a.roomsCompleted ?? 0, rb = b.roomsCompleted ?? 0;
  if (ra !== rb) return rb - ra;
  return a.name.localeCompare(b.name);
}
