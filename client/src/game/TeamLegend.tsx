import { type CSSProperties, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { compareStanding, type TeamToken } from '@runecrawl/shared';
import { agoLabel } from './ago';
import { PORTRAIT, assignHeroes, heroPortrait } from './art';

/**
 * team-legend (owner 2026-10-20): the teams beside the board instead of name plates over the room content — one row per
 * team, its character's head in the team colour (the colour of the ring it stands on), lit while that team's character is
 * on screen and dimmed while it is out of view; the own team's name is underlined.
 * layout-03: the rows run in standing order (`compareStanding`: end-boss finish order first, then rooms completed across
 * every labyrinth), with a medal once a team beat the end boss; hovering a row shows its members and rooms completed.
 * All of it comes from the tokens' public facts — never a rival's room, boss or labyrinth.
 */
const MEDALS: Record<number, string> = { 1: '#e8b830', 2: '#c0c8d0', 3: '#c07838' };
export function TeamLegend({ teams, myTeamId, shown }: { teams: TeamToken[]; myTeamId: string; shown: string[] }) {
  const heroes = assignHeroes(teams.map((t) => t.teamId)); // the board's own assignment
  const byTeam = new Map<string, TeamToken>();
  for (const t of teams) if (!byTeam.has(t.teamId) || byTeam.get(t.teamId)!.ghost) byTeam.set(t.teamId, t); // a live token over a sighting
  const rows = [...byTeam.values()].sort(compareStanding);
  return (
    <ul className="team-legend" aria-label="Teams">
      {rows.map((t) => {
        const face = heroes.get(t.teamId) ? heroPortrait(heroes.get(t.teamId)!.id) : null;
        const lit = shown.includes(t.teamId);
        const medal = t.finishPlace !== undefined ? MEDALS[t.finishPlace] : undefined;
        return (
          <li key={t.teamId} className={`legend-row${lit ? ' is-shown' : ''}${t.teamId === myTeamId ? ' is-mine' : ''}`} style={{ '--team': t.color } as CSSProperties} tabIndex={0} aria-label={t.name}>
            <span className="legend-face">
              {face && <span style={{ width: PORTRAIT, height: PORTRAIT, backgroundImage: `url(${face.url})`, backgroundPosition: `${-face.x}px ${-face.y}px` }} />}
            </span>
            <span className="legend-text">
              <span className="legend-line">
                <FitName text={t.name.replace(/^team\s+/i, '')} />
                {medal && <span className="legend-medal" style={{ background: medal }} aria-label={`finished ${t.finishPlace}`}>{t.finishPlace}</span>}
              </span>
            </span>
            <TeamTip team={t} />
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
 * tooltip — its members and rooms completed (the owner dropped the character, end-boss and where-it-is lines). Never a room,
 * boss or labyrinth of a rival. Owner 2026-10-21: while a team shows as a Tracking Rune ghost, the card adds when it was
 * seen ("Seen 12m ago") — the line the name plates used to carry. */
function TeamTip({ team }: { team: TeamToken }) {
  return (
    <span className="legend-tip" role="tooltip">
      <span className="legend-tip-name">{team.name}</span>
      {team.members && team.members.length > 0 && <span className="legend-tip-row"><span className="legend-tip-k">Members</span> {team.members.join(', ')}</span>}
      {team.roomsCompleted !== undefined && <span className="legend-tip-row">{roomsCompleted(team.roomsCompleted)}</span>}
      {team.ghost && <SeenAgo at={team.ghost.at} />}
    </span>
  );
}

/** "Seen 12m ago", re-read every 30 s so an open card does not go stale. */
function SeenAgo({ at }: { at: string }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const ago = agoLabel(at, now);
  return <span className="legend-tip-row legend-tip-seen">Seen {ago}</span>;
}
