import { useCallback, useRef, useState } from 'react';
import type { ActiveEffect, TeamView } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { chipCapacity, dropLines, effectsShown, visibleDrops } from './teamPanel';
import { itemIcon } from './itemIcon';

/**
 * Team Activity & Active Effects (team-panel-01/02, owner spec docs/TEAM-ACTIVITY-PANEL.md): a secondary HUD panel
 * under the hotbar — the team's latest tracked drops on the left, its active effects on the right (part 2); side by
 * side on wide screens, stacked on narrow ones. Effects render generically as ONE row of icon chips (team-panel-03, owner
 * 2026-10-04 "lets go with the icons"): icon, × count, a pixel progress bar only when the effect has a target, a rim by how
 * it ends; name, description and condition in a tooltip on hover / focus. Own team only: everything here comes from the
 * own TeamView.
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
        {effects.length === 0 ? <p className="team-panel-empty">No active effects</p> : <EffectChips effects={effects} />}
      </div>
    </section>
  );
}

/** Play-screen layout (FEATURES #36, owner 2026-10-20): the active-effects card on its own, for the right column — the
 * latest-drops section leaves the play screen. */
export function ActiveEffectsCard({ view }: { view: TeamView }) {
  const effects = view.activeEffects ?? [];
  return (
    <section className="team-panel-section team-effects" aria-label="Active effects">
      <h3>Active effects</h3>
      {effects.length === 0 ? <p className="team-panel-empty">No active effects</p> : <EffectChips effects={effects} />}
    </section>
  );
}

/** team-panel-03: the effects as one row of chips that fits its width; the rest behind a "+N" chip (its tooltip names them). */
function EffectChips({ effects }: { effects: readonly ActiveEffect[] }) {
  const [capacity, setCapacity] = useState(effects.length);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: HTMLUListElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setCapacity(chipCapacity(el.clientWidth));
    measure();
    observer.current = new ResizeObserver(measure);
    observer.current.observe(el);
  }, []);
  const { shown, more } = effectsShown(effects, capacity);
  const rest = effects.slice(shown.length);
  return (
    <ul className="effect-chips" ref={ref}>
      {shown.map((e) => {
        const pct = e.target !== undefined ? Math.min(100, Math.round(((e.progress ?? 0) / Math.max(1, e.target)) * 100)) : null;
        return (
          <li key={e.id} className={`effect-chip ends-${e.expiresOn}`} tabIndex={0} aria-label={`${e.name}${e.count !== undefined && e.count > 1 ? ` ×${e.count}` : ''}: ${e.description}`}>
            <img src={itemIcon(e.icon)} alt="" width={48} height={48} draggable={false} />
            {e.count !== undefined && e.count > 1 && <span className="effect-chip-count">{e.count}</span>}
            {pct !== null && (
              <span className="effect-chip-bar" role="progressbar" aria-valuemin={0} aria-valuemax={e.target} aria-valuenow={e.progress ?? 0}>
                <span style={{ width: `${pct}%` }} />
              </span>
            )}
            <span className="effect-tip" role="tooltip">
              <span className="effect-tip-name">{e.name}{e.count !== undefined && e.count > 1 && ` ×${e.count}`}</span>
              <span className="effect-tip-desc">{e.description}</span>
              {pct !== null && <span className="effect-tip-progress">{e.progress ?? 0} / {e.target}</span>}
              {e.condition && <span className="effect-tip-cond">{e.condition}</span>}
            </span>
          </li>
        );
      })}
      {more > 0 && (
        <li className="effect-chip effect-chip-more" tabIndex={0} aria-label={`${more} more: ${rest.map((e) => e.name).join(', ')}`}>
          +{more}
          <span className="effect-tip" role="tooltip">
            {rest.map((e) => <span key={e.id} className="effect-tip-name">{e.name}</span>)}
          </span>
        </li>
      )}
    </ul>
  );
}
