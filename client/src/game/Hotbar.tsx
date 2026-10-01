/**
 * The team inventory as a Minecraft-style hotbar under the board (ticket inventory-hotbar; owner, 2026-10-01: under the
 * board, never over it). A fixed row of HOTBAR_SLOTS framed slots (`ui_slot_01`); each held item fills one slot with its
 * icon (`ui_item_<name>_01`, item-icons-01) and, from 2 up, a stack count. Items without an icon yet show a short name.
 * 48-px slots (owner, 2026-10-01: 20 % bigger); phones get the 40-px `_s` art, since 9 × 48 px does not fit 390 px.
 */
export const HOTBAR_SLOTS = 9;
/** Below this width the bar uses the small art (keep in step with the media query in styles.css). */
const HOTBAR_SMALL = '(max-width: 460px)';

/** Item type → icon file under /art/ui (authored by scripts/hotbar-kit.mjs). */
const ICONS: Record<string, string> = { 'key:bronze': 'ui_item_key_bronze_01' };

export const itemLabel = (item: string) => (item.startsWith('key:') ? `${item.slice(4)} key` : item);

interface HotbarProps {
  inventory: Record<string, number>;
  onUse?: (item: string) => void;
}

export function Hotbar({ inventory, onUse }: HotbarProps) {
  const held = Object.entries(inventory).filter(([, n]) => n > 0).slice(0, HOTBAR_SLOTS);
  return (
    <div className="hotbar" role="toolbar" aria-label="Inventory">
      {Array.from({ length: HOTBAR_SLOTS }, (_, i) => {
        const entry = held[i];
        if (!entry) return <div key={i} className="hotbar-slot" />;
        const [item, n] = entry;
        const label = itemLabel(item);
        return (
          <button key={i} type="button" className="hotbar-slot" title={n > 1 ? `${label} ×${n}` : label} aria-label={label} onClick={() => onUse?.(item)}>
            {ICONS[item] ? (
              <picture>
                <source media={HOTBAR_SMALL} srcSet={`/art/ui/${ICONS[item]}_s.png`} />
                <img src={`/art/ui/${ICONS[item]}.png`} alt="" draggable={false} />
              </picture>
            ) : (
              <span className="hotbar-name">{label}</span>
            )}
            {n > 1 && <span className="hotbar-count">{n}</span>}
          </button>
        );
      })}
    </div>
  );
}
