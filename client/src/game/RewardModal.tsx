import { itemDef, itemName, type PendingReward } from '@runecrawl/shared';
import { useEffect, useId, useLayoutEffect, useRef } from 'react';
import { itemIcon } from './itemIcon';
import { rarityLabel } from './itemModal';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque, ModalSprite } from './ModalFrame';
import { choosePoolText, choosePoolTitle, offerAsk, offerTitle } from './rewardText';

interface RewardModalProps {
  pending: PendingReward;
  /** Lucky Coins the team holds (reward-04): the Reroll button shows with one or more. */
  coins?: number;
  onChoose: (id: string, pool: 'buff' | 'sabotage') => void;
  onAccept: (id: string, pick?: number) => void;
  onReroll?: (id: string) => void;
}

/**
 * The reward modal (reward-02): the same approved frame as the item modal. `choose-pool` asks Buff or Sabotage;
 * `offer` shows the rolled item(s) and takes them on the button. Nothing is rolled or granted without a press, and
 * there is no "Later" (owner 2026-10-16): the modal stays until the team answers. Focus is trapped inside like the item modal.
 */
export function RewardModal({ pending, coins = 0, onChoose, onAccept, onReroll }: RewardModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    opener.current = document.activeElement;
    dialog.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus();
    return () => { if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus(); };
  }, []);
  useEffect(() => { dialog.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus(); }, [pending.stage]);
  // owner 2026-10-16: no "Later" on any reward — the modal hands the item over and never closes without an answer
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); return; }
    if (e.key !== 'Tab' || !dialog.current) return;
    const focusable = Array.from(dialog.current.querySelectorAll<HTMLElement>('button:not(:disabled)'));
    if (focusable.length === 0) return;
    const first = focusable[0]!, last = focusable[focusable.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  };

  const single = pending.items.length === 1 ? pending.items[0]! : null;
  const def = single ? itemDef(single.item) : undefined;
  const choice = pending.mode === 'pick-one' ? pending.choice ?? pending.items.length : 0;
  const options = pending.items.slice(0, choice);
  const alsoYours = choice ? pending.items.slice(choice) : []; // granted next to a Greedy Hands pick; a take-all list shows them once
  return (
    <div className="modal-backdrop">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-reward" onKeyDown={onKeyDown}>
        <ModalFrame>
          {pending.stage === 'choose-pool' ? (
            <>
              <ModalPlaque><span id={titleId}>{choosePoolTitle(pending)}</span></ModalPlaque>
              <ModalPanel>{choosePoolText(pending)}</ModalPanel>
              <ModalDivider />
              <p className="modal-ask">Which pool?</p>
              <ModalButton look="use" onClick={() => onChoose(pending.id, 'buff')}>Buff pool</ModalButton>
              <ModalButton look="use" onClick={() => onChoose(pending.id, 'sabotage')}>Sabotage pool</ModalButton>
            </>
          ) : (
            <>
              <ModalPlaque><span id={titleId}>{offerTitle(pending)}</span></ModalPlaque>
              {single && <ModalSprite src={itemIcon(single.item)} item={single.item} rarity={single.rarity} />}
              {single && <p className="modal-rarity">{rarityLabel(single.rarity)}</p>}
              {single ? (
                <ModalPanel>{def?.description ?? 'An item nobody has written up yet.'}</ModalPanel>
              ) : (
                <ModalPanel>
                  <ul className="modal-offer-list">
                    {(choice ? options : pending.items).map((it, i) => <li key={`${it.item}-${i}`}><img src={itemIcon(it.item)} alt="" /> {itemName(it.item)} <span className="modal-rarity-inline">({rarityLabel(it.rarity)})</span></li>)}
                  </ul>
                  {alsoYours.length > 0 && <p className="modal-also">Also yours: {alsoYours.map((it) => itemName(it.item)).join(', ')}</p>}
                </ModalPanel>
              )}
              <ModalDivider />
              {offerAsk(pending) && <p className="modal-ask">{offerAsk(pending)}</p>}
              {pending.mode === 'pick-one'
                ? options.map((it, i) => <ModalButton key={`${it.item}-${i}`} look="use" onClick={() => onAccept(pending.id, i)}>{itemName(it.item)}</ModalButton>)
                : <ModalButton look="use" onClick={() => onAccept(pending.id)}>{pending.items.length === 1 ? 'Take it' : 'Take them'}</ModalButton>}
              {coins > 0 && onReroll && pending.roll && <ModalButton look="cancel" onClick={() => onReroll(pending.id)}>Reroll ({coins} {coins > 1 ? 'coins' : 'coin'})</ModalButton>}
            </>
          )}
        </ModalFrame>
      </div>
    </div>
  );
}
