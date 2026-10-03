import { useState } from 'react';
import type { TeamView } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { dropLines, visibleDrops } from './teamPanel';

/**
 * Team Activity & Active Effects (team-panel-01/02, owner spec docs/TEAM-ACTIVITY-PANEL.md): a secondary HUD panel
 * under the hotbar — the team's latest tracked drops on the left, its active effects on the right (part 2); side by
 * side on wide screens, stacked on narrow ones. Own team only: everything here comes from the own TeamView.
 */
export function TeamPanel({ view }: { view: TeamView }) {
  const [expanded, setExpanded] = useState(false);
  const list = view.recentDrops ?? { visible: 6, drops: [] };
  const { shown, hidden } = visibleDrops(list, expanded);
  return (
    <section className="team-panel" aria-label="Team activity and active effects">
      <div className="team-panel-section team-drops">
        <h3>Latest team drops</h3>
        {shown.length === 0 ? (
          <p className="team-panel-empty">No tracked drops yet</p>
        ) : (
          <ul className={`drop-list${expanded ? ' is-expanded' : ''}`}>
            {shown.map((d) => {
              const l = dropLines(d, agoLabel(d.at));
              return (
                <li key={d.id} className={`drop-entry rarity-${d.rarity}`}>
                  <span className="drop-player">{d.playerName}</span>
                  <span className="drop-item">{l.item}</span>
                  <span className="drop-meta">{l.meta}</span>
                </li>
              );
            })}
          </ul>
        )}
        {(hidden > 0 || expanded) && (
          <button type="button" className="team-panel-more" onClick={() => setExpanded((e) => !e)}>
            {expanded ? 'Fewer' : `Older (${hidden})`}
          </button>
        )}
      </div>
      <div className="team-panel-section team-effects">
        <h3>Active effects</h3>
        <p className="team-panel-empty">No active effects</p> {/* team-panel-02 fills this section */}
      </div>
    </section>
  );
}
