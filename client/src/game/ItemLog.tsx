import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { osrsIconFile, type FeedEntry, type LogDrop } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { itemIcon } from './itemIcon';
import { atBottom, LOG_TAB_LABEL, LOG_TABS, logLines, tabLines, type LogTab } from './itemLog';

const TONE_LABEL = { got: 'Got', ours: 'Used', against: 'On you', drop: 'Drop', event: 'Event' } as const;
const EMPTY: Record<LogTab, string> = { all: 'Nothing yet', items: 'No items yet', drops: 'No drops yet', event: 'No news yet' };

/**
 * The log (item-log-widget, owner 2026-11-20: "a chat widget … like a log that is scrollable", then "lets add tabs"):
 * chat lines under the team list — oldest at the top, the newest at the bottom — behind four tabs: All, Items (game items
 * the team got, used, or had used on it), Drops (the team's counted OSRS drops) and Event (boss clears). It scrolls inside
 * its own panel and follows new lines only while the player is at the bottom (reading back is not interrupted); changing
 * tab starts at the newest line again.
 */
export function ItemLog({ feed, drops = [] }: { feed: readonly FeedEntry[]; drops?: readonly LogDrop[] }) {
  const [tab, setTab] = useState<LogTab>('all');
  const lines = tabLines(logLines(feed, drops), tab);
  const list = useRef<HTMLOListElement>(null), follow = useRef(true);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(t); }, []); // the ages keep counting
  const last = lines[lines.length - 1]?.id;
  useLayoutEffect(() => { const el = list.current; if (el && follow.current) el.scrollTop = el.scrollHeight; }, [last, lines.length, tab]);
  return (
    <section className="team-panel-section item-log" aria-label="Log">
      <div className="log-tabs" role="tablist" aria-label="Log">
        {LOG_TABS.map((t) => (
          <button key={t} type="button" role="tab" aria-selected={t === tab} className={`log-tab${t === tab ? ' on' : ''}`} onClick={() => { follow.current = true; setTab(t); }}>{LOG_TAB_LABEL[t]}</button>
        ))}
      </div>
      {lines.length === 0 ? <p className="team-panel-empty">{EMPTY[tab]}</p> : (
        <ol ref={list} onScroll={(e) => { follow.current = atBottom(e.currentTarget); }} tabIndex={0} role="tabpanel">
          {lines.map((l) => (
            <li key={l.id} className={`log-line log-${l.tone}`}>
              {l.osrs
                ? <img src={`/art/osrs/${osrsIconFile(l.osrs)}`} alt="" width={24} height={24} draggable={false} onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />
                : l.item ? <img src={itemIcon(l.item)} alt="" width={24} height={24} draggable={false} /> : <span className="log-noicon" />}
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
