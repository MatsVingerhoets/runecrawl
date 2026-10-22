import { useState } from 'react';
import type { ActiveEffect, TeamToken, TeamView } from '@runecrawl/shared';
import { EventCard, RulesModal } from './EventCard';
import { Hotbar } from './Hotbar';
import { HudSide, TaskPlaque, useHudScale } from './Hud';
import { PixiBoard } from './PixiBoard';
import { ActiveEffectsCard } from './TeamPanel';
import { TeamLegend } from './TeamLegend';
import { CARD_VARIANTS, MOCK_BOSSES, TaskCardMock, type CardVariant } from './TaskCardMock';

/**
 * Dev-only `/preview?scene=layout` (FEATURES #36, owner 2026-10-20): the mockup of the three-column play screen from the
 * real pieces — team legend left; board middle; event card, task card and active effects right; the hotbar across the bottom — with sample
 * standings (rooms completed, a medal) and placeholder event facts and the Rules scroll in the header navigation, for the owner to judge at 1920 × 950 and 1280.
 */
const HOUR = 3_600_000;
const FACTS: Record<string, Pick<TeamToken, 'roomsCompleted' | 'members' | 'finishPlace'>> = { far: { roomsCompleted: 9, finishPlace: 1, members: ['Zezima', 'Woox', 'B0aty'] }, me: { roomsCompleted: 7, members: ['Mats', 'Durial321', 'Lynx Titan'] }, other: { roomsCompleted: 4, members: ['Settled', 'Framed'] }, gold: { roomsCompleted: 1, members: ['Odablock', 'Skill Specs', 'Coxie'] } };
const SEEN = new Date(Date.now() - 12 * 60_000).toISOString(); // Team Gold stands in as a Tracking Rune ghost
const STARTS = new Date(Date.now() - 3 * 24 * HOUR).toISOString();
const ENDS = new Date(Date.now() + 2 * 24 * HOUR + 5 * HOUR).toISOString();

/** task-card-drop-checklist (owner 2026-10-21, look C): the task card on a sample Zulrah task, 3 of 4 uniques in — the real
 * plaque, fed sample drops (names made up). Only the card sees it; the board keeps the preview's own room. */
const ZULRAH = { title: 'Zulrah: 4 uniques', options: [[{ items: ['Tanzanite fang', 'Magic fang', 'Serpentine visage', 'Uncut onyx'], count: 4, label: 'Zulrah uniques' }]] };
const taskView = (view: TeamView): TeamView => ({
  ...view,
  rooms: view.rooms.map((r) => (r.id === view.state.currentRoom ? { ...r, task: ZULRAH, taskBase: undefined, caBonus: undefined } : r)),
  state: { ...view.state, currentRoomDone: false, progress: { 'serpentine visage': 1, 'magic fang': 1, 'tanzanite fang': 1 } },
  taskDrops: [
    { item: 'Serpentine visage', quantity: 1, by: 'TheMatss', at: STARTS },
    { item: 'Magic fang', quantity: 1, by: 'Durial321', at: STARTS },
    { item: 'Tanzanite fang', quantity: 1, by: 'TheMatss', at: STARTS },
  ],
});

export default function LayoutScene({ view, teams, effects }: { view: TeamView; teams: TeamToken[]; effects: ActiveEffect[] }) {
  const [shown, setShown] = useState<string[]>([]);
  const [rules, setRules] = useState(false);
  const [hudRef, hudVars, hudSlots] = useHudScale();
  const all = [...teams, { teamId: 'gold', name: 'Team Gold', color: '#e9c46a', room: teams[1]?.room ?? '', finished: false, roomsVisited: 3, ghost: { at: SEEN } }].map((t) => ({ ...t, ...FACTS[t.teamId] }));
  const withEffects = { ...view, activeEffects: effects };
  const params = new URLSearchParams(window.location.search), cardParam = params.get('card'), bossParam = params.get('boss'); // owner 2026-10-22 mockup: `&card=a|b|c|d&boss=zulrah`
  const card = CARD_VARIANTS.find((v): v is CardVariant => v === cardParam);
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
        <aside className="play3-left"><TeamLegend teams={all} myTeamId="me" shown={shown} /></aside>
        <div className="play3-mid">
          <PixiBoard view={view} teams={all} myTeamId="me" onShown={setShown} onMove={() => undefined} />
        </div>
        <aside className="play3-right">
          <EventCard name="RuneCrawl — Autumn event" startsAt={STARTS} endsAt={ENDS} />
          <div className="play-task">{card ? <TaskCardMock variant={card} boss={MOCK_BOSSES[bossParam === 'zulrah' ? 'zulrah' : 'vorkath']} /> : <TaskPlaque view={taskView(view)} />}<HudSide view={view} /></div>
          <ActiveEffectsCard view={withEffects} />
        </aside>
        {/* the hotbar needs ~1230 px for ten 3× slots: only the full width gives it that at 1280, so it spans all three columns */}
        <div className="hud-row play3-bar" ref={hudRef} style={hudVars}><Hotbar view={view} onUseKey={() => undefined} onUseItem={() => undefined} slots={hudSlots} /></div>
      </div>
      {rules && <RulesModal onClose={() => setRules(false)} />}
    </main>
  );
}
