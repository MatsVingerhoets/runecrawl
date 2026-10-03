import { useEffect, useState } from 'react';
import { agoLabel } from './ago';
import { historyLine } from './rewardText';

export interface HistoryRow {
  id: string;
  at: string;
  source: string;
  pool: string | null;
  rarity: string;
  items: { item: string; rarity: string }[];
  modifiers: string[];
  auto: boolean;
  by: string | null;
}

/**
 * The team's own rewards (reward-07): a collapsed list under the feed, loaded when opened and refreshed while open
 * whenever the view changes (`rev`). Own team only — the server scopes the route by the session, never by a param.
 */
/** Loads the team's reward history while `open`, again whenever `rev` changes (hud-03: shared by the panel and the journal). */
export function useRewardHistory(open: boolean, rev: number): { rows: HistoryRow[] | null; error: string | null } {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch('/api/game/rewards/history?limit=50')
      .then(async (res) => {
        if (!active) return;
        if (res.ok) setRows(((await res.json()) as { rows: HistoryRow[] }).rows);
        else setError(`cannot load rewards (HTTP ${res.status})`);
      })
      .catch(() => active && setError('cannot load rewards'));
    return () => {
      active = false;
    };
  }, [open, rev]);
  return { rows, error };
}

export function RewardHistory({ rev }: { rev: number }) {
  const [open, setOpen] = useState(false);
  const { rows, error } = useRewardHistory(open, rev);
  return (
    <details className="feed history" onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>Your rewards{rows ? ` (${rows.length})` : ''}</summary>
      {error && <p className="bad">{error}</p>}
      {rows && rows.length === 0 && <p className="hint">Nothing yet — clear a Monster Room.</p>}
      {rows && rows.length > 0 && (
        <ul>
          {rows.map((r) => (
            <li key={r.id} className={`feed-mine rarity-${r.rarity}`}>
              <span className="feed-time">{agoLabel(r.at)}</span> {historyLine(r)}
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
