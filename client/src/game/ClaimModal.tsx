import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { caById, type ClaimKind, type TeamView } from '@runecrawl/shared';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from './ModalFrame';
import { OsrsIcon } from './Hud';

/**
 * manual-upload-approval (owner 2026-11-28): Dink missed a drop, a kill or a Combat Achievement — the player claims it
 * with ONE screenshot that shows the day's password in the game chat. It counts for nothing until an admin accepts it.
 * Opened from the small button under the task card, in the approved modal frame.
 */

/** The player's own calendar day, `YYYY-MM-DD`: the password they see is the one of their day. */
export const localDay = (d = new Date()): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const todaysPassword = (view: TeamView, day = localDay()): string | null => view.passwords?.find((p) => p.day === day)?.password ?? null;

/** A claim's name as the player reads it (a CA by its OSRS name). */
export const claimLabel = (kind: ClaimKind, name: string): string => (kind === 'ca' ? caById(name)?.name ?? name : kind === 'kill' ? `${name} kill` : name);

/** The choices in one list: `kind|name`. */
export function claimOptions(view: TeamView): { value: string; label: string; group: string }[] {
  const c = view.claimChoices;
  if (!c) return [];
  return [
    ...c.items.map((n) => ({ value: `item|${n}`, label: n, group: 'Drops' })),
    ...c.kills.map((n) => ({ value: `kill|${n}`, label: claimLabel('kill', n), group: 'Kills' })),
    ...c.cas.map((n) => ({ value: `ca|${n}`, label: claimLabel('ca', n), group: 'Combat Achievements' })),
  ];
}

/** The server's refusal in plain words. */
export const CLAIM_ERRORS: Record<string, string> = {
  'no-image': 'Add a screenshot first.',
  'not-an-image': 'That file is not a picture. Use a PNG or JPG screenshot.',
  'image-too-big': 'That picture is too big. The limit is 8 MB.',
  'not-claimable': 'That does not count for your task right now.',
  'bad-quantity': 'The amount must be a whole number of 1 or more.',
  'outside-event': 'The event is not running.',
};

export interface ClaimInput { kind: ClaimKind; name: string; quantity: number; image: File }

export function ClaimModal({ view, onSend, onClose }: { view: TeamView; onSend: (c: ClaimInput) => Promise<string | null>; onClose: () => void }) {
  const titleId = useId();
  const options = useMemo(() => claimOptions(view), [view]);
  const [picked, setPick] = useState(options[0]?.value ?? '');
  const pick = options.some((o) => o.value === picked) ? picked : options[0]?.value ?? ''; // the view changed under the modal: back to the first choice
  const [quantity, setQuantity] = useState('1');
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  const password = todaysPassword(view);
  const kind = pick.split('|')[0] as ClaimKind;
  const take = (f: File | null | undefined) => { if (f && f.type.startsWith('image/')) { setImage(f); setError(null); } else if (f) setError(CLAIM_ERRORS['not-an-image']!); };
  const step = (d: number) => setQuantity((q) => String(Math.max(1, (Number.parseInt(q, 10) || 1) + d)));
  const send = async () => {
    if (!pick) return;
    if (!image) { setError(CLAIM_ERRORS['no-image']!); return; }
    const q = kind === 'item' ? Number(quantity) : 1;
    if (!Number.isInteger(q) || q < 1) { setError(CLAIM_ERRORS['bad-quantity']!); return; }
    setSending(true);
    setError(null);
    const refused = await onSend({ kind, name: pick.slice(kind.length + 1), quantity: q, image });
    setSending(false);
    if (refused) setError(CLAIM_ERRORS[refused] ?? `It did not go through: ${refused}.`);
  };
  // arrow keys walk the choices, like a radio group
  const onListKey = (e: KeyboardEvent) => {
    const i = options.findIndex((o) => o.value === pick), d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!d || i < 0) return;
    e.preventDefault();
    const next = options[(i + d + options.length) % options.length]!;
    setPick(next.value);
    list.current?.querySelector<HTMLElement>(`[data-value="${CSS.escape(next.value)}"]`)?.focus();
  };
  const waiting = view.claims ?? [];

  return (
    <div className="modal-backdrop" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-room modal-claim"
        onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); onClose(); } }}
        onPaste={(e) => { const f = [...e.clipboardData.files].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); take(f); } }} // a RuneLite screenshot straight from the clipboard
      >
        <ModalFrame>
          <ModalPlaque><span id={titleId}>Claim a missed drop</span></ModalPlaque>
          <ModalPanel>
            <span className="claim-text">Dink missed it? One screenshot per drop, kill or Combat Achievement. It counts once an admin accepts it.</span>
          </ModalPanel>
          {options.length ? (
            <div className="claim-form">
              <div className="claim-col">
              <span className="claim-head" id={`${titleId}-what`}>What did Dink miss?</span>
              <div ref={list} className="claim-inset claim-list" role="radiogroup" aria-labelledby={`${titleId}-what`} onKeyDown={onListKey}>
                {options.map((o) => (
                  <button
                    key={o.value} type="button" role="radio" aria-checked={o.value === pick} tabIndex={o.value === pick ? 0 : -1} data-value={o.value}
                    className={`claim-choice${o.value === pick ? ' is-on' : ''}`} onClick={() => setPick(o.value)}
                  >
                    <OsrsIcon item={o.group === 'Drops' ? o.label : undefined} /> {/* kills and CAs keep the empty box, so the names stay in one column */}
                    <span className="claim-choice-name">{o.label}</span>
                  </button>
                ))}
              </div>
              {kind === 'item' && (
                <div className="claim-amount">
                  <span className="claim-head" id={`${titleId}-amount`}>Amount</span>
                  <button type="button" className="claim-step" aria-label="one less" onClick={() => step(-1)}>−</button>
                  <input className="claim-inset claim-count" aria-labelledby={`${titleId}-amount`} inputMode="numeric" value={quantity} onChange={(e) => setQuantity(e.target.value.replace(/[^0-9]/g, ''))} />
                  <button type="button" className="claim-step" aria-label="one more" onClick={() => step(1)}>+</button>
                </div>
              )}
              </div>
              <div className="claim-col">
              <span className="claim-head">Screenshot</span>
              <label
                className={`claim-inset claim-drop${dragging ? ' is-over' : ''}${image ? ' has-image' : ''}`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)}
                onDrop={(e) => { e.preventDefault(); setDragging(false); take(e.dataTransfer.files[0]); }}
              >
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => take(e.target.files?.[0])} />
                {preview ? <img className="claim-preview" src={preview} alt="The screenshot you picked" /> : <span className="claim-drop-hint">Click to pick a screenshot,<br />drop it here, or paste it (Ctrl+V)</span>}
              </label>
              <span className="claim-password">
                {password ? <>Today&apos;s password must be readable in the game chat: <b>{password}</b></> : <span className="is-missing">There is no password for today yet. Ask an admin.</span>}
              </span>
              {error && <span className="claim-error" role="alert">{error}</span>}
              </div>
            </div>
          ) : (
            <ModalPanel><span className="claim-text">Nothing your team can claim right now.</span></ModalPanel>
          )}
          {waiting.length > 0 && (
            <span className="claim-waiting">
              Waiting for a check: {waiting.map((c) => `${claimLabel(c.kind, c.name)}${c.quantity > 1 ? ` ×${c.quantity}` : ''}`).join(', ')}
            </span>
          )}
          <ModalDivider />
          {options.length > 0 && <ModalButton look="use" disabled={sending || !image} onClick={() => void send()}>{sending ? 'Sending…' : 'Send'}</ModalButton>}
          <ModalButton look="cancel" onClick={onClose}>{options.length ? 'Cancel' : 'Close'}</ModalButton>
        </ModalFrame>
      </div>
    </div>
  );
}

/** The small button under the task card (no new panel): opens the claim; shows when a claim waits. */
export function ClaimButton({ view, onOpen }: { view: TeamView; onOpen: () => void }) {
  const waiting = view.claims?.length ?? 0;
  const can = !!view.claimChoices && (view.claimChoices.items.length + view.claimChoices.kills.length + view.claimChoices.cas.length) > 0;
  if (!waiting && !can) return null;
  return (
    <button type="button" className="claim-open" onClick={onOpen} title="Claim a drop, kill or Combat Achievement that Dink missed, with a screenshot">
      {waiting ? `${waiting} screenshot${waiting > 1 ? 's' : ''} waiting for a check` : 'Dink missed a drop?'}
    </button>
  );
}
