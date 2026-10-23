import { itemDef, itemName } from '@runecrawl/shared';
import { useId, useLayoutEffect, useRef } from 'react';
import { itemIcon } from './itemIcon';
import { rarityLabel } from './itemModal';
import { ModalButton, ModalDivider, ModalFrame, ModalPanel, ModalPlaque, ModalSprite } from './ModalFrame';
import { anItem } from './rewardText';

/** The fly-in from the board (ms): the sprite travels from the chest to its stage while the frame fades in. */
export const FLY_MS = 480;

interface FoundModalProps {
  /** what the chest gave (one item for now; several are listed) — already in the team's bag */
  items: string[];
  /** where the board's rising icon stood (client px and on-screen size): the big sprite flies in from there */
  from?: { x: number; y: number; size: number } | null;
  onClose: () => void;
}

/**
 * anim-01-chest-open (owner 2026-09-29: the item "moves to the centre of the screen and grows big … the player clicks a
 * button to proceed"): the found-item modal, from the approved item-modal kit like the reward modal. The item is in the
 * bag already, so the one button only closes it (as does Escape); no fly-to-slot afterwards (owner).
 */
export function FoundModal({ items, from = null, onClose }: FoundModalProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const opener = useRef<Element | null>(null);
  useLayoutEffect(() => {
    opener.current = document.activeElement;
    dialog.current?.querySelector<HTMLElement>('button')?.focus();
    const sprite = dialog.current?.querySelector<HTMLElement>('.item-showcase');
    let fly: Animation | null = null;
    if (from && from.size > 0 && sprite && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const to = sprite.getBoundingClientRect(), icon = 144; // the 48-px icon at ×3 inside the showcase, centred
      const k = to.width / (sprite.offsetWidth || to.width); // a CSS `zoom` on the card (the side-by-side frames) scales the move too
      const dx = (from.x + from.size / 2 - (to.left + to.width / 2)) / k, dy = (from.y + from.size / 2 - (to.top + to.height / 2)) / k;
      fly = sprite.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${from.size / (icon * k)})` }, { transform: 'none' }], { duration: FLY_MS, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' });
    }
    return () => {
      fly?.cancel(); // a second run (StrictMode) must measure the stage untransformed
      if (opener.current instanceof HTMLElement && opener.current.isConnected) opener.current.focus();
    };
  }, [from]);
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    if (e.key === 'Tab') e.preventDefault(); // one button: focus stays on it
  };

  const single = items.length === 1 ? items[0]! : null;
  const def = single ? itemDef(single) : undefined;
  return (
    <div className="modal-backdrop">
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby={titleId} className="modal-dialog modal-found" onKeyDown={onKeyDown}>
        <ModalFrame>
          <ModalPlaque><span id={titleId}>{single ? itemName(single) : items.length ? 'Treasure!' : 'The chest is empty'}</span></ModalPlaque>
          {single && <ModalSprite src={itemIcon(single)} item={single} rarity={def?.rarity} />}
          {single && def && <p className="modal-rarity">{rarityLabel(def.rarity)}</p>}
          {single ? (
            <ModalPanel>{def?.description ?? 'An item nobody has written up yet.'}</ModalPanel>
          ) : items.length > 1 ? (
            <ModalPanel>
              <ul className="modal-offer-list">
                {items.map((it, i) => <li key={`${it}-${i}`}><img src={itemIcon(it)} alt="" /> {itemName(it)}</li>)}
              </ul>
            </ModalPanel>
          ) : (
            <ModalPanel>Someone got here first.</ModalPanel>
          )}
          <ModalDivider />
          {items.length > 0 && <p className="modal-ask">{single ? `You found ${anItem(single)}!` : 'You found these in the chest!'}</p>}
          <ModalButton look="use" onClick={onClose}>{items.length ? 'Into the bag' : 'Close'}</ModalButton>
        </ModalFrame>
      </div>
    </div>
  );
}
