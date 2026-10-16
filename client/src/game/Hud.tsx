import { itemDef, itemName, type TeamView } from '@runecrawl/shared';
import { itemIcon, UNKNOWN_ICON } from './itemIcon';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { HOTBAR_SLOTS } from './Hotbar';
import { HUD_EDGE, HUD_ICON, HOTBAR_ICON, hudLayout, plaqueFor } from './hud';

/**
 * The HUD (hud-01): a small pixel plaque in the hotbar row with the current room's task and progress — the game's own
 * answer to "what do I need here?", so the text panel's task line can go (owner: no text lists on the play screen).
 */
export function TaskPlaque({ view }: { view: TeamView }) {
  // ca-07: a running Hall trial counts down, so the plaque re-renders every few seconds while one runs
  const running = view.rooms.find((r) => r.id === view.state.currentRoom)?.hall?.run?.state === 'active';
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0), t = window.setInterval(tick, 5000);
    return () => { window.clearTimeout(first); window.clearInterval(t); };
  }, [running]);
  const p = plaqueFor(view, now);
  if (!p) return null;
  return (
    <div className="hud-plaque" role="status" aria-label={`Task: ${p.title}`} title={p.title}>
      <span className="hud-title">{p.title}</span>
      {'state' in p ? (
        <span className="hud-state">{p.state}</span>
      ) : (
        p.lines.map((group, gi) => (
          <span key={gi} className="hud-group">
            {gi > 0 && <span className="hud-or">or</span>}
            {group.map((l, i) => (
              <span key={i} className={`hud-line${l.done ? ' is-done' : ''}${l.modified ? ' is-modified' : ''}`}>
                <span className="hud-label">{l.label}</span> <span className="hud-count">{l.count}</span>
              </span>
            ))}
          </span>
        ))
      )}
    </div>
  );
}

/**
 * The hotbar's right-hand side (hud-02): armed items (Scavenger Bag, Greedy Hands, Mimic Lure) as dim markers with a
 * green edge, and the glowing "a reward waits" bag while an offer is open — tapping it brings the RewardModal back.
 */
export function HudSide({ view, onOpenReward }: { view: TeamView; onOpenReward?: () => void }) {
  const armed = view.state.armed ?? [];
  const waiting = view.pendingRewards?.length ?? 0;
  if (armed.length === 0 && waiting === 0) return null;
  return (
    <div className="hud-side">
      {armed.map((item) => (
        <span key={item} className="hud-armed" role="img" aria-label={`${itemName(item)} armed`} title={`${itemName(item)} — armed. ${itemDef(item)?.description ?? ''}`.trim()}>
          <img src={itemIcon(item)} alt="" draggable={false} />
        </span>
      ))}
      {waiting > 0 && onOpenReward && (
        <button type="button" className="hud-reward" onClick={onOpenReward} title={waiting === 1 ? 'A reward waits — tap to open it' : `${waiting} rewards wait — tap to open them`} aria-label="Open your reward">
          <img src={`/art/ui/${UNKNOWN_ICON}.png`} alt="" draggable={false} />
          {waiting > 1 && <span className="hotbar-count">{waiting}</span>}
        </button>
      )}
    </div>
  );
}

/**
 * hud-05: measure the HUD row and hand back the CSS variables that scale its slots, icons and plaque together
 * (`--hud-slot`, `--hud-icon`; see `hudLayout`), plus how many hotbar slots fit. The vars are undefined at the default
 * size so the stylesheet's media queries decide.
 */
export function useHudScale(): [(el: HTMLDivElement | null) => void, CSSProperties | undefined, number] {
  const [layout, setLayout] = useState({ slot: 0, slots: HOTBAR_SLOTS });
  const observer = useRef<ResizeObserver | null>(null);
  // a callback ref: the row is rendered only once the game view is in, so an effect on mount would find no node
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === 'undefined') { setLayout({ slot: 0, slots: HOTBAR_SLOTS }); return; }
    const measure = () => setLayout((was) => { const now = hudLayout(el.clientWidth, HOTBAR_SLOTS); return now.slot === was.slot && now.slots === was.slots ? was : now; });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    observer.current = ro;
  }, []);
  const { slot } = layout;
  const vars = slot ? ({ '--hud-slot': `${slot}px`, '--hud-icon': `${HUD_ICON}px`, '--hotbar-icon': `${HOTBAR_ICON}px`, '--hud-edge': `${HUD_EDGE}px` } as CSSProperties) : undefined;
  return [ref, vars, layout.slots];
}
