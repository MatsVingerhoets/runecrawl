import type { CSSProperties } from 'react';
import type { TeamToken } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { PORTRAIT, assignHeroes, heroPortrait } from './art';

/**
 * team-legend (owner 2026-10-20): the teams beside the board instead of name plates over the room content — one row per
 * team, its character's head in the team colour (the colour of the ring it stands on). A row is lit while that team's
 * character is on screen and dimmed while it is out of view; our own team comes first.
 * Play-screen layout (FEATURES #36, owner 2026-10-20): with `standing`, the rows run in standing order (end-boss finish
 * order first, then rooms cleared across every labyrinth), each with a "7 slain · 12m ago" line (a count and a time, never
 * which boss: that would give a rival's position away) and a medal once the team has beaten the end boss.
 */
export interface LegendStanding { slain: number; at?: string; medal?: 1 | 2 | 3 }
const MEDALS = { 1: '#e8b830', 2: '#c0c8d0', 3: '#c07838' } as const;
export function TeamLegend({ teams, myTeamId, shown, standing }: { teams: TeamToken[]; myTeamId: string; shown: string[]; standing?: Record<string, LegendStanding> }) {
  const heroes = assignHeroes(teams.map((t) => t.teamId)); // the board's own assignment
  const byTeam = new Map<string, TeamToken>();
  for (const t of teams) if (!byTeam.has(t.teamId) || byTeam.get(t.teamId)!.ghost) byTeam.set(t.teamId, t); // a live token over a sighting
  const rank = (id: string) => { const st = standing?.[id]; return st?.medal ? -100 + st.medal : -(st?.slain ?? 0) / 1000; };
  const rows = [...byTeam.values()].sort((a, b) => standing ? rank(a.teamId) - rank(b.teamId) : Number(b.teamId === myTeamId) - Number(a.teamId === myTeamId));
  return (
    <ul className="team-legend" aria-label="Teams">
      {rows.map((t) => {
        const face = heroes.get(t.teamId) ? heroPortrait(heroes.get(t.teamId)!.id) : null;
        const lit = shown.includes(t.teamId);
        return (
          <li key={t.teamId} className={`legend-row${lit ? ' is-shown' : ''}`} style={{ '--team': t.color } as CSSProperties} title={heroes.get(t.teamId)?.name}>
            <span className="legend-face">
              {face && <span style={{ width: PORTRAIT, height: PORTRAIT, backgroundImage: `url(${face.url})`, backgroundPosition: `${-face.x}px ${-face.y}px` }} />}
            </span>
            <span className="legend-text">
              <span className="legend-line">
                <span className="legend-name">{t.name.replace(/^team\s+/i, '')}</span>
                {t.teamId === myTeamId && <span className="legend-note">you</span>}
                {standing?.[t.teamId]?.medal && <span className="legend-medal" style={{ background: MEDALS[standing[t.teamId]!.medal!] }}>{standing[t.teamId]!.medal}</span>}
              </span>
              {standing?.[t.teamId] && <span className="legend-note">{standing[t.teamId]!.slain} slain{standing[t.teamId]!.at ? ` · ${agoLabel(standing[t.teamId]!.at!)}` : ''}</span>}
              {t.ghost && <span className="legend-note">seen {agoLabel(t.ghost.at)}</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
