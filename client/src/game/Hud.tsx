import { itemDef, itemName, osrsIconFile, type TaskDrop, type TeamView } from '@runecrawl/shared';
import { itemIcon, UNKNOWN_ICON } from './itemIcon';
import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { HOTBAR_SLOTS } from './Hotbar';
import { HUD_EDGE, HUD_ICON, HOTBAR_ICON, hudLayout, plaqueFor, scoutedPlaque, type TaskLine } from './hud';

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
  return (
    <div className="hud-plaque" role="status" aria-label={`Task: ${p.title}`} title={p.title}>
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
          {p.note && <span className="hud-sub hud-note">{p.note}</span>}
          {p.frozen && (
            // contract-04 (owner 2026-11-16): the room's own task stays on the card, chained and locked until the contract is done
            <span className="hud-frozen" role="group" aria-label={`${p.frozen.title}: locked until the Blood Contract is done, progress kept`} title="Locked until the Blood Contract is done. Progress is kept.">
              <span className="hud-frozen-task">
                <span className="hud-title">{p.frozen.title}</span>
                {p.frozen.lines.map((group, gi) => <span key={gi} className="hud-group hud-pick">{group.map((l, i) => <Line key={i} l={l} />)}</span>)}
              </span>
              <ChainCross />
              <span className="hud-frozen-lock" aria-hidden />
            </span>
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
function OsrsIcon({ item }: { item?: string }) {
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

/** The chain's art: 12 × 7 authored px, tiling along x (scripts/contract-chain.mjs). */
const CHAIN = { src: '/art/ui/ui_chain_01.png', w: 12, h: 7, k: 2 };
/** Where each column of a chain from corner to corner sits (pure, for the canvas below): the tile's column and the top y,
 * on the authored grid. The chain is sheared, never rotated — every column is the tile's own column moved a whole pixel,
 * so the links stay on the pixel grid at any box size. `down`: top-left → bottom-right, else bottom-left → top-right. */
export function chainColumns(w: number, h: number, down: boolean): { x: number; sx: number; y: number }[] {
  const run = Math.max(1, w - 1), fall = Math.max(0, h - CHAIN.h);
  return Array.from({ length: w }, (_, x) => ({ x, sx: x % CHAIN.w, y: Math.round(((down ? x : run - x) / run) * fall) }));
}

/**
 * contract-04 (owner 2026-11-16: "chains from corner to corner with the padlock in the center"): two chains across the
 * frozen task, one per diagonal, drawn on a canvas the size of the box (authored px, shown at 2×) and redrawn when the
 * box changes size.
 */
function ChainCross() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, box = canvas?.parentElement;
    if (!canvas || !box) return;
    const img = new Image();
    const draw = () => {
      const w = Math.floor(box.clientWidth / CHAIN.k), h = Math.floor(box.clientHeight / CHAIN.k);
      if (!img.complete || !img.naturalWidth || w < 2 || h < CHAIN.h) return;
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.clearRect(0, 0, w, h);
      for (const down of [true, false]) for (const c of chainColumns(w, h, down)) ctx.drawImage(img, c.sx, 0, 1, CHAIN.h, c.x, c.y, 1, CHAIN.h);
    };
    img.onload = draw;
    img.src = CHAIN.src;
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(draw);
    ro?.observe(box);
    return () => ro?.disconnect();
  }, []);
  return <canvas ref={ref} className="hud-frozen-chains" aria-hidden />;
}
