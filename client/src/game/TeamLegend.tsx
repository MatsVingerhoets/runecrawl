import { type CSSProperties, useLayoutEffect, useRef } from 'react';
import type { TeamToken } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { PORTRAIT, assignHeroes, heroPortrait } from './art';

/**
 * team-legend (owner 2026-10-20): the teams beside the board instead of name plates over the room content — one row per
 * team, its character's head in the team colour (the colour of the ring it stands on). A row is lit while that team's
 * character is on screen and dimmed while it is out of view; our own team comes first.
 * Play-screen layout (FEATURES #36, owner 2026-10-20): with `standing`, the rows run in standing order (end-boss finish
 * order first, then rooms cleared across every labyrinth), each with a "7 rooms completed" line (owner 2026-10-20: a count only — a
 * time read like "last online"; never
 * which boss: that would give a rival's position away) and a medal once the team has beaten the end boss.
 */
export interface LegendStanding { rooms: number; medal?: 1 | 2 | 3; members?: string[] }
const PLACE = { 1: '1st', 2: '2nd', 3: '3rd' } as const;
const MEDALS = { 1: '#e8b830', 2: '#c0c8d0', 3: '#c07838' } as const;
export function TeamLegend({ teams, myTeamId, shown, standing }: { teams: TeamToken[]; myTeamId: string; shown: string[]; standing?: Record<string, LegendStanding> }) {
  const heroes = assignHeroes(teams.map((t) => t.teamId)); // the board's own assignment
  const byTeam = new Map<string, TeamToken>();
  for (const t of teams) if (!byTeam.has(t.teamId) || byTeam.get(t.teamId)!.ghost) byTeam.set(t.teamId, t); // a live token over a sighting
  const rank = (id: string) => { const st = standing?.[id]; return st?.medal ? -100 + st.medal : -(st?.rooms ?? 0) / 1000; };
  const rows = [...byTeam.values()].sort((a, b) => standing ? rank(a.teamId) - rank(b.teamId) : Number(b.teamId === myTeamId) - Number(a.teamId === myTeamId));
  return (
    <ul className="team-legend" aria-label="Teams">
      {rows.map((t) => {
        const face = heroes.get(t.teamId) ? heroPortrait(heroes.get(t.teamId)!.id) : null;
        const lit = shown.includes(t.teamId);
        return (
          <li key={t.teamId} className={`legend-row${lit ? ' is-shown' : ''}${t.teamId === myTeamId ? ' is-mine' : ''}`} style={{ '--team': t.color } as CSSProperties} tabIndex={0} aria-label={t.name}>
            <span className="legend-face">
              {face && <span style={{ width: PORTRAIT, height: PORTRAIT, backgroundImage: `url(${face.url})`, backgroundPosition: `${-face.x}px ${-face.y}px` }} />}
            </span>
            <span className="legend-text">
              <span className="legend-line">
                <FitName text={t.name.replace(/^team\s+/i, '')} />
                {standing?.[t.teamId]?.medal && <span className="legend-medal" style={{ background: MEDALS[standing[t.teamId]!.medal!] }}>{standing[t.teamId]!.medal}</span>}
              </span>
            </span>
            <TeamTip team={t} character={heroes.get(t.teamId)?.name} standing={standing?.[t.teamId]} lit={lit} />
          </li>
        );
      })}
    </ul>
  );
}

/** Owner 2026-10-20: every team name shows in full — a name too long for its row steps its font size down (1 px at a
 * time, to NAME_MIN) until it fits, instead of ending in "…"; re-measured when the row's width changes. */
const NAME_MIN = 12;
function FitName({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.fontSize = '';
      let size = parseFloat(getComputedStyle(el).fontSize);
      while (el.scrollWidth > el.clientWidth && size > NAME_MIN) el.style.fontSize = `${--size}px`;
    };
    fit();
    void document.fonts?.ready.then(fit); // Jersey 10 may land after the first measure
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    ro?.observe(el.parentElement ?? el);
    return () => ro?.disconnect();
  }, [text]);
  return <span ref={ref} className="legend-name">{text}</span>;
}

/** "1 room completed", "7 rooms completed". */
export const roomsCompleted = (n: number): string => `${n} ${n === 1 ? 'room' : 'rooms'} completed`;

/** Owner 2026-10-20: the row is just face + name; hovering (or focusing) it shows the team's details in the HUD's retro
 * tooltip — its character, members, rooms completed, an end-boss place, and where it stands right now (on screen / out of
 * view / a Tracking Rune sighting). Never a room, boss or labyrinth of a rival. */
function TeamTip({ team, character, standing, lit }: { team: TeamToken; character?: string; standing?: LegendStanding; lit: boolean }) {
  return (
    <span className="legend-tip" role="tooltip">
      <span className="legend-tip-name">{team.name}</span>
      {character && <span className="legend-tip-row">Plays as {character}</span>}
      {standing?.members && standing.members.length > 0 && <span className="legend-tip-row"><span className="legend-tip-k">Members</span> {standing.members.join(', ')}</span>}
      {standing && <span className="legend-tip-row">{roomsCompleted(standing.rooms)}</span>}
      {standing?.medal && <span className="legend-tip-row legend-tip-gold">Beat the end boss — {PLACE[standing.medal]}</span>}
      <span className="legend-tip-dim">{team.ghost ? `Seen ${agoLabel(team.ghost.at)} (Tracking Rune)` : lit ? 'On your screen' : 'Out of view'}</span>
    </span>
  );
}
