import { itemDef, itemName, type TeamToken, type TeamView } from '@runecrawl/shared';
import { useState } from 'react';
import { type TargetKind, hotbarItems, pouchedCount } from './hotbarUse';
import { itemIcon } from './itemIcon';
import { ItemModal } from './ItemModal';

/**
 * The team inventory as a Minecraft-style hotbar under the board (ticket inventory-hotbar; owner, 2026-10-01: under the
 * board, never over it). A fixed row of HOTBAR_SLOTS framed slots (`ui_slot_01`); each held item fills one slot with its
 * icon (`ui_item_<name>_01`, item-icons-01) and, from 2 up, a stack count. Items without an icon yet show the stand-in
 * bundle (`itemIcon`, item-modal-05) — never a name, never a broken image.
 * 56-px slots (owner, 2026-10-01: 20 % bigger, twice); narrower screens step down to the 48-px `_m` and the 40-px `_s` art
 * and the 36-px `_xs` art so the 10 slots always fit (10 × 56 = 560 px; 10 × 36 = 360 px on a 390-px phone). Tapping an item never uses it at
 * once (owner, 2026-10-01): it opens the item-use modal (ItemModal.tsx, item-modal-03) — name, sprite, what it does,
 * "Use this item now?" — and only Use item acts (which door for a key is asked after it).
 */
export const HOTBAR_SLOTS = 10; // owner 2026-10-03: one more square (was 9); the plaque gives up the room
/** Below these widths the bar uses the medium / small art (keep in step with the media queries in styles.css). */
const HOTBAR_MEDIUM = '(max-width: 559px)';
const HOTBAR_SMALL = '(max-width: 459px)';

/** The registry name (unknown ids show raw); keys read naturally in a sentence ("the bronze key"). */
export const itemLabel = (item: string) => (item.startsWith('key:') ? `${item.slice(4)} key` : itemName(item));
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
}

export function Hotbar({ view, onUseKey, onUseItem, onSelectTarget, targeting, onCancelTarget, rivals, onTakeOut }: HotbarProps) {
  const held = hotbarItems(view.state.inventory).slice(0, HOTBAR_SLOTS);
  // the item whose modal is open; it goes away at once when the item is gone (used, stolen, a teammate spent it)
  const [open, setOpen] = useState<{ item: string; slot: HTMLElement } | null>(null);
  if (open !== null && !(view.state.inventory[open.item]! > 0)) setOpen(null); // adjust-state-during-render: no stale reopen later

  return (
    <div className="hotbar" role="toolbar" aria-label="Inventory">
      {open && <ItemModal item={open.item} view={view} returnFocus={open.slot} onClose={() => setOpen(null)} onUseKey={onUseKey} onUseItem={onUseItem} onSelectTarget={onSelectTarget} rivals={rivals} onTakeOut={onTakeOut} />}
      {Array.from({ length: HOTBAR_SLOTS }, (_, i) => {
        const entry = held[i];
        if (!entry) return <div key={i} className="hotbar-slot" />;
        const [item, n] = entry;
        const sealed = pouchedCount(view, item);
        return (
          <button key={i} type="button" className={`hotbar-slot${targeting === item ? ' is-targeting' : ''}`} title={itemTitle(item, n, sealed)} aria-label={itemName(item)} aria-pressed={targeting === item || undefined} onClick={(e) => (targeting === item ? onCancelTarget?.() : setOpen({ item, slot: e.currentTarget }))}>
            <picture>
              <source media={HOTBAR_SMALL} srcSet={itemIcon(item, '_s')} /> {/* 32-px icon in the 36-px _xs slot */}
              <source media={HOTBAR_MEDIUM} srcSet={itemIcon(item, '_m')} />
              <img src={itemIcon(item)} alt="" draggable={false} />
            </picture>
            {n > 1 && <span className="hotbar-count">{n}</span>}
            {sealed > 0 && <span className="hotbar-seal" aria-label={`${sealed} sealed in a pouch`}>{sealed}</span>} {/* item-08: brass = sealed, top-left; the modal explains it */}
          </button>
        );
      })}
    </div>
  );
}
