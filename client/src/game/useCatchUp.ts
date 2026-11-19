import { useEffect, useRef } from 'react';
import { catchUpMoreLine, missedEntries, type FeedEntry, type TeamView } from '@runecrawl/shared';
import { feedFx, type BoardFx } from './boardFx';
import { nextSpeechId, speechStamp, type Speech } from './hotbarUse';
import { SPEECH } from './PixiBoard';

/** The board gets this long to stand before the hero starts telling. */
export const CATCH_UP_START_MS = 1500;
/** One line every this long: the bubble's own hold and fade, and a breath. */
export const CATCH_UP_STEP_MS = SPEECH.holdMs + SPEECH.fadeMs + 300;

/** The steps of a catch-up, in order: each missed event's line (with its board effect), then the closing count. */
export function catchUpSteps(feed: readonly FeedEntry[], seenAt: string | null | undefined): { text: string; entry?: FeedEntry }[] {
  const { tell, more } = missedEntries(feed, seenAt);
  return [...tell.map((entry) => ({ text: entry.text, entry })), ...(more > 0 ? [{ text: catchUpMoreLine(more) }] : [])];
}

/**
 * feed-catch-up (owner 2026-11-19: a team may not have the window open when something hits it): on opening the board
 * the hero tells what rivals did since this player last looked — one speech bubble per event, its board effect
 * replayed (a block's barrier) — and each told event is reported as seen (`mark`), so it is told once per player.
 * Runs once per page load, on the first feed; `repeatMs` (dev preview) plays it again and again.
 */
export function useCatchUp(o: { feed: readonly FeedEntry[] | undefined; seenAt: string | null | undefined; view: TeamView | undefined; say: (s: Speech) => void; play: (fx: BoardFx[]) => void; mark: (at: string) => void; repeatMs?: number }): void {
  const latest = useRef(o);
  useEffect(() => { latest.current = o; });
  const started = useRef(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ready = !!o.feed && o.seenAt !== undefined;
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    const { feed, seenAt, repeatMs } = latest.current;
    const steps = catchUpSteps(feed!, seenAt);
    if (!steps.length) return;
    const run = () => {
      steps.forEach((step, i) => {
        timers.current.push(setTimeout(() => {
          const { view, say, play, mark } = latest.current;
          if (import.meta.env.DEV) (window as unknown as { __catchUp?: number }).__catchUp = i; // dev: captures wait for a step
          if (view) say({ id: nextSpeechId(), stamp: speechStamp(view), text: step.text });
          if (step.entry) {
            const fx = feedFx([step.entry], new Set()).map((f) => ({ ...f, id: `${f.id}-catchup-${Date.now()}` }));
            if (fx.length) play(fx);
            mark(step.entry.at);
          }
        }, CATCH_UP_START_MS + i * CATCH_UP_STEP_MS));
      });
      if (repeatMs) timers.current.push(setTimeout(run, CATCH_UP_START_MS + steps.length * CATCH_UP_STEP_MS + repeatMs));
    };
    run();
  }, [ready]);
  // declared after the start above, so React's dev double mount (start, clean up, start) plays it once and for real
  useEffect(() => () => { for (const t of timers.current) clearTimeout(t); timers.current = []; started.current = false; }, []);
}
