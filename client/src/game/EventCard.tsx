import { useEffect, useId, useRef, useState } from 'react';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from './ModalFrame';

/**
 * Play-screen layout (FEATURES #36, owner 2026-10-20): the event card at the top of the right column — the event name, its
 * start and end, and a live countdown (days, hours, minutes, seconds) to the end, or to the start before it begins. The
 * team count and rank left the card (owner: the legend already shows every team). The rules open from the header navigation.
 */
export function EventCard({ name, startsAt, endsAt }: { name: string; startsAt: string | null; endsAt: string | null }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const before = startsAt !== null && Date.parse(startsAt) > now;
  const target = before ? startsAt : endsAt;
  return (
    <section className="event-card" aria-label="Event">
      <h3>{name}</h3>
      <dl className="event-facts">
        <div><dt>Starts</dt><dd>{startsAt ? eventDate(startsAt) : '—'}</dd></div>
        <div><dt>Ends</dt><dd>{endsAt ? eventDate(endsAt) : '—'}</dd></div>
      </dl>
      <div className="event-timer">
        <span className="event-timer-label">{before ? 'Starts in' : 'Ends in'}</span>
        <span className="event-timer-value">{target ? countdown(target, now) : '—'}</span>
      </div>
    </section>
  );
}

/** "Sat 24 Oct, 18:00" in the player's own time zone. */
export const eventDate = (iso: string): string =>
  new Date(iso).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/** "2d 04h 12m 09s" until `iso`; "ended" once it has passed. */
export function countdown(iso: string, now: number = Date.now()): string {
  const total = Math.floor((Date.parse(iso) - now) / 1000);
  if (!(total > 0)) return 'ended';
  const d = Math.floor(total / 86_400), h = Math.floor((total % 86_400) / 3600), m = Math.floor((total % 3600) / 60), sec = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d}d ${pad(h)}h ${pad(m)}m ${pad(sec)}s`;
}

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
