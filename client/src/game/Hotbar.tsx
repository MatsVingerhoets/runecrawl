import { itemDef, itemName, type TeamView } from '@runecrawl/shared';
import { hotbarAction, hotbarItems, speechStamp, type Speech } from './hotbarUse';

/**
 * The team inventory as a Minecraft-style hotbar under the board (ticket inventory-hotbar; owner, 2026-10-01: under the
 * board, never over it). A fixed row of HOTBAR_SLOTS framed slots (`ui_slot_01`); each held item fills one slot with its
 * icon (`ui_item_<name>_01`, item-icons-01) and, from 2 up, a stack count. Items without an icon yet show a short name.
 * 56-px slots (owner, 2026-10-01: 20 % bigger, twice); narrower screens step down to the 48-px `_m` and the 40-px `_s` art
 * so the 9 slots always fit (9 × 56 = 504 px, 9 × 40 = 360 px on a 390-px phone). Tapping an item uses it (hotbarUse.ts):
 * a key opens the locked door next to you, asking which one when several fit; anything else is said by the hero in a
 * speech bubble on the board (`onSpeak` → PixiBoard `speech`).
 */
export const HOTBAR_SLOTS = 9;
/** Below these widths the bar uses the medium / small art (keep in step with the media queries in styles.css). */
const HOTBAR_MEDIUM = '(max-width: 559px)';
const HOTBAR_SMALL = '(max-width: 459px)';

/** Item type → icon file under /art/ui (authored by scripts/hotbar-kit.mjs). */
const ICONS: Record<string, string> = { 'key:bronze': 'ui_item_key_bronze_01' };

/** Each remark gets a fresh id, so saying the same thing twice shows the bubble again. */
let remarks = 0;
const nextRemark = () => ++remarks;

/** The registry name (unknown ids show raw); keys read naturally in a sentence ("the bronze key"). */
export const itemLabel = (item: string) => (item.startsWith('key:') ? `${item.slice(4)} key` : itemName(item));
/** Tooltip: name, count and the rulebook text. */
const itemTitle = (item: string, n: number) => [`${itemName(item)}${n > 1 ? ` ×${n}` : ''}`, itemDef(item)?.description].filter(Boolean).join('\n');

interface HotbarProps {
  view: TeamView;
  onUseKey: (to: string) => void;
  /** The hero speaks (null = falls silent). */
  onSpeak: (speech: Speech | null) => void;
}

export function Hotbar({ view, onUseKey, onSpeak }: HotbarProps) {
  const held = hotbarItems(view.state.inventory).slice(0, HOTBAR_SLOTS);

  const use = (item: string) => {
    const action = hotbarAction(view, item);
    const said = { id: nextRemark(), stamp: speechStamp(view) };
    if (action.kind === 'use-key') {
      onSpeak(null);
      onUseKey(action.to);
    } else if (action.kind === 'choose-door') {
      const options = action.doors.map((d) => ({ label: d.label, pick: () => { onSpeak(null); onUseKey(d.to); } }));
      onSpeak({ ...said, text: `Which door should I open with the ${itemLabel(item)}?`, options: [...options, { label: 'never mind', pick: () => onSpeak(null) }] });
    } else onSpeak({ ...said, text: action.text });
  };

  return (
    <div className="hotbar" role="toolbar" aria-label="Inventory">
      {Array.from({ length: HOTBAR_SLOTS }, (_, i) => {
        const entry = held[i];
        if (!entry) return <div key={i} className="hotbar-slot" />;
        const [item, n] = entry;
        const label = itemLabel(item);
        return (
          <button key={i} type="button" className="hotbar-slot" title={itemTitle(item, n)} aria-label={itemName(item)} onClick={() => use(item)}>
            {ICONS[item] ? (
              <picture>
                <source media={HOTBAR_SMALL} srcSet={`/art/ui/${ICONS[item]}_s.png`} />
                <source media={HOTBAR_MEDIUM} srcSet={`/art/ui/${ICONS[item]}_m.png`} />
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
