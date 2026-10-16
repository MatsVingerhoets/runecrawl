import { forgeable, itemDef, itemName, nextRarity, RARITIES, type ItemType, type TeamView } from '@runecrawl/shared';
import { itemIcon } from './itemIcon';
import { ModalButton } from './ModalFrame';

/** The team's forgeable items, rarest last, then by name: one slot per item, with how many units are still free. */
export function forgeableItems(view: TeamView, picked: readonly ItemType[]): { id: ItemType; left: number }[] {
  return Object.entries(view.state.inventory)
    .filter(([id, n]) => n > 0 && forgeable(id))
    .map(([id, n]) => ({ id, left: n - picked.filter((p) => p === id).length }))
    .sort((a, b) => RARITIES.indexOf(itemDef(a.id)!.rarity) - RARITIES.indexOf(itemDef(b.id)!.rarity) || itemName(a.id).localeCompare(itemName(b.id)));
}

/** The question above the Forge button: what to pick, or what the two picked items become. */
export function anvilAsk(view: TeamView, picked: readonly ItemType[]): string {
  if (picked.length === 2) return `Forge them into a random ${nextRarity(itemDef(picked[0]!)!.rarity)} item?`;
  const pairs = forgeableItems(view, []).some(({ id, left }) => left >= 2 || forgeableItems(view, [id]).some((o) => o.id !== id && itemDef(o.id)!.rarity === itemDef(id)!.rarity));
  return pairs ? 'Pick two items of the same rarity.' : 'You have no two items of the same rarity to forge.';
}

interface AnvilForgeProps {
  view: TeamView;
  picked: ItemType[];
  onPicked: (picked: ItemType[]) => void;
  onForge: () => void;
  /** The server's last refusal, shown in place of the question. */
  reason: string | null;
}

/**
 * The Smith's Anvil in the room modal (room-types-08, owner 2026-10-16 option A): two slots on the anvil, the team's
 * forgeable items under them. A click lays an item on the anvil; a click on the anvil takes it back. Items of another
 * rarity than the first one wait greyed out. Forge goes to the usual confirm.
 */
export function AnvilForge({ view, picked, onPicked, onForge, reason }: AnvilForgeProps) {
  const items = forgeableItems(view, picked);
  const lock = picked[0] ? itemDef(picked[0])!.rarity : null;
  const icon = (id: ItemType) => <img src={itemIcon(id)} alt="" width={48} height={48} />;
  return (
    <>
      <div className="anvil-on" aria-label="On the anvil">
        {[0, 1].map((i) => {
          const id = picked[i];
          return (
            <button key={i} type="button" className="anvil-slot is-anvil" disabled={!id} title={id ? `${itemName(id)}: click to take it back` : 'Empty'} aria-label={id ? `Take back ${itemName(id)}` : 'Empty anvil slot'} onClick={() => onPicked(picked.filter((_, j) => j !== i))}>
              {id && icon(id)}
            </button>
          );
        })}
      </div>
      {items.length > 0 && (
        <div className="anvil-items" aria-label="Your items">
          {items.map(({ id, left }) => {
            const rarity = itemDef(id)!.rarity, off = left < 1 || picked.length === 2 || (lock !== null && rarity !== lock);
            return (
              <button key={id} type="button" className={`anvil-slot rarity-${rarity}`} disabled={off} title={`${itemName(id)} (${rarity})`} aria-label={`Lay ${itemName(id)} on the anvil, ${left} left`} onClick={() => onPicked([...picked, id])}>
                {icon(id)}
                <span className="anvil-count">{left}</span>
              </button>
            );
          })}
        </div>
      )}
      <p className={`modal-ask${reason ? ' is-refused' : ''}`}>{reason ?? anvilAsk(view, picked)}</p>
      <ModalButton look="use" disabled={picked.length < 2} onClick={onForge}>Forge</ModalButton>
    </>
  );
}
