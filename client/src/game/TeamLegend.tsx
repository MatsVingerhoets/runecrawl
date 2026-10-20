import type { CSSProperties } from 'react';
import type { TeamToken } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { PORTRAIT, assignHeroes, heroPortrait } from './art';

/**
 * team-legend (owner 2026-10-20): the teams beside the board instead of name plates over the room content — one row per
 * team, its character's head in the team colour (the colour of the ring it stands on). A row is lit while that team's
 * character is on screen and dimmed while it is out of view; our own team comes first.
 */
export function TeamLegend({ teams, myTeamId, shown }: { teams: TeamToken[]; myTeamId: string; shown: string[] }) {
  const heroes = assignHeroes(teams.map((t) => t.teamId)); // the board's own assignment
  const byTeam = new Map<string, TeamToken>();
  for (const t of teams) if (!byTeam.has(t.teamId) || byTeam.get(t.teamId)!.ghost) byTeam.set(t.teamId, t); // a live token over a sighting
  const rows = [...byTeam.values()].sort((a, b) => Number(b.teamId === myTeamId) - Number(a.teamId === myTeamId));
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
            <span className="legend-name">{t.name.replace(/^team\s+/i, '')}</span>
            {t.teamId === myTeamId && <span className="legend-note">you</span>}
            {t.ghost && <span className="legend-note">seen {agoLabel(t.ghost.at)}</span>}
          </li>
        );
      })}
    </ul>
  );
}
