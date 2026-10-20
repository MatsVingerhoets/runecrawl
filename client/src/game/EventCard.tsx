import { useEffect, useId, useRef } from 'react';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from './ModalFrame';

/**
 * Play-screen layout (FEATURES #36, owner 2026-10-20): the event card at the top of the right column — event name, time
 * left, number of teams and the own team's rank (rooms cleared across every labyrinth until a team beats the end boss,
 * then finish order), with a Rules button that opens the rules scroll on demand.
 */
export function EventCard({ name, endsAt, teams, rank, onRules }: { name: string; endsAt: string | null; teams: number; rank: number | null; onRules: () => void }) {
  return (
    <section className="event-card" aria-label="Event">
      <h3>{name}</h3>
      <dl className="event-facts">
        <div><dt>Ends in</dt><dd>{endsAt ? timeLeft(endsAt) : '—'}</dd></div>
        <div><dt>Teams</dt><dd>{teams}</dd></div>
        <div><dt>Your rank</dt><dd>{rank ? `${ordinal(rank)} of ${teams}` : '—'}</dd></div>
      </dl>
      <button type="button" className="event-rules" onClick={onRules}>Rules</button>
    </section>
  );
}

/** "2d 4h", "5h 12m", "12m"; "ended" once past. */
export function timeLeft(endsAt: string, now: number = Date.now()): string {
  const min = Math.floor((Date.parse(endsAt) - now) / 60_000);
  if (!(min > 0)) return 'ended';
  const d = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  return d > 0 ? `${d}d ${h}h` : h > 0 ? `${h}h ${m}m` : `${m}m`;
}
const ordinal = (n: number) => `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

/** The rules scroll — placeholder text for now (owner 2026-10-20), in the approved modal frame. */
export function RulesModal({ onClose }: { onClose: () => void }) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  useEffect(() => { dialog.current?.querySelector<HTMLElement>('button')?.focus(); }, []);
  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-room" onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } }}>
        <ModalFrame>
          <ModalPlaque><span id={titleId}>Rules</span></ModalPlaque>
          <ModalPanel>
            Placeholder rules. Explore the labyrinths room by room: each room holds a boss task — finish it in RuneScape and Dink reports it. Cleared rooms open the way on and may give an item for the hotbar. Beat the end boss to finish; the first team through ranks highest.
          </ModalPanel>
          <ModalDivider />
          <ModalButton look="cancel" onClick={onClose}>Close</ModalButton>
        </ModalFrame>
      </div>
    </div>
  );
}
