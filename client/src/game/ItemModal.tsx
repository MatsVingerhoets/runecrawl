import { itemDef, itemName, type ContractCard, type TeamView, type TeamToken } from '@runecrawl/shared';
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { itemIcon } from './itemIcon';
import { modalState, rarityLabel, type ModalState } from './itemModal';
import { pouchedCount, pouchedNote, type ItemChoice, type TargetKind, type TeamChoice } from './hotbarUse';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque, ModalSprite } from './ModalFrame';

/** How long the close fade runs (styles.css `modal-fade-out`); a timer backs the animationend event up. */
const CLOSE_MS = 120;

interface ItemModalProps {
  item: string;
  view: TeamView;
  /** Called once the close fade has finished: unmount the modal. */
  onClose: () => void;
  onUseKey: (to: string) => void;
  /** `target` when the modal picked one itself (a direction, sys-13). */
  onUseItem: (item: string, target?: Record<string, string>) => void;
  /** The item needs a place: the board's select mode opens with these rooms (sys-12). */
  onSelectTarget?: (item: string, targetKind: TargetKind, valid: string[]) => void;
  /** Second visit after the board pick (sys-12, owner: every item confirms in the modal): the chosen place by name; Use item fires `onUseTarget`. */
  confirmTarget?: { label: string };
  onUseTarget?: () => void;
  /** The other teams of the event (own token left out): the team step's choices (sys-13). */
  rivals?: readonly TeamToken[];
  /** Sealed Pouch's take-out (item-08): offered for an item with a sealed unit, confirmed in its own step. */
  onTakeOut?: (item: string) => void;
  /** Blood Contract (contract-04): asks the server for the team's three offered tasks; they arrive in `view.state.contractOffer`. */
  onContractOffer?: () => void;
  /** Gets focus back when the modal closes (the hotbar slot; a tap does not focus a button on iOS, so it is passed). */
  returnFocus?: HTMLElement | null;
  /** dev captures (`/preview?scene=item-modal`): forced button faces, the door-choice step with sample doors */
  preview?: { pressed?: boolean; hover?: boolean; doors?: boolean };
}

/**
 * The item-use modal (item-modal-03, art/ITEM-MODAL.md §1): one component for every item, texts from the registry.
 * A hotbar tap opens it and nothing is used before Use item; Cancel, Escape and a tap on the backdrop consume nothing.
 * Keys with several fitting doors ask which one after Use item (the door step replaces the buttons). Focus is
 * trapped inside and returns to the slot that opened it; the pieces are the approved ModalFrame parts.
 */
/** The ask line for an item used on a place (sys-12): the board does the picking after the button. */
type Step = 'confirm' | 'doors' | 'direction' | 'team' | 'item' | 'take-out' | 'contract-task';
/** "about 2 hours", "about 1 h 45 min": a contract task's size for a team of four (contractMinutes). */
export const contractTime = (minutes: number): string => {
  const h = Math.floor(minutes / 60), m = Math.round((minutes % 60) / 5) * 5;
  const [hh, mm] = m === 60 ? [h + 1, 0] : [h, m];
  return hh === 0 ? `about ${mm} min` : mm === 0 ? `about ${hh} ${hh === 1 ? 'hour' : 'hours'}` : `about ${hh} h ${mm} min`;
};
const TARGET_ASK: Record<TargetKind, string> = { room: 'Pick a room on the board.', 'known-chest': 'Pick a chest on the board.', 'adjacent-gate': 'Pick a locked door next to you.' };

export function ItemModal({ item, view, onClose, onUseKey, onUseItem, onSelectTarget, confirmTarget, onUseTarget, rivals = [], onTakeOut, onContractOffer, returnFocus, preview }: ItemModalProps) {
  const def = itemDef(item);
  const live: ModalState = confirmTarget ? { kind: 'use-target' } : modalState(view, item, rivals);
  const state = preview?.doors ? { kind: 'doors' as const, doors: [{ to: 'n', label: 'The north door' }, { to: 'e', label: 'The east door' }] } : live;
  const [step, setStep] = useState<Step>(preview?.doors ? 'doors' : 'confirm');
  // a pick made inside the modal (direction step): the confirm visit names it; Cancel there goes back to the step
  const [picked, setPicked] = useState<{ label: string; target: Record<string, string>; back: Step } | null>(null);
  // contract-04: the task picked in the Blood Contract's first step; the team step follows
  const [task, setTask] = useState<ContractCard | null>(null);
  const offer = view.state.contractOffer ?? null;
  const [closing, setClosing] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();

  // close = fade out, then tell the parent to unmount; focus goes back to the hotbar slot
  const close = useCallback(() => setClosing(true), []);
  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(onClose, CLOSE_MS + 40);
    return () => clearTimeout(t);
  }, [closing, onClose]);

  // focus: remember where it came from, land on the first enabled button, give it back on unmount
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    opener.current = returnFocus ?? document.activeElement;
    firstButton(dialog.current)?.focus();
    return () => { if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus(); };
  }, [returnFocus]);
  // the door step swaps the buttons: move focus onto the new first one
  useEffect(() => { firstButton(dialog.current)?.focus(); }, [step]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); close(); return; }
    if (e.key !== 'Tab' || !dialog.current) return;
    const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled)'));
    if (focusable.length === 0) return;
    const first = focusable[0]!, last = focusable[focusable.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const useIt = () => {
    if (state.kind === 'use-item') { onUseItem(state.item); close(); }
    else if (state.kind === 'use-target') { onUseTarget?.(); close(); }
    else if (state.kind === 'select-target') { onSelectTarget?.(state.item, state.targetKind, state.valid); close(); }
    else if (state.kind === 'pick-direction') setStep('direction');
    else if (state.kind === 'pick-team') setStep('team');
    else if (state.kind === 'pick-item') setStep('item');
    else if (state.kind === 'pick-contract') { onContractOffer?.(); setStep('contract-task'); }
    else if (state.kind === 'doors') {
      if (state.doors.length === 1) { onUseKey(state.doors[0]!.to); close(); }
      else setStep('doors');
    }
  };
  const openDoor = (to: string) => { onUseKey(to); close(); };
  const pickDirection = (dir: string, label: string) => { setPicked({ label: `towards the ${label.toLowerCase()}`, target: { direction: dir }, back: 'direction' }); setStep('confirm'); };
  const pickTeam = (t: TeamChoice) => { setPicked(task ? { label: `to bind ${t.name} to: ${task.title}`, target: { team: t.teamId, task: task.id }, back: 'team' } : { label: `on ${t.name}`, target: { team: t.teamId }, back: 'team' }); setStep('confirm'); };
  const pickTask = (c: ContractCard) => { setTask(c); setStep('team'); };
  const pickItem = (c: ItemChoice) => { setPicked({ label: `on your ${c.name}`, target: { item: c.item }, back: 'item' }); setStep('confirm'); };
  const usePicked = () => { if (picked) { onUseItem(item, picked.target); close(); } };
  // item-08: a sealed unit can be taken out (the pouch is lost), asked once more in its own step
  const sealed = confirmTarget ? 0 : pouchedCount(view, item);
  const note = confirmTarget ? null : pouchedNote(view, item);
  const takeOut = () => { onTakeOut?.(item); close(); };
  const cancelPicked = () => { if (picked) { setStep(picked.back); setPicked(null); } };

  const faces = { forcePressed: preview?.pressed, forceHover: preview?.hover };
  return (
    <div className={`modal-backdrop${closing ? ' is-closing' : ''}`} onPointerDown={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog" onKeyDown={onKeyDown}>
        <ModalFrame>
          <ModalPlaque><span id={titleId}>{itemName(item)}</span></ModalPlaque>
          <ModalSprite src={itemIcon(item)} item={item} rarity={def?.rarity} />
          {def && <p className="modal-rarity">{rarityLabel(def.rarity)}</p>}
          <ModalPanel>{def?.description ?? 'An item nobody has written up yet.'}</ModalPanel>
          {def?.warning && <p className="modal-warning">{def.warning}</p>}
          {note && <p className="modal-reason modal-sealed">{note}</p>}
          <ModalDivider />
          {step === 'confirm' && picked ? (
            <>
              <p className="modal-ask">Use the {itemName(item)} {picked.label}?</p>
              {task && <p className="modal-reason">Their dungeon tasks freeze until they finish it.</p>}
              <ModalButton look="use" onClick={usePicked} {...faces}>Use item</ModalButton>
              <ModalButton look="cancel" onClick={cancelPicked} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : step === 'confirm' ? (
            <>
              <p className="modal-ask">{state.kind === 'use-target' ? `Use the ${itemName(item)} on ${confirmTarget!.label}?` : state.kind === 'select-target' ? TARGET_ASK[state.targetKind] : state.kind === 'pick-direction' ? 'Pick a direction from where you stand.' : state.kind === 'pick-team' ? 'Pick a rival team.' : state.kind === 'pick-contract' ? 'Pick a task, then a rival team.' : state.kind === 'pick-item' ? 'Pick one of your items.' : 'Use this item now?'}</p>
              <ModalButton look="use" disabled={state.kind === 'disabled'} onClick={useIt} {...faces}>{state.kind === 'select-target' ? 'Pick a target' : state.kind === 'pick-direction' ? 'Pick a direction' : state.kind === 'pick-team' ? 'Pick a team' : state.kind === 'pick-contract' ? 'Pick a task' : state.kind === 'pick-item' ? 'Pick an item' : 'Use item'}</ModalButton>
              {state.kind === 'disabled' && <p className="modal-reason">{state.reason}</p>}
              {sealed > 0 && onTakeOut && <ModalButton look="cancel" onClick={() => setStep('take-out')} forceHover={preview?.hover}>Take out of pouch</ModalButton>}
              <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : step === 'take-out' ? (
            <>
              <p className="modal-ask">Take the {itemName(item)} out of its pouch? The pouch is lost.</p>
              <ModalButton look="use" onClick={takeOut} {...faces}>Take it out</ModalButton>
              <ModalButton look="cancel" onClick={() => setStep('confirm')} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : step === 'team' ? (
            <>
              <p className="modal-ask">Which team?</p>
              {(state.kind === 'pick-team' || state.kind === 'pick-contract') && state.teams.map((t) => <ModalButton key={t.teamId} look="use" disabled={!!t.blocked} onClick={() => pickTeam(t)} {...faces}><span className="swatch" style={{ background: t.color }} /> {t.name}</ModalButton>)}
              {state.kind === 'pick-contract' && state.teams.some((t) => t.blocked) && <p className="modal-reason">A greyed team is already under a contract or has finished.</p>}
              {task ? <ModalButton look="cancel" onClick={() => { setTask(null); setStep('contract-task'); }} forceHover={preview?.hover}>Back</ModalButton> : <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>}
            </>
          ) : step === 'contract-task' ? (
            <>
              <p className="modal-ask">{offer ? 'Which task binds them?' : 'Drawing three tasks…'}</p>
              {offer?.map((c) => <ModalButton key={c.id} look="use" onClick={() => pickTask(c)} {...faces}><span className="modal-contract"><span>{c.title}</span><small>{contractTime(c.minutes)} for a team of four</small></span></ModalButton>)}
              <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : step === 'item' ? (
            <>
              <p className="modal-ask">Which item?</p>
              {state.kind === 'pick-item' && state.items.map((c) => <ModalButton key={c.item} look="use" onClick={() => pickItem(c)} {...faces}>{c.name}{c.count > 1 ? ` ×${c.count}` : ''}</ModalButton>)}
              <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : step === 'direction' ? (
            <>
              <p className="modal-ask">Which way?</p>
              {state.kind === 'pick-direction' && state.directions.map((d) => <ModalButton key={d.dir} look="use" disabled={!d.enabled} onClick={() => pickDirection(d.dir, d.label)} {...faces}>{d.label}</ModalButton>)}
              <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          ) : (
            <>
              <p className="modal-ask">Which door?</p>
              {state.kind === 'doors' && state.doors.map((d) => <ModalButton key={d.to} look="use" onClick={() => openDoor(d.to)} {...faces}>{d.label}</ModalButton>)}
              <ModalButton look="cancel" onClick={close} forceHover={preview?.hover}>Cancel</ModalButton>
            </>
          )}
        </ModalFrame>
      </div>
    </div>
  );
}

const firstButton = (root: HTMLElement | null) => root?.querySelector<HTMLElement>('button:not(:disabled)') ?? null;
