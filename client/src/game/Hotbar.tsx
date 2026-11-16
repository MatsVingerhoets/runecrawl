import { itemDef, itemName, type TeamToken, type TeamView } from '@runecrawl/shared';
import { useEffect, useState } from 'react';
import { type TargetKind, hotbarItems, pouchedCount, splitHotbar } from './hotbarUse';
import { itemIcon } from './itemIcon';
import { ItemModal } from './ItemModal';

/**
 * The team inventory as a Minecraft-style hotbar under the board (ticket inventory-hotbar; owner, 2026-10-01: under the
 * board, never over it). A fixed row of HOTBAR_SLOTS framed slots (`ui_slot_01`); each held item fills one slot with its
 * icon (`ui_item_<name>_01`, item-icons-01) and, from 2 up, a stack count. Items without an icon yet show the stand-in
 * bundle (`itemIcon`, item-modal-05) — never a name, never a broken image.
 * 56-px slots (owner, 2026-10-01: 20 % bigger, twice); narrower screens step down to smaller slot frames (styles.css),
 * the icon is always the one 24-px file (desktop-first, owner 2026-10-04). Tapping an item never uses it at
 * once (owner, 2026-10-01): it opens the item-use modal (ItemModal.tsx, item-modal-03) — name, sprite, what it does,
 * "Use this item now?" — and only Use item acts (which door for a key is asked after it).
 * sys-14: more item types than slots → the last slot becomes "+N" and opens the bag: more rows of the same bar right
 * under the hotbar (pushing the page down, never over the board), the rest in the same order, used the same way.
 */
export const HOTBAR_SLOTS = 10; // owner 2026-10-03: one more square (was 9); the minimum — wider rows get more (hudLayout, owner 2026-10-04)

/** The registry name (unknown ids show raw). */
export const itemLabel = (item: string) => itemName(item);
/** Tooltip: name, count, how many sit sealed in a pouch (item-08) and the rulebook text. */
const itemTitle = (item: string, n: number, sealed: number) => [`${itemName(item)}${n > 1 ? ` ×${n}` : ''}${sealed > 0 ? ` (${sealed} sealed in a pouch)` : ''}`, itemDef(item)?.description].filter(Boolean).join('\n');

interface HotbarProps {
  view: TeamView;
  onUseKey: (to: string) => void;
  /** Uses an item after the player pressed Use item (sys-04); `target` when the modal picked one itself (a direction, sys-13). */
  onUseItem: (item: string, target?: Record<string, string>) => void;
  /** The item needs a place on the board (sys-12): enters select mode with the rooms that qualify. */
  onSelectTarget?: (item: string, targetKind: TargetKind, valid: string[]) => void;
  /** The item the board is picking a target for; tapping its slot again cancels (sys-12). */
  targeting?: string | null;
  onCancelTarget?: () => void;
  /** The other teams of the event, for items used on a rival (sys-13). */
  rivals?: readonly TeamToken[];
  /** Sealed Pouch's take-out (item-08): one sealed unit of `item` becomes loose, the pouch is gone. */
  onTakeOut?: (item: string) => void;
  /** Blood Contract (contract-04): fetch the team's three offered tasks. */
  onContractOffer?: () => void;
  /** How many slots the row shows (useHudScale); HOTBAR_SLOTS by default. */
  slots?: number;
}

export function Hotbar({ view, onUseKey, onUseItem, onSelectTarget, targeting, onCancelTarget, rivals, onTakeOut, onContractOffer, slots = HOTBAR_SLOTS }: HotbarProps) {
  const { bar, bag } = splitHotbar(hotbarItems(view.state.inventory), slots);
  // the item whose modal is open; it goes away at once when the item is gone (used, stolen, a teammate spent it)
  const [open, setOpen] = useState<{ item: string; slot: HTMLElement } | null>(null);
  if (open !== null && !(view.state.inventory[open.item]! > 0)) setOpen(null); // adjust-state-during-render: no stale reopen later
  const [bagOpen, setBagOpen] = useState(false);
  if (bagOpen && bag.length === 0) setBagOpen(false); // the overflow is gone (items used / stolen): the bag closes
  useEffect(() => { // Escape closes the bag — unless an item modal is open, which takes that Escape itself
    if (!bagOpen || open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setBagOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bagOpen, open]);

  const slot = (entry: [string, number] | undefined, key: string) => {
    if (!entry) return <div key={key} className="hotbar-slot" />;
    const [item, n] = entry;
    const sealed = pouchedCount(view, item);
    return (
      <button key={key} type="button" className={`hotbar-slot${targeting === item ? ' is-targeting' : ''}`} title={itemTitle(item, n, sealed)} aria-label={itemName(item)} aria-pressed={targeting === item || undefined} onClick={(e) => (targeting === item ? onCancelTarget?.() : setOpen({ item, slot: e.currentTarget }))}>
        <img src={itemIcon(item)} alt="" draggable={false} />
        {n > 1 && <span className="hotbar-count">{n}</span>}
        {sealed > 0 && <span className="hotbar-seal" aria-label={`${sealed} sealed in a pouch`}>{sealed}</span>} {/* item-08: brass = sealed, top-left; the modal explains it */}
      </button>
    );
  };
  const rows = Array.from({ length: Math.ceil(bag.length / slots) }, (_, r) => bag.slice(r * slots, (r + 1) * slots));

  return (
    <div className="hotbar-stack">
      {open && <ItemModal item={open.item} view={view} returnFocus={open.slot} onClose={() => setOpen(null)} onUseKey={onUseKey} onUseItem={onUseItem} onSelectTarget={onSelectTarget} rivals={rivals} onContractOffer={onContractOffer} onTakeOut={onTakeOut} />}
      <div className="hotbar" role="toolbar" aria-label="Inventory">
        {Array.from({ length: bag.length ? slots - 1 : slots }, (_, i) => slot(bar[i], `s${i}`))}
        {bag.length > 0 && (
          <button type="button" className={`hotbar-slot hotbar-more${bagOpen ? ' is-open' : ''}`} aria-expanded={bagOpen} aria-controls="hotbar-bag" aria-label={bagOpen ? 'Close the bag' : `${bag.length} more items`} title={bagOpen ? 'Close the bag' : `${bag.length} more item${bag.length > 1 ? 's' : ''}`} onClick={() => setBagOpen((o) => !o)}>
            <span className="hotbar-more-n">+{bag.length}</span>
          </button>
        )}
      </div>
      {bagOpen && rows.map((row, r) => (
        <div key={r} id={r === 0 ? 'hotbar-bag' : undefined} className="hotbar hotbar-bag" role="toolbar" aria-label={`Bag, row ${r + 1}`}>
          {Array.from({ length: slots }, (_, i) => slot(row[i], `b${r}-${i}`))}
        </div>
      ))}
    </div>
  );
}
