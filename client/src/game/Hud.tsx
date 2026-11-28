import { itemDef, itemName, osrsIconFile, type TaskDrop, type TeamView } from '@runecrawl/shared';
import { itemIcon, UNKNOWN_ICON } from './itemIcon';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { HOTBAR_SLOTS } from './Hotbar';
import { HUD_EDGE, HUD_ICON, HOTBAR_ICON, contractPlaque, hudLayout, plaqueFor, scoutedPlaque, type TaskLine } from './hud';

/**
 * The HUD (hud-01): a small pixel plaque in the hotbar row with the current room's task and progress — the game's own
 * answer to "what do I need here?", so the text panel's task line can go (owner: no text lists on the play screen).
 */
export function TaskPlaque({ view, hover = null }: { view: TeamView; /** room-types-14: a hovered scouted room shows its task instead. */ hover?: string | null }) {
  // ca-07: a running Hall trial counts down, so the plaque re-renders every few seconds while one runs
  const running = view.rooms.find((r) => r.id === view.state.currentRoom)?.hall?.run?.state === 'active';
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!running) return;
    const tick = () => setNow(Date.now());
    const first = window.setTimeout(tick, 0), t = window.setInterval(tick, 5000);
    return () => { window.clearTimeout(first); window.clearInterval(t); };
  }, [running]);
  const p = scoutedPlaque(view, hover) ?? plaqueFor(view, now);
  if (!p) return null;
  const card = plaque(p);
  // contract-04 (owner 2026-11-16: "lock the whole task card"): greyed out, chains from corner to corner, the padlock in the centre
  if (!p.locked) return card;
  return (
    <div className="hud-locked" title="Locked until the Blood Contract is done. Progress is kept.">
      {card}
      <ChainCross />
      <span className="hud-locked-lock" role="img" aria-label="locked until the Blood Contract is done" />
    </div>
  );
}

const plaque = (p: NonNullable<ReturnType<typeof plaqueFor>>) => {
  return (
    <div className={`hud-plaque${p.locked ? ' is-locked' : ''}`} role="status" aria-label={`Task: ${p.title}${p.locked ? ' (locked by a Blood Contract)' : ''}`} title={p.locked ? undefined : p.title}>
      <span className="hud-title">{p.title}</span>
      {'state' in p ? (
        <span className="hud-state">{p.state}</span>
      ) : (
        // owner 2026-10-22 (look C, "Pick one"): one section per way to finish — item icon, name, count on the right, the
        // drop checklist under it — then the boss's pet; "Get one of these" when the task itself has alternatives
        <>
          {p.lines.length > 1 && <span className="hud-sub">Get one of these</span>}
          {p.lines.map((group, gi) =>
            group.some((l) => l.boss) ? (
              // multi-room-02: a multi-boss room — one section per boss, its pet fills only that boss's lines
              bossSections(group).map(([boss, lines]) => <BossSection key={`${gi}-${boss}`} boss={boss} lines={lines} />)
            ) : (
              <span key={gi} className="hud-group hud-pick">
                {group.map((l, i) => <Line key={i} l={l} />)}
              </span>
            ),
          )}
          {p.pet && (
            <span className="hud-group hud-pick" title={`The pet clears ${p.title} at once`}>
              <span className="hud-line hud-pet"><OsrsIcon item={p.pet} /><span className="hud-label">{p.pet} (pet)</span><span className="hud-count">0/1</span></span>
            </span>
          )}
          {p.pets && (
            // task-pool-02: a family task — any member's pet clears it; one line, every pet's icon
            <span className="hud-group hud-pick" title={`Any of these pets clears ${p.title} at once: ${p.pets.join(', ')}`}>
              <span className="hud-line hud-pet hud-pets">
                <span className="hud-label">or a pet</span>
                <span className="hud-pet-icons">{p.pets.map((pet) => <OsrsIcon key={pet} item={pet} />)}</span>
                <span className="hud-count">0/1</span>
              </span>
            </span>
          )}
        </>
      )}
      {p.bonus && (
        <span className={`hud-bonus${p.bonus.done ? ' is-done' : ''}`} title={p.bonus.hint}>
          <CheckBox done={p.bonus.done} /> {p.bonus.label}
        </span>
      )}
    </div>
  );
};

/** contract-04 (owner 2026-11-16: "a second card … the blood contract border the same but red"): the contract that binds
 * the team, in the play cards' frame in red — its task, the count, who cast it. Nothing while no contract runs. */
export function ContractCard({ view }: { view: TeamView }) {
  const c = contractPlaque(view);
  if (!c) return null;
  return (
    <section className="contract-card" role="status" aria-label={`Blood Contract: ${c.title}, ${c.count}`}>
      <span className="hud-title">Blood Contract</span>
      <span className={`hud-line contract-line${c.done ? ' is-done' : ''}`}>
        <img className="contract-icon" src={itemIcon('blood-contract')} alt="" draggable={false} />
        <span className="hud-label">{c.title}</span><span className="hud-count">{c.count}</span>
      </span>
      {c.by && <span className="hud-sub contract-sub">Cast by {c.by}</span>} {/* the locked task card below says the rest */}
    </section>
  );
}

function Line({ l }: { l: TaskLine }) {
  return (
    <>
      <span className={`hud-line${l.done ? ' is-done' : ''}${l.modified ? ' is-modified' : ''}`}>
        <OsrsIcon item={l.item} /><span className="hud-label">{l.label}</span><span className="hud-count">{l.count}</span>
      </span>
      {l.checklist && <DropChecklist {...l.checklist} single={!!l.item} />}
    </>
  );
}

/** multi-room-02: a group's lines by boss, in task order. */
const bossSections = (group: TaskLine[]): [string, TaskLine[]][] => {
  const by = new Map<string, TaskLine[]>();
  for (const l of group) by.set(l.boss ?? '', [...(by.get(l.boss ?? '') ?? []), l]);
  return [...by];
};

/**
 * multi-room-02 (owner 2026-11-02, look B): one boss's part of a multi-boss card — a header (check box, boss name, and the
 * boss's pet as a small dim icon at the right, full once a member has it: it fills this part only), then its lines.
 */
function BossSection({ boss, lines }: { boss: string; lines: TaskLine[] }) {
  const done = lines.every((l) => l.done), pets = lines.find((l) => l.pets)?.pets ?? [], petGot = lines.some((l) => l.petGot);
  return (
    <span className={`hud-group hud-pick hud-boss-section${done ? ' is-done' : ''}`}>
      <span className="hud-boss">
        <CheckBox done={done} /><span className="hud-boss-name">{boss}</span>
        {pets.length > 0 && (
          <span className={`hud-boss-pet${petGot ? ' is-got' : ''}`} title={`${pets.join(' or ')} (pet) fills ${boss}'s part`}>{pets.map((pet) => <OsrsIcon key={pet} item={pet} />)}</span>
        )}
      </span>
      {lines.map((l, i) => <Line key={i} l={l} />)}
    </span>
  );
}

/** An item's OSRS inventory icon from the wiki (scripts/osrs-icons.ts), centred in a 32-px box at 1×; a line of several
 * items keeps the empty box so the names stay in one column, and a missing icon hides itself. */
export function OsrsIcon({ item }: { item?: string }) {
  return (
    <span className="hud-osrs-icon" aria-hidden>
      {item && <img src={`/art/osrs/${osrsIconFile(item)}`} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden'; }} />}
    </span>
  );
}

/** task-card-drop-checklist (owner 2026-10-21, look C): a ticked row per drop that counted — item (× units when a stack
 * counted more than one) and the member who got it — then one empty box for what is still to go. A line of one item
 * (`single`, owner 2026-10-22) names only who got each, the item is on the line above. */
function DropChecklist({ got, left, single = false }: { got: TaskDrop[]; left: number; single?: boolean }) {
  if (got.length === 0 && left === 0) return null;
  return (
    <ul className="hud-checklist">
      {got.map((d, i) => (
        <li key={i} className="is-got">
          <CheckBox done />
          {single ? (
            <span className="hud-check-item">{d.by}{d.quantity > 1 ? ` ×${d.quantity}` : ''}</span>
          ) : (
            <>
              <span className="hud-check-item">{d.item}{d.quantity > 1 ? ` ×${d.quantity}` : ''}</span>
              <span className="hud-check-by">{d.by}</span>
            </>
          )}
        </li>
      ))}
      {left > 0 && (
        <li>
          <CheckBox done={false} />
          <span className="hud-check-open">{left} more to go</span>
        </li>
      )}
    </ul>
  );
}

/** ca-05: a pixel check box (9 × 9 art px at ×2), empty until the CA is done, then a parchment tick. */
export function CheckBox({ done }: { done: boolean }) {
  return (
    <svg className="hud-check" viewBox="0 0 9 9" width="18" height="18" shapeRendering="crispEdges" aria-label={done ? 'done' : 'not done'} role="img">
      <path d="M0 0h9v1H0zM0 8h9v1H0zM0 1h1v7H0zM8 1h1v7H8z" fill="currentColor" />
      {done && <path d="M2 4h1v1H2zM2 5h2v1H2zM3 6h2v1H3zM4 5h2v1H4zM5 4h2v1H5zM6 3h1v1H6zM6 2h1v1H6z" fill="#e8d9b0" />}
    </svg>
  );
}

/**
 * The hotbar's right-hand side (hud-02): armed items (Scavenger Bag, Greedy Hands, Mimic Lure) as dim markers with a
 * green edge, and the glowing "a reward waits" bag while an offer is open — tapping it brings the RewardModal back.
 */
export function HudSide({ view, onOpenReward }: { view: TeamView; onOpenReward?: () => void }) {
  const armed = view.state.armed ?? [];
  const waiting = view.pendingRewards?.length ?? 0;
  if (armed.length === 0 && waiting === 0) return null;
  return (
    <div className="hud-side">
      {armed.map((item) => (
        <span key={item} className="hud-armed" role="img" aria-label={`${itemName(item)} armed`} title={`${itemName(item)} — armed. ${itemDef(item)?.description ?? ''}`.trim()}>
          <img src={itemIcon(item)} alt="" draggable={false} />
        </span>
      ))}
      {waiting > 0 && onOpenReward && (
        <button type="button" className="hud-reward" onClick={onOpenReward} title={waiting === 1 ? 'A reward waits — tap to open it' : `${waiting} rewards wait — tap to open them`} aria-label="Open your reward">
          <img src={`/art/ui/${UNKNOWN_ICON}.png`} alt="" draggable={false} />
          {waiting > 1 && <span className="hotbar-count">{waiting}</span>}
        </button>
      )}
    </div>
  );
}

/**
 * hud-05: measure the HUD row and hand back the CSS variables that scale its slots, icons and plaque together
 * (`--hud-slot`, `--hud-icon`; see `hudLayout`), plus how many hotbar slots fit. The vars are undefined at the default
 * size so the stylesheet's media queries decide.
 */
export function useHudScale(): [(el: HTMLDivElement | null) => void, CSSProperties | undefined, number] {
  const [layout, setLayout] = useState({ slot: 0, slots: HOTBAR_SLOTS });
  const observer = useRef<ResizeObserver | null>(null);
  // a callback ref: the row is rendered only once the game view is in, so an effect on mount would find no node
  const ref = useCallback((el: HTMLDivElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!el || typeof ResizeObserver === 'undefined') { setLayout({ slot: 0, slots: HOTBAR_SLOTS }); return; }
    const measure = () => setLayout((was) => { const now = hudLayout(el.clientWidth, HOTBAR_SLOTS); return now.slot === was.slot && now.slots === was.slots ? was : now; });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    observer.current = ro;
  }, []);
  const { slot } = layout;
  const vars = slot ? ({ '--hud-slot': `${slot}px`, '--hud-icon': `${HUD_ICON}px`, '--hotbar-icon': `${HOTBAR_ICON}px`, '--hud-edge': `${HUD_EDGE}px` } as CSSProperties) : undefined;
  return [ref, vars, layout.slots];
}

/** The chain is drawn link by link on the authored grid (shown at CHAIN_K×): a ring seen from the side, then a link seen
 * edge-on through it, and so on. Colours as in scripts/contract-chain.mjs. */
const CHAIN_K = 2;
const CHAIN_INK: Record<string, string> = { o: '#14100c', L: '#c4beb0', M: '#8a8478', D: '#55504a', B: '#a39d90' };
const RING = ['.ooooo.', 'oLLLLLo', 'oL...Mo', 'oD...Do', 'oDDDDDo', '.ooooo.'];
const BAR = ['ooooo', 'oBBBo', 'oMMMo', 'ooooo'];
/** Authored px between one link's centre and the next, along the chain. */
const LINK_STEP = 4;
/**
 * Where the links of a chain from corner to corner sit (pure, for the canvas below): centres in whole authored px,
 * alternating ring and bar, evenly spaced along the diagonal — whole sprites placed on the pixel grid, never rotated or
 * sheared, so the chain keeps its weight at any card shape. `down`: top-left → bottom-right, else bottom-left → top-right.
 */
export function chainLinks(w: number, h: number, down: boolean): { x: number; y: number; ring: boolean }[] {
  const pad = 3, x0 = pad, x1 = w - 1 - pad, yA = pad, yB = h - 1 - pad;
  const [y0, y1] = down ? [yA, yB] : [yB, yA];
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / LINK_STEP) | 1); // odd: a ring at both corners
  return Array.from({ length: n }, (_, i) => ({ x: Math.round(x0 + ((x1 - x0) * i) / (n - 1)), y: Math.round(y0 + ((y1 - y0) * i) / (n - 1)), ring: i % 2 === 0 }));
}

/**
 * contract-04 (owner 2026-11-16: "chains from corner to corner with the padlock in the center"): two chains across the
 * locked task card, one per diagonal, drawn on a canvas the size of the card (authored px, shown at 2×) and redrawn when
 * the card changes size.
 */
function ChainCross() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, box = canvas?.parentElement;
    if (!canvas || !box) return;
    const draw = () => {
      const w = Math.floor(box.clientWidth / CHAIN_K), h = Math.floor(box.clientHeight / CHAIN_K);
      if (w < 12 || h < 12) return;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      const stamp = (rows: string[], cx: number, cy: number) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        ctx.fillStyle = CHAIN_INK[ch]!;
        ctx.fillRect(cx - (row.length >> 1) + x, cy - (rows.length >> 1) + y, 1, 1);
      }));
      for (const down of [true, false]) {
        const links = chainLinks(w, h, down);
        for (const l of links) if (l.ring) stamp(RING, l.x, l.y);
        for (const l of links) if (!l.ring) stamp(BAR, l.x, l.y); // the edge-on links lie over the rings they pass through
      }
    };
    draw();
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(draw);
    ro?.observe(box);
    return () => ro?.disconnect();
  }, []);
  return <canvas ref={ref} className="hud-locked-chains" aria-hidden />;
}
