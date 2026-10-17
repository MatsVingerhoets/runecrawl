import { useEffect, useRef } from 'react';
import type { TeamView } from '@runecrawl/shared';
import { nextSpeechId, speechStamp, type Speech } from './hotbarUse';
import { caBonusLine } from './rewardText';

/** ca-05: walking into a room with an open CA bonus, the hero names it once — on the move, never on a page load. */
export function useCaBonusLine(view: TeamView | undefined, say: (s: Speech) => void): void {
  const lastRoom = useRef<string | null>(null);
  useEffect(() => {
    const room = view?.state.currentRoom;
    if (!view || !room || room === lastRoom.current) return;
    const entered = lastRoom.current !== null;
    lastRoom.current = room;
    const here = view.rooms.find((r) => r.id === room);
    // room-types-07: a rival's Bait Chest caught the team on the way in — that comes first
    const line = !entered ? null : here?.bait?.task ? 'A Bait Chest! We have to beat it before this room counts.' : caBonusLine(here?.caBonus);
    if (line) say({ id: nextSpeechId(), stamp: speechStamp(view), text: line });
  }, [view, say]);
}
