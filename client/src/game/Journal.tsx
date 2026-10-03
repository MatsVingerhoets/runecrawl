import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ordinal, type TeamView } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { JOURNAL_TABS, type JournalTab } from './journal';
import { ModalButton, ModalFrame, ModalPlaque } from './ModalFrame';
import { useRewardHistory } from './RewardHistory';
import { historyLine } from './rewardText';

const CLOSE_MS = 120;

/** The HUD's journal button (hud-03): a pixel book in a hotbar slot; a gold count when lines arrived since it was last opened. */
export function JournalButton({ unread, onClick }: { unread: number; onClick: () => void }) {
  return (
    <button type="button" className="hud-journal" onClick={onClick} title={unread ? `Journal — ${unread} new` : 'Journal'} aria-label={unread ? `Open the journal, ${unread} new entries` : 'Open the journal'}>
      <i className="pixel-book" aria-hidden="true" />
      {unread > 0 && <span className="hotbar-count">{unread > 9 ? '9+' : unread}</span>}
    </button>
  );
}

/**
 * The journal (hud-03): the feed, the team's rewards, the boss standings and the compass hints on the modal's page,
 * one tab at a time — on demand only, so none of it sits on the play screen (owner, 2026-10-03). Same frame, focus
 * trap and close timing as the item and reward modals.
 */
export function JournalModal({ view, initialTab = 'happened', onClose }: { view: TeamView; initialTab?: JournalTab; onClose: () => void }) {
  const [tab, setTab] = useState<JournalTab>(initialTab);
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const close = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(onClose, CLOSE_MS + 40);
    return () => clearTimeout(t);
  }, [closing, onClose]);
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    opener.current = document.activeElement;
    dialog.current?.querySelector<HTMLElement>('.journal-tab[aria-selected="true"]')?.focus();
    return () => { if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus(); };
  }, []);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || !dialog.current) return;
    const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled)'));
    if (focusable.length === 0) return;
    const first = focusable[0]!, last = focusable[focusable.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };
  const history = useRewardHistory(tab === 'rewards', view.state.rev);
  const feed = view.feed ?? [];
  const hints = [...(view.hints ?? [])].reverse();
  const standings = view.bossStandings ?? [];
  return (
    <div className={`modal-backdrop${closing ? ' is-closing' : ''}`} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-journal" onKeyDown={onKeyDown}>
        <ModalFrame>
          <ModalPlaque><span id={titleId}>Journal</span></ModalPlaque>
          <div className="journal-tabs" role="tablist">
            {JOURNAL_TABS.map((t) => (
              <button key={t.id} type="button" role="tab" className={`journal-tab${tab === t.id ? ' is-active' : ''}`} aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="journal-page" role="tabpanel">
            {tab === 'happened' && (feed.length ? (
              <ul className="journal-list">
                {feed.map((e) => (
                  <li key={e.id} className={e.mine ? 'is-mine' : 'is-theirs'}><span className="journal-time">{agoLabel(e.at)}</span> {e.text}</li>
                ))}
              </ul>
            ) : <p className="journal-empty">Nothing has happened yet.</p>)}
            {tab === 'rewards' && (history.error ? <p className="journal-empty">{history.error}</p> : !history.rows ? <p className="journal-empty">Reading the ledger…</p> : history.rows.length ? (
              <ul className="journal-list">
                {history.rows.map((r) => (
                  <li key={r.id} className={`rarity-${r.rarity}`}><span className="journal-time">{agoLabel(r.at)}</span> {historyLine(r)}</li>
                ))}
              </ul>
            ) : <p className="journal-empty">No rewards yet — clear a Monster Room.</p>)}
            {tab === 'bosses' && (standings.length ? (
              <ul className="journal-list">
                {standings.map((b) => (
                  <li key={b.room}>
                    <strong>{b.name}</strong>
                    <ul className="journal-sub">
                      {b.clears.map((c) => (
                        <li key={c.place}><span className="swatch" style={{ background: c.team.color }} /> {ordinal(c.place)} {c.team.name} <span className="journal-time">{agoLabel(c.at)}</span></li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            ) : <p className="journal-empty">No boss has fallen yet.</p>)}
            {tab === 'hints' && (hints.length ? (
              <ul className="journal-list">
                {hints.map((h, i) => (
                  <li key={`${h.at}-${i}`}><span className="journal-time">{agoLabel(h.at)}</span> {h.text}</li>
                ))}
              </ul>
            ) : <p className="journal-empty">No hints yet — a compass or a scouting item writes here.</p>)}
          </div>
          <ModalButton look="cancel" onClick={close}>Close</ModalButton>
        </ModalFrame>
      </div>
    </div>
  );
}
