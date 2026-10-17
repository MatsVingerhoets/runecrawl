import type { RoomView, TeamView } from '@runecrawl/shared';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { AnvilForge } from './AnvilForge';
import { JokerSwap } from './JokerSwap';
import { AltarOffer } from './AltarOffer';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque } from './ModalFrame';
import { altarOfferAction, anvilForgeAction, jokerSwapAction, ROOM_CONTENT, ROOM_MODAL_START, roomModalStep, type ModalKind, type RoomActionDef, type RoomModalEvent } from './specialRoom';

const CLOSE_MS = 120;
/** Longer labels (a Hall trial's CA name, ca-07) drop to the font's 2× grid so they stay on one line in the 272-px button. */
const LONG_LABEL = 16;

interface SpecialRoomModalProps {
  view: TeamView;
  room: RoomView & { kind: ModalKind };
  /** Sends one action; resolves true when the server took it, or with the refusal's reason. */
  onAction: (action: RoomActionDef) => Promise<true | { reason: string }>;
  /** "Leave it": the modal hides until the team taps its own room (or enters another special room). */
  onClose: () => void;
  /** room-types-16: an `aim` action (the portal's Travel) hands over to the board pick. */
  onAim?: (action: RoomActionDef) => void;
  /** room-types-16: the board pick came back — the modal opens on its confirm; Back returns to the pick (`onBack`). */
  confirm?: RoomActionDef;
  onBack?: () => void;
}

/**
 * The special room modal (room-types-03; owner 2026-10-11: a modal in the approved frame, never a panel during play).
 * Opens when the team stands in a special room; every action goes through a confirm step listing what is spent and
 * gained, and one request at a time. Content per kind comes from `ROOM_CONTENT`.
 */
export function SpecialRoomModal({ view, room, onAction, onClose, onAim, confirm, onBack }: SpecialRoomModalProps) {
  const [closing, setClosing] = useState(false);
  const [m, setM] = useState(() => (confirm ? roomModalStep(ROOM_MODAL_START, { type: 'pick', action: confirm }).state : ROOM_MODAL_START));
  const [picked, setPicked] = useState<string[]>([]); // room-types-08 / 09: the items laid on the anvil or handed to the joker, kept across Back
  const state = useRef(m);
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const content = ROOM_CONTENT[room.kind];
  const actions = content.actions(view, room);
  const close = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(onClose, CLOSE_MS + 40);
    return () => clearTimeout(t);
  }, [closing, onClose]);

  // the reducer runs on a ref too, so a double click inside one frame still sees the lock
  const step = useCallback((e: RoomModalEvent) => {
    const advance = (ev: RoomModalEvent) => {
      const r = roomModalStep(state.current, ev);
      state.current = r.state;
      setM(r.state);
      return r.send;
    };
    const send = advance(e);
    if (send) void onAction(send).then((res) => {
      if (res === true) setPicked([]);
      advance(res === true ? { type: 'done' } : { type: 'refused', reason: res.reason });
    });
  }, [onAction]);

  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    opener.current = document.activeElement;
    return () => { if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus(); };
  }, []);
  useEffect(() => { dialog.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }, [m.stage]);
  const back = () => { if (onBack && !m.busy) onBack(); else step({ type: 'back' }); };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); if (m.stage === 'confirm') back(); else close(); return; }
    if (e.key !== 'Tab' || !dialog.current) return;
    const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled)'));
    if (focusable.length === 0) return;
    const first = focusable[0]!, last = focusable[focusable.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const ask = m.reason ?? content.ask?.(view, room) ?? (actions.length ? 'What will you do?' : 'Nothing to do here yet.');
  return (
    <div className={`modal-backdrop${closing ? ' is-closing' : ''}`} onPointerDown={(e) => { if (e.target === e.currentTarget && !m.busy) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-room" onKeyDown={onKeyDown}>
        <ModalFrame>
          {content.icon ? (
            <div className="modal-room-icon"><img id={titleId} src={`/art/ui/${content.icon}.png`} alt={content.title} title={content.title} width={96} height={96} /></div>
          ) : (
            <ModalPlaque><span id={titleId}>{content.title}</span></ModalPlaque>
          )}
          {m.stage === 'confirm' && m.action ? (
            <>
              {m.action.sure ? (
                <ModalPanel><p className="modal-sure">{m.busy ? 'One moment…' : m.action.sure}</p></ModalPanel>
              ) : (
                <>
                  <ModalPanel>
                    {m.action.spend.length > 0 && <p className="modal-trade"><b>You give:</b> {m.action.spend.join(', ')}</p>}
                    <p className="modal-trade"><b>You get:</b> {m.action.gain.length ? m.action.gain.join(', ') : 'nothing'}</p>
                  </ModalPanel>
                  <ModalDivider />
                  <p className="modal-ask">{m.busy ? 'One moment…' : `${m.action.label}?`}</p>
                </>
              )}
              <ModalButton look="use" disabled={m.busy} onClick={() => step({ type: 'confirm' })}>Confirm</ModalButton>
              <ModalButton look="cancel" disabled={m.busy} onClick={back}>Back</ModalButton>
            </>
          ) : (
            <>
              <ModalPanel>{content.text(room, view)}</ModalPanel>
              <ModalDivider />
              {room.kind === 'anvil' && (room.anvil?.usesLeft ?? 0) > 0 ? (
                <AnvilForge view={view} picked={picked} onPicked={setPicked} reason={m.reason} onForge={() => step({ type: 'pick', action: anvilForgeAction(picked) })} />
              ) : room.kind === 'altar' && room.altar && room.altar.usesLeft > 0 ? (
                <AltarOffer view={view} room={room} picked={picked} onPicked={setPicked} reason={m.reason} onOffer={() => step({ type: 'pick', action: altarOfferAction(picked[0]!) })} />
              ) : room.kind === 'joker' && (room.joker?.usesLeft ?? 0) > 0 ? (
                <JokerSwap view={view} picked={picked} onPicked={setPicked} reason={m.reason} onSwap={() => step({ type: 'pick', action: jokerSwapAction(picked[0]!) })} />
              ) : (
                <p className={`modal-ask${m.reason ? ' is-refused' : ''}`}>{ask}</p>
              )}
              {actions.map((a, i) => (
                <div key={`${a.id}-${i}`}>
                  <ModalButton look={a.look ?? 'use'} disabled={!!a.disabled} onClick={() => (a.aim ? onAim?.(a) : step({ type: 'pick', action: a }))}>{a.label.length > LONG_LABEL ? <span className="modal-button-long">{a.label}</span> : a.label}</ModalButton>
                  {a.note && <p className="modal-note">{a.note}</p>}
                </div>
              ))}
              {actions.filter((a) => a.disabled).map((a) => <p key={`${a.id}-why`} className="modal-reason">{a.label}: {a.disabled}</p>)}
              <ModalButton look="cancel" onClick={close}>{content.close ?? 'Leave it'}</ModalButton>
            </>
          )}
        </ModalFrame>
      </div>
    </div>
  );
}
