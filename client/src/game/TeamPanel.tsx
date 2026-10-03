import { useState } from 'react';
import type { TeamView } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { dropLines, visibleDrops } from './teamPanel';
import { itemIcon } from './itemIcon';

/**
 * Team Activity & Active Effects (team-panel-01/02, owner spec docs/TEAM-ACTIVITY-PANEL.md): a secondary HUD panel
 * under the hotbar — the team's latest tracked drops on the left, its active effects on the right (part 2); side by
 * side on wide screens, stacked on narrow ones. Effects render generically: icon, name (× count), description, a
 * pixel progress bar only when the effect has a target, the trigger condition in muted text. Own team only: everything here comes from the own TeamView.
 */
export function TeamPanel({ view }: { view: TeamView }) {
  const [expanded, setExpanded] = useState(false);
  const list = view.recentDrops ?? { visible: 6, drops: [] };
  const { shown, hidden } = visibleDrops(list, expanded);
  const effects = view.activeEffects ?? []; // team-panel-02: generic rows, every effect is data from the shared derivation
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
        {effects.length === 0 ? (
          <p className="team-panel-empty">No active effects</p>
        ) : (
          <ul className="effect-list">
            {effects.map((e) => (
              <li key={e.id} className={`effect-entry effect-${e.expiresOn}`}>
                <img className="effect-icon" src={itemIcon(e.icon, '_m')} alt="" width={20} height={20} />
                <span className="effect-name">
                  {e.name}
                  {e.count !== undefined && e.count > 1 && <span className="effect-count"> ×{e.count}</span>}
                </span>
                <span className="effect-desc">{e.description}</span>
                {e.target !== undefined && (
                  <span className="effect-progress" role="progressbar" aria-valuemin={0} aria-valuemax={e.target} aria-valuenow={e.progress ?? 0}>
                    <span className="effect-bar"><span className="effect-fill" style={{ width: `${Math.min(100, Math.round(((e.progress ?? 0) / Math.max(1, e.target)) * 100))}%` }} /></span>
                    <span className="effect-numbers">{e.progress ?? 0} / {e.target}</span>
                  </span>
                )}
                {e.condition && <span className="effect-cond">{e.condition}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
