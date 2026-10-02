import type { FeedEntry } from '@runecrawl/shared';
import { agoLabel } from './ago';

/**
 * The team's event feed (sys-11): what happened to the team, newest first, as a collapsible list under the board — never
 * over it (owner rule). Own actions are dimmer; a rival's action on the team is the bright line (it also toasts once).
 */
export function Feed({ entries }: { entries: readonly FeedEntry[] }) {
  if (entries.length === 0) return null;
  return (
    <details className="feed" open>
      <summary>What happened ({entries.length})</summary>
      <ul>
        {entries.map((e) => (
          <li key={e.id} className={e.mine ? 'feed-mine' : 'feed-theirs'}>
            <span className="feed-time">{agoLabel(e.at)}</span> {e.text}
          </li>
        ))}
      </ul>
    </details>
  );
}

/** One short notice for a rival's action on the team (sys-11); goes away by itself or on tap. */
export function Toast({ entry, onClose }: { entry: FeedEntry; onClose: () => void }) {
  return (
    <div className="toast" role="status" onClick={onClose}>
      {entry.text}
    </div>
  );
}
