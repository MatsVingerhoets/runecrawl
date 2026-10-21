import { CheckBox } from './Hud';

/**
 * Owner 2026-10-21 (mockup, not wired): the task card also lists the drops that counted towards the goal, e.g.
 * "Zulrah uniques 3/4" and who got each — "TheMatss – Serpentine visage". Only counted drops. Four looks to pick from,
 * on `/preview?scene=layout&drops=a|b|c|d` (in the real right column) and `/preview?scene=taskdrops` (side by side).
 * Sample data: the Zulrah uniques from its collection log; the names are made up.
 */
export type DropsVariant = 'a' | 'b' | 'c' | 'd';
export const DROPS_VARIANTS: DropsVariant[] = ['a', 'b', 'c', 'd'];
export const DROPS_LABEL: Record<DropsVariant, string> = { a: 'A · Ledger', b: 'B · Pips', c: 'C · Checklist', d: 'D · Collection log' };

const GOAL = { title: 'Zulrah', label: 'Zulrah uniques', need: 4 };
const GOT = [
  { item: 'Serpentine visage', by: 'TheMatss' },
  { item: 'Magic fang', by: 'Durial321' },
  { item: 'Tanzanite fang', by: 'TheMatss' },
];
const ELIGIBLE = ['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx', 'Tanzanite mutagen', 'Magma mutagen', 'Jar of swamp', 'Pet snakeling'];

export function TaskDropsMock({ variant }: { variant: DropsVariant }) {
  const count = (
    <span className="hud-line">
      <span className="hud-label">{GOAL.label}</span> <span className="hud-count">{GOT.length}/{GOAL.need}</span>
    </span>
  );
  return (
    <div className={`hud-plaque tdm tdm-${variant}`} role="status" aria-label={`Task: ${GOAL.title}`}>
      <span className="hud-title">{GOAL.title}</span>
      {variant === 'a' && (
        <>
          {count}
          <ul className="tdm-list">
            {GOT.map((g) => (
              <li key={g.item} className="tdm-ledger"><span className="tdm-item">{g.item}</span><span className="tdm-dots" /><span className="tdm-by">{g.by}</span></li>
            ))}
          </ul>
        </>
      )}
      {variant === 'b' && (
        <>
          {count}
          <span className="tdm-pips" aria-hidden>{Array.from({ length: GOAL.need }, (_, i) => <span key={i} className={i < GOT.length ? 'is-got' : ''} />)}</span>
          <ul className="tdm-list">
            {GOT.map((g) => (
              <li key={g.item}><span className="tdm-by">{g.by}</span> <span className="tdm-dash">–</span> <span className="tdm-item">{g.item}</span></li>
            ))}
          </ul>
        </>
      )}
      {variant === 'c' && (
        <>
          {count}
          <ul className="tdm-list">
            {Array.from({ length: GOAL.need }, (_, i) => GOT[i]).map((g, i) => (
              <li key={i} className={`tdm-check${g ? ' is-got' : ''}`}>
                <CheckBox done={!!g} />
                {g ? <><span className="tdm-item">{g.item}</span><span className="tdm-by">{g.by}</span></> : <span className="tdm-open">{GOAL.need - GOT.length} more to go</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {variant === 'd' && (
        <>
          {count}
          <ul className="tdm-log">
            {ELIGIBLE.map((item) => {
              const got = GOT.filter((g) => g.item === item);
              return (
                <li key={item} className={got.length ? 'is-got' : ''}>
                  <span className="tdm-item">{item}</span>
                  {got.length > 0 && <span className="tdm-by">{got.map((g) => g.by).join(', ')}</span>}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}

/** `/preview?scene=taskdrops`: the four looks side by side, each at the right column's width. */
export function TaskDropsGallery() {
  return (
    <main className="game tdm-gallery">
      {DROPS_VARIANTS.map((v) => (
        <section key={v}>
          <h2>{DROPS_LABEL[v]}</h2>
          <div className="play-task"><TaskDropsMock variant={v} /></div>
        </section>
      ))}
    </main>
  );
}
