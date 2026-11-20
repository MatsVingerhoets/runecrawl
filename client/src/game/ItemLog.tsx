import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { FeedEntry } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { itemIcon } from './itemIcon';
import { atBottom, logLines } from './itemLog';

const TONE_LABEL = { got: 'Got', ours: 'Used', against: 'On you' } as const;

/**
 * The item log (item-log-widget, owner 2026-11-20: "a chat widget … like a log that is scrollable"): every item the team
 * got, used, or had used on it, as chat lines under the team list — oldest at the top, the newest at the bottom. It
 * scrolls inside its own panel and follows new lines only while the player is at the bottom (reading back is not
 * interrupted). The lines are the team feed's own words.
 */
export function ItemLog({ feed }: { feed: readonly FeedEntry[] }) {
  const lines = logLines(feed);
  const list = useRef<HTMLOListElement>(null), follow = useRef(true);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(t); }, []); // the ages keep counting
  const last = lines[lines.length - 1]?.id;
  useLayoutEffect(() => { const el = list.current; if (el && follow.current) el.scrollTop = el.scrollHeight; }, [last, lines.length]);
  return (
    <section className="team-panel-section item-log" aria-label="Item log">
      <h3>Item log</h3>
      {lines.length === 0 ? <p className="team-panel-empty">No items yet</p> : (
        <ol ref={list} onScroll={(e) => { follow.current = atBottom(e.currentTarget); }} tabIndex={0}>
          {lines.map((l) => (
            <li key={l.id} className={`log-line log-${l.tone}`}>
              <img src={itemIcon(l.item ?? '')} alt="" width={24} height={24} draggable={false} />
              <span className="log-body">
                <span className="log-meta"><span className="log-tone">{TONE_LABEL[l.tone]}</span> · {agoLabel(l.at).replace(' ago', '')}</span>
                <span className="log-text">{l.text}</span>
              </span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
