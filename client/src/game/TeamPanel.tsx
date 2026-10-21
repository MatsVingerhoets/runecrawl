import { useCallback, useRef, useState } from 'react';
import type { ActiveEffect, TeamView } from '@runecrawl/shared';
import { chipCapacity, effectsShown } from './teamPanel';
import { itemIcon } from './itemIcon';

/** Active effects (team-panel-02/03), a card in the play screen's right column (FEATURES #36, owner 2026-10-20). The
 * latest-drops section that sat beside it is gone (layout-04): the task card's drop checklist replaced it. */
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
