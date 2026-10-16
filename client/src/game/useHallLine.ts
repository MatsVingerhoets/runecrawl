import { useEffect, useRef } from 'react';
import type { TeamView } from '@runecrawl/shared';
import { nextSpeechId, speechStamp, type Speech } from './hotbarUse';
import { HALL_EXPIRED_LINE } from './rewardText';

/** ca-07: when the hour of a Hall trial ran out (the server put the team back outside), the hero says so once. */
export function useHallExpiredLine(view: TeamView | undefined, say: (s: Speech) => void): void {
  const seen = useRef<Map<string, string> | null>(null);
  useEffect(() => {
    if (!view) return;
    const now = new Map(view.rooms.flatMap((r) => (r.hall?.run ? [[r.id, r.hall.run.state] as const] : [])));
    const was = seen.current;
    seen.current = now;
    if (was && [...now].some(([room, state]) => state === 'expired' && was.get(room) === 'active')) say({ id: nextSpeechId(), stamp: speechStamp(view), text: HALL_EXPIRED_LINE });
  }, [view, say]);
}
