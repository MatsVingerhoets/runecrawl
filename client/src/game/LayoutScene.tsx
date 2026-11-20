import { useState } from 'react';
import { TASK_POOL, type ActiveEffect, type FeedEntry, type LogDrop, type TeamToken, type TeamView } from '@runecrawl/shared';
import { EventCard, RulesModal } from './EventCard';
import { Hotbar } from './Hotbar';
import { ContractCard, HudSide, TaskPlaque, useHudScale } from './Hud';
import { PixiBoard } from './PixiBoard';
import { ActiveEffectsCard } from './TeamPanel';
import { TeamLegend } from './TeamLegend';
import { ItemLog } from './ItemLog';

/**
 * Dev-only `/preview?scene=layout` (FEATURES #36, owner 2026-10-20): the mockup of the three-column play screen from the
 * real pieces — team legend left; board middle; event card, task card and active effects right; the hotbar across the bottom — with sample
 * standings (rooms completed, a medal) and placeholder event facts and the Rules scroll in the header navigation, for the owner to judge at 1920 × 950 and 1280.
 */
const HOUR = 3_600_000;
const FACTS: Record<string, Pick<TeamToken, 'roomsCompleted' | 'members' | 'finishPlace'>> = { far: { roomsCompleted: 9, finishPlace: 1, members: ['Zezima', 'Woox', 'B0aty'] }, me: { roomsCompleted: 7, members: ['Mats', 'Durial321', 'Lynx Titan'] }, other: { roomsCompleted: 4, members: ['Settled', 'Framed'] }, gold: { roomsCompleted: 1, members: ['Odablock', 'Skill Specs', 'Coxie'] } };
const CONTRACTED = new URLSearchParams(window.location.search).has('contract'); // contract-04: the own team and Team Green carry the legend's contract mark
const SEEN = new Date(Date.now() - 12 * 60_000).toISOString(); // Team Gold stands in as a Tracking Rune ghost
const STARTS = new Date(Date.now() - 3 * 24 * HOUR).toISOString();
const ENDS = new Date(Date.now() + 2 * 24 * HOUR + 5 * HOUR).toISOString();

/** The task card (owner 2026-10-21 checklist, 2026-10-22 look C) on a sample Vorkath task — 4 heads or a Dragonbone
 * necklace, or the pet; 2 heads in — the real plaque, fed sample drops (names made up). `&boss=zulrah`: 3 of any 4 Zulrah
 * uniques; `&boss=zulrah-vorkath` / `trio`: multi-boss rooms. Only the card sees it; the board keeps the preview's own room. */
const SAMPLES = {
  vorkath: {
    task: { title: 'Vorkath: 4 heads or a necklace', options: [[{ items: ["Vorkath's head"], count: 4 }], [{ items: ['Dragonbone necklace'], count: 1 }]], pet: 'Vorki' },
    progress: { "vorkath's head": 2 },
    drops: [{ item: "Vorkath's head", quantity: 1, by: 'TheMatss', at: STARTS }, { item: "Vorkath's head", quantity: 1, by: 'Durial321', at: STARTS }],
  },
  zulrah: {
    task: { title: 'Zulrah: 4 uniques', options: [[{ items: ['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'], count: 4 }]], pet: 'Pet Snakeling' },
    progress: { 'serpentine visage': 1, 'magic fang': 1, 'tanzanite fang': 1 },
    drops: [
      { item: 'Serpentine visage', quantity: 1, by: 'TheMatss', at: STARTS },
      { item: 'Magic fang', quantity: 1, by: 'Durial321', at: STARTS },
      { item: 'Tanzanite fang', quantity: 1, by: 'TheMatss', at: STARTS },
    ],
  },
  // multi-room-02: multi-boss rooms from the task pool (scripts/task-pool-sim.mjs mzv#1, mwt#1) — a section per boss
  'zulrah-vorkath': {
    task: {
      title: "Zulrah + Vorkath: a Zulrah unique and 2 Vorkath's heads",
      options: [[
        { items: ['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'], count: 1, boss: 'Zulrah', pet: 'Pet Snakeling' },
        { items: ["Vorkath's head"], count: 2, boss: 'Vorkath', pet: 'Vorki' },
      ]],
    },
    progress: { "vorkath's head": 1 },
    drops: [{ item: "Vorkath's head", quantity: 1, by: 'Durial321', at: STARTS }],
  },
  trio: {
    task: {
      title: "Wilderness trio: a unique from Artio, Spindel and Calvar'ion",
      options: [[
        { items: ['Claws of Callisto', 'Tyrannical ring', 'Voidwaker hilt'], count: 1, boss: 'Artio', pet: 'Callisto cub' },
        { items: ['Fangs of Venenatis', 'Treasonous ring', 'Voidwaker gem'], count: 1, boss: 'Spindel', pet: 'Venenatis spiderling' },
        { items: ["Skull of Vet'ion", 'Ring of the gods', 'Voidwaker blade'], count: 1, boss: "Calvar'ion", pet: "Vet'ion Jr." },
      ]],
    },
    progress: { 'tyrannical ring': 1, 'venenatis spiderling': 1 },
    drops: [{ item: 'Tyrannical ring', quantity: 1, by: 'TheMatss', at: STARTS }, { item: 'Venenatis spiderling', quantity: 1, by: 'Woox', at: STARTS }],
  },
};
/** item-log-widget: a sample afternoon for the log — items got, used and used on the team, in the feed's own wording (newest first). */
const LOG_SAMPLE: FeedEntry[] = ([
  ['reward', true, 'lucky-coin', 'Mats took a Lucky Coin from the Buff pool.', 1],
  ['item', false, 'curse-of-burden', 'Team Green used a Curse of Burden on you: your Shield blocked it.', 4],
  ['item', true, 'thiefs-hand', "Durial321 used a Thief's Hand on Team Blue: you took their Smoke Bomb.", 9],
  ['reward', true, 'rune:vault', 'A rune dropped with the loot: a Vault Rune.', 16],
  ['item', false, 'random-teleport', 'A rival team used a Random Teleport on you: it worked.', 31],
  ['item', true, 'shield', 'Lynx Titan used a Shield.', 44],
  ['reward', true, 'shield', 'Lynx Titan took a Shield from the Buff pool.', 45],
  ['item', false, 'thiefs-hand', "Team Green used a Thief's Hand on you: your Mirror Charm sent it back — you took their Cloak of Invisibility.", 62],
  ['reward', true, 'mirror-charm', 'Your team left before choosing: the reward from the Buff pool was a Mirror Charm.', 95],
  ['item', true, 'clairvoyance', 'Mats used a Clairvoyance.', 130],
  ['reward', true, 'clairvoyance', 'Mats took a Clairvoyance from treasure.', 131],
  ['reward', true, 'cloak', 'Durial321 took a Cloak of Invisibility the Scavenger Bag found.', 200],
] as const).map(([kind, mine, item, text, min], i) => ({ id: `log-${i}`, at: new Date(Date.now() - min * 60_000).toISOString(), kind, mine, item, text }));

/** The log's sample OSRS drops and event news (Drops and Event tabs). */
const DROP_SAMPLE: LogDrop[] = ([["Vorkath's head", 1, 'Durial321', 'Vorkath', 6], ["Vorkath's head", 1, 'TheMatss', 'Vorkath', 38], ['Magic fang', 1, 'TheMatss', 'Zulrah', 120], ['Dragon bones', 2, 'Lynx Titan', 'Vorkath', 150]] as const)
  .map(([item, quantity, by, source, min], i) => ({ id: `d${i}`, item, quantity, by, source, at: new Date(Date.now() - min * 60_000).toISOString() }));
LOG_SAMPLE.push(...([['Team Blue cleared Tombs of Amascut: 1st, Legendary reward.', 75], ['Your team cleared Tombs of Amascut: 2nd, Rare reward.', 20]] as const).map(([text, min], i) => ({ id: `boss-${i}`, at: new Date(Date.now() - min * 60_000).toISOString(), kind: 'boss' as const, mine: i === 1, text })));

const taskView = (view: TeamView): TeamView => {
  const key = new URLSearchParams(window.location.search).get('boss') ?? 'vorkath';
  // task-pool-02: `&pool=<id>` shows any pool task (e.g. gwd#1, raids#1, mwt#1) on the card, nothing collected yet
  const id = new URLSearchParams(window.location.search).get('pool');
  const fromPool = id ? [...TASK_POOL.monster, ...TASK_POOL.crypt, ...Object.values(TASK_POOL.boss)].find((t) => t.pool === id) : undefined;
  const s = fromPool ? { task: fromPool, progress: {}, drops: [] } : SAMPLES[key in SAMPLES ? (key as keyof typeof SAMPLES) : 'vorkath'];
  // contract-04: `&contract=1` puts the team under a sample Blood Contract — the card shows it instead of the room's task
  const contract = new URLSearchParams(window.location.search).has('contract') ? { title: 'Kill Zulrah 85 times', have: 31, need: 85, lockedRoom: view.state.currentRoom, by: 'Team Blue' } : null;
  return {
    ...view,
    rooms: view.rooms.map((r) => (r.id === view.state.currentRoom ? { ...r, task: s.task, taskBase: undefined, caBonus: undefined } : r)),
    state: { ...view.state, currentRoomDone: false, progress: s.progress, contract },
    taskDrops: s.drops,
  };
};

export default function LayoutScene({ view, teams, effects }: { view: TeamView; teams: TeamToken[]; effects: ActiveEffect[] }) {
  const [shown, setShown] = useState<string[]>([]);
  const [rules, setRules] = useState(false);
  const [hudRef, hudVars, hudSlots] = useHudScale();
  const all = [...teams, { teamId: 'gold', name: 'Team Gold', color: '#e9c46a', room: teams[1]?.room ?? '', finished: false, roomsVisited: 3, ghost: { at: SEEN } }].map((t) => ({ ...t, ...FACTS[t.teamId], ...(CONTRACTED && (t.teamId === 'me' || t.teamId === 'other') ? { contracted: true } : {}) }));
  const withEffects = { ...view, activeEffects: effects };
  return (
    <main className="game play3">
      <header className="topbar">
        <span className="brand">RuneCrawl</span>
        <span className="who">Mats · <span className="swatch" style={{ background: '#e63946' }} /> Team Mats</span>
        <nav>
          <button type="button" className="link" onClick={() => setRules(true)}>Rules</button> {/* owner 2026-10-20: rules in the navigation */}
          <span className="link">Setup</span> <span className="link">Log out</span>
        </nav>
      </header>
      <div className="play3-grid">
        <aside className="play3-left"><TeamLegend teams={all} myTeamId="me" shown={shown} /><ItemLog feed={LOG_SAMPLE} drops={DROP_SAMPLE} /></aside>
        <div className="play3-mid">
          <PixiBoard view={view} teams={all} myTeamId="me" onShown={setShown} onMove={() => undefined} />
        </div>
        <aside className="play3-right">
          <EventCard name="RuneCrawl — Autumn event" startsAt={STARTS} endsAt={ENDS} />
          <ContractCard view={taskView(view)} />
          <div className="play-task"><TaskPlaque view={taskView(view)} /><HudSide view={view} /></div>
          <ActiveEffectsCard view={withEffects} />
        </aside>
        {/* the hotbar needs ~1230 px for ten 3× slots: only the full width gives it that at 1280, so it spans all three columns */}
        <div className="hud-row play3-bar" ref={hudRef} style={hudVars}><Hotbar view={view} onUseKey={() => undefined} onUseItem={() => undefined} slots={hudSlots} /></div>
      </div>
      {rules && <RulesModal onClose={() => setRules(false)} />}
    </main>
  );
}
