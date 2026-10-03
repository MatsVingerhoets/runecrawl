import type { TeamView } from '@runecrawl/shared';
import { plaqueFor } from './hud';

/**
 * The HUD (hud-01): a small pixel plaque in the hotbar row with the current room's task and progress — the game's own
 * answer to "what do I need here?", so the text panel's task line can go (owner: no text lists on the play screen).
 */
export function TaskPlaque({ view }: { view: TeamView }) {
  const p = plaqueFor(view);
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
