import type { ReactNode } from 'react';
import { CheckBox } from './Hud';

/**
 * Owner 2026-10-22 (mockup, not wired): "Zulrah" over "Zulrah uniques 3/4" says the boss twice, a boss task is not always
 * "N uniques" (Vorkath: 4 heads OR a Dragonbone necklace), and a boss's pet clears it at once. Four looks of the task
 * card without a group name, with the alternatives and the pet, on `/preview?scene=taskcard` (side by side) and
 * `/preview?scene=layout&card=a|b|c|d&boss=vorkath|zulrah` (in the real right column). Icons: the OSRS Wiki's item
 * images (exact wiki names) in /art/osrs. Drops and names are made up.
 */
export type CardVariant = 'a' | 'b' | 'c' | 'd';
export const CARD_VARIANTS: CardVariant[] = ['a', 'b', 'c', 'd'];
export const CARD_LABEL: Record<CardVariant, string> = { a: 'A · Plain lines', b: 'B · Item icons', c: 'C · Pick one', d: 'D · Pet badge' };

interface Got { item: string; by: string }
/** `icon` null: an "any of" line, no one item stands for it; `single`: one item, so a checklist row names only who got it. */
interface Option { what: string; icon: string | null; need: number; got: Got[]; single?: boolean }
export interface MockBoss { name: string; pet: string; petIcon: string; options: Option[] }

const icon = (wikiName: string) => `/art/osrs/${wikiName.replace(/ /g, '_')}.png`;

export const MOCK_BOSSES: Record<'zulrah' | 'vorkath', MockBoss> = {
  zulrah: {
    name: 'Zulrah', pet: 'Pet Snakeling', petIcon: icon('Pet Snakeling'),
    options: [{ what: 'Any 4 uniques', icon: null, need: 4, got: [
      { item: 'Serpentine visage', by: 'TheMatss' }, { item: 'Magic fang', by: 'Durial321' }, { item: 'Tanzanite fang', by: 'TheMatss' },
    ] }],
  },
  vorkath: {
    name: 'Vorkath', pet: 'Vorki', petIcon: icon('Vorki'),
    options: [
      { what: "Vorkath's head", icon: icon("Vorkath's head"), need: 4, single: true, got: [{ item: "Vorkath's head", by: 'TheMatss' }, { item: "Vorkath's head", by: 'Durial321' }] },
      { what: 'Dragonbone necklace', icon: icon('Dragonbone necklace'), need: 1, got: [] },
    ],
  },
};

const Icon = ({ src, dim = false }: { src: string | null; dim?: boolean }) => <span className={`tcm-icon${dim ? ' is-dim' : ''}`}>{src && <img src={src} alt="" />}</span>;
const Count = ({ o }: { o: Option }) => <span className="hud-count">{o.got.length}/{o.need}</span>;

/** The look-C checklist (owner 2026-10-21), optionally with the item's icon in place of the tick box. */
function Checklist({ o, icons }: { o: Option; icons: boolean }) {
  if (o.need <= 1) return null;
  const left = o.need - o.got.length;
  return (
    <ul className="hud-checklist">
      {o.got.map((g, i) => (
        <li key={i} className="is-got">
          {icons ? <Icon src={icon(g.item)} /> : <CheckBox done />}
          {o.single ? <span className="hud-check-item">{g.by}</span> : <><span className="hud-check-item">{g.item}</span><span className="hud-check-by">{g.by}</span></>}
        </li>
      ))}
      {left > 0 && <li>{icons ? <span className="tcm-icon tcm-empty" /> : <CheckBox done={false} />}<span className="hud-check-open">{left} more to go</span></li>}
    </ul>
  );
}

const Or = () => <span className="hud-or">or</span>;

export function TaskCardMock({ variant, boss }: { variant: CardVariant; boss: MockBoss }) {
  const many = boss.options.length > 1;
  let body: ReactNode;
  if (variant === 'a') {
    body = (
      <>
        {boss.options.map((o, i) => (
          <span key={i} className="hud-group">
            {i > 0 && <Or />}
            <span className="hud-line"><span className="hud-label">{o.need > 1 && !o.what.startsWith('Any') ? `${o.need} × ${o.what}` : o.what}</span> <Count o={o} /></span>
            <Checklist o={o} icons={false} />
          </span>
        ))}
        <span className="tcm-pet-line">or the pet: {boss.pet}</span>
      </>
    );
  } else if (variant === 'b') {
    body = (
      <>
        {boss.options.map((o, i) => (
          <span key={i} className="hud-group">
            {i > 0 && <Or />}
            <span className="tcm-row"><Icon src={o.icon} /><span className="hud-label">{o.need > 1 && !o.what.startsWith('Any') ? `${o.need} × ${o.what}` : o.what}</span> <Count o={o} /></span>
            <Checklist o={o} icons />
          </span>
        ))}
        <span className="hud-group"><Or /><span className="tcm-row tcm-pet"><Icon src={boss.petIcon} dim /><span className="hud-label">{boss.pet}</span><span className="tcm-note">clears it</span></span></span>
      </>
    );
  } else if (variant === 'c') {
    body = (
      <>
        {many && <span className="tcm-sub">Get one of these</span>}
        {boss.options.map((o, i) => (
          <span key={i} className="hud-group tcm-pick">
            <span className="tcm-row"><Icon src={o.icon} /><span className="hud-label">{o.what}</span><span className="tcm-right"><Count o={o} /></span></span>
            <Checklist o={o} icons={false} />
          </span>
        ))}
        <span className="hud-group tcm-pick"><span className="tcm-row tcm-pet"><Icon src={boss.petIcon} dim /><span className="hud-label">{boss.pet} (pet)</span><span className="tcm-right"><span className="hud-count">0/1</span></span></span></span>
      </>
    );
  } else {
    body = boss.options.map((o, i) => (
      <span key={i} className="hud-group">
        {i > 0 && <Or />}
        <span className="tcm-row"><Icon src={o.icon} /><span className="hud-label">{o.need > 1 && !o.what.startsWith('Any') ? `${o.need} × ${o.what}` : o.what}</span> <Count o={o} /></span>
        <Checklist o={o} icons />
      </span>
    ));
  }
  return (
    <div className={`hud-plaque tcm tcm-${variant}`} role="status" aria-label={`Task: ${boss.name}`}>
      <span className="tcm-head">
        <span className="hud-title">{boss.name}</span>
        {variant === 'd' && <span className="tcm-badge" title={`${boss.pet} clears ${boss.name} at once`}><Icon src={boss.petIcon} dim /></span>}
      </span>
      {body}
    </div>
  );
}

/** `/preview?scene=taskcard`: every look on both sample bosses, at the right column's card width. */
export default function TaskCardScene() {
  return (
    <main className="game play3 tcm-scene">
      {CARD_VARIANTS.map((v) => (
        <section key={v} className="tcm-col">
          <h2>{CARD_LABEL[v]}</h2>
          <div className="play-task"><TaskCardMock variant={v} boss={MOCK_BOSSES.zulrah} /></div>
          <div className="play-task"><TaskCardMock variant={v} boss={MOCK_BOSSES.vorkath} /></div>
        </section>
      ))}
    </main>
  );
}
