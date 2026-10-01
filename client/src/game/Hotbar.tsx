import { useState } from 'react';
import type { TeamView } from '@runecrawl/shared';
import { hotbarAction, hotbarItems } from './hotbarUse';

/**
 * The team inventory as a Minecraft-style hotbar under the board (ticket inventory-hotbar; owner, 2026-10-01: under the
 * board, never over it). A fixed row of HOTBAR_SLOTS framed slots (`ui_slot_01`); each held item fills one slot with its
 * icon (`ui_item_<name>_01`, item-icons-01) and, from 2 up, a stack count. Items without an icon yet show a short name.
 * 56-px slots (owner, 2026-10-01: 20 % bigger, twice); narrower screens step down to the 48-px `_m` and the 40-px `_s` art
 * so the 9 slots always fit (9 × 56 = 504 px, 9 × 40 = 360 px on a 390-px phone). Tapping an item uses it (hotbarUse.ts):
 * a key opens the locked door next to you, asking which one when several fit; anything else explains itself below the bar.
 */
export const HOTBAR_SLOTS = 9;
/** Below these widths the bar uses the medium / small art (keep in step with the media queries in styles.css). */
const HOTBAR_MEDIUM = '(max-width: 559px)';
const HOTBAR_SMALL = '(max-width: 459px)';

/** Item type → icon file under /art/ui (authored by scripts/hotbar-kit.mjs). */
const ICONS: Record<string, string> = { 'key:bronze': 'ui_item_key_bronze_01' };

export const itemLabel = (item: string) => (item.startsWith('key:') ? `${item.slice(4)} key` : item);

interface HotbarProps {
  view: TeamView;
  onUseKey: (to: string) => void;
}

export function Hotbar({ view, onUseKey }: HotbarProps) {
  const held = hotbarItems(view.state.inventory).slice(0, HOTBAR_SLOTS);
  // a note / door choice belongs to the room + inventory it was made in: a move or a new item makes it stale
  const stamp = `${view.state.currentRoom}|${JSON.stringify(view.state.inventory)}`;
  const [noteAt, setNote] = useState<{ stamp: string; text: string } | null>(null);
  const [choiceAt, setChoice] = useState<{ stamp: string; item: string; doors: { to: string; label: string }[] } | null>(null);
  const note = noteAt?.stamp === stamp ? noteAt.text : null;
  const choice = choiceAt?.stamp === stamp ? choiceAt : null;

  const use = (item: string) => {
    const action = hotbarAction(view, item);
    setNote(null);
    setChoice(null);
    if (action.kind === 'use-key') onUseKey(action.to);
    else if (action.kind === 'choose-door') setChoice({ stamp, item, doors: action.doors });
    else setNote({ stamp, text: action.text });
  };

  return (
    <>
      <div className="hotbar" role="toolbar" aria-label="Inventory">
        {Array.from({ length: HOTBAR_SLOTS }, (_, i) => {
          const entry = held[i];
          if (!entry) return <div key={i} className="hotbar-slot" />;
          const [item, n] = entry;
          const label = itemLabel(item);
          return (
            <button key={i} type="button" className="hotbar-slot" title={n > 1 ? `${label} ×${n}` : label} aria-label={label} onClick={() => use(item)}>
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
      {(note || choice) && (
        <p className="hotbar-note" role="status">
          {note}
          {choice && (
            <>
              Open which door with the {itemLabel(choice.item)}?{' '}
              {choice.doors.map((d) => (
                <button key={d.to} type="button" onClick={() => { setChoice(null); onUseKey(d.to); }}>
                  {d.label}
                </button>
              ))}{' '}
              <button type="button" className="link" onClick={() => setChoice(null)}>cancel</button>
            </>
          )}
        </p>
      )}
    </>
  );
}
