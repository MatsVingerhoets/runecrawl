import { itemDef, itemName, swappable, type ItemType, type TeamView } from '@runecrawl/shared';
import { loosePickable } from './AnvilForge';
import { itemIcon } from './itemIcon';
import { ModalButton } from './ModalFrame';

/** The team's items the joker takes (room-types-09): no runes, no bone items, nothing in the Sealed Pouch. */
export const swappableItems = (view: TeamView, picked: readonly ItemType[]) => loosePickable(view, picked, swappable);

/** The question above the Swap button: what to pick, or what the picked item becomes. */
export function jokerAsk(view: TeamView, picked: readonly ItemType[]): string {
  if (picked[0]) return `Swap it for a random other ${itemDef(picked[0])!.rarity} item?`;
  return swappableItems(view, []).length ? 'Pick one item to hand the joker.' : 'You have no item the joker takes.';
}

interface OneSlotProps {
  items: { id: ItemType; left: number }[];
  picked: ItemType[];
  onPicked: (picked: ItemType[]) => void;
  onGo: () => void;
  /** The button. */
  label: string;
  /** The question above it; the server's last refusal replaces it. */
  ask: string;
  reason: string | null;
  /** "Hand X to the joker" / "Offer X on the altar". */
  verb: (name: string) => string;
}

/**
 * One slot over the team's items (room-types-09 / 14, the Smith's Anvil's look, owner 2026-10-16): a click puts an item
 * in the slot, a click on the slot takes it back; the button goes to the usual confirm.
 */
export function OneSlot({ items, picked, onPicked, onGo, label, ask, reason, verb }: OneSlotProps) {
  const icon = (id: ItemType) => <img src={itemIcon(id)} alt="" width={48} height={48} />;
  const id = picked[0];
  return (
    <>
      <div className="anvil-on" aria-label="The slot">
        <button type="button" className="anvil-slot is-anvil" disabled={!id} title={id ? `${itemName(id)}: click to take it back` : 'Empty'} aria-label={id ? `Take back ${itemName(id)}` : 'Empty slot'} onClick={() => onPicked([])}>
          {id && icon(id)}
        </button>
      </div>
      {items.length > 0 && (
        <div className="anvil-items" aria-label="Your items">
          {items.map(({ id: item, left }) => {
            const rarity = itemDef(item)!.rarity;
            return (
              <button key={item} type="button" className={`anvil-slot rarity-${rarity}`} disabled={left < 1 || !!id} title={`${itemName(item)} (${rarity})`} aria-label={`${verb(itemName(item))}, ${left} left`} onClick={() => onPicked([item])}>
                {icon(item)}
                <span className="anvil-count">{left}</span>
              </button>
            );
          })}
        </div>
      )}
      <p className={`modal-ask${reason ? ' is-refused' : ''}`}>{reason ?? ask}</p>
      <ModalButton look="use" disabled={!id} onClick={onGo}>{label}</ModalButton>
    </>
  );
}

interface JokerSwapProps {
  view: TeamView;
  picked: ItemType[];
  onPicked: (picked: ItemType[]) => void;
  onSwap: () => void;
  /** The server's last refusal, shown in place of the question. */
  reason: string | null;
}

/** The Joker's Room in the room modal (room-types-09): one slot for the joker, the team's swappable items under it. */
export function JokerSwap({ view, picked, onPicked, onSwap, reason }: JokerSwapProps) {
  return <OneSlot items={swappableItems(view, picked)} picked={picked} onPicked={onPicked} onGo={onSwap} label="Swap" ask={jokerAsk(view, picked)} reason={reason} verb={(n) => `Hand ${n} to the joker`} />;
}
