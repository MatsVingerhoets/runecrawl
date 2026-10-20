import { useEffect, useRef } from 'react';
import type { RoomView, TeamToken, TeamView } from '@runecrawl/shared';
import { HERO_FRAME, HERO_ROSTER, HERO_WALK_FPS, assignHeroes } from './art';
import { PixiBoard } from './PixiBoard';

/**
 * Dev-only `/preview?scene=heroes` (team-characters-roster): the 10 team characters in the game's own renderer.
 * `scene=heroes`: the real board, 10 rooms, each team idling in its character's room as on a live board, the name plate
 * naming the character. `scene=heroes-walk`: a walk strip on the board's floor tile where every character paces back and forth in its
 * walk loop, mirrored to face the way it walks (its `faces`), so the walks and their direction can be judged live.
 */

/** The scene board: 10 rooms (5 × 2), one per character. */
const COLS = 5;
const roomId = (i: number) => `hs-${i}`;
const SCENE_VIEW: TeamView = {
  board: { id: 'hero-scene', name: 'Team characters', labyrinths: [{ id: 'hs', name: 'Team characters', theme: 'toa', grid: { cols: COLS, rows: 2 } }] },
  rooms: HERO_ROSTER.map((c, i): RoomView => ({ id: roomId(i), labyrinth: 'hs', kind: 'task', name: c.name, x: i % COLS, y: Math.floor(i / COLS), visited: true })),
  edges: HERO_ROSTER.flatMap((_, i) => [
    ...(i % COLS < COLS - 1 ? [{ from: roomId(i), to: roomId(i + 1) }] : []),
    ...(i < COLS ? [{ from: roomId(i), to: roomId(i + COLS) }] : []),
  ]),
  state: { currentRoom: roomId(0), currentRoomDone: true, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
};
const COLORS = ['#e63946', '#2a9d8f', '#457b9d', '#e9c46a', '#8d5a97'];

/** Ten team ids, each standing in the room of the character the assignment gives it (distinct for ≤ 10 teams). */
const TEAM_IDS = HERO_ROSTER.map((_, i) => `hero-scene-${i}`);

export function heroSceneTeams(): TeamToken[] {
  const who = assignHeroes(TEAM_IDS);
  return TEAM_IDS.map((teamId, i) => ({
    teamId,
    name: who.get(teamId)?.name ?? teamId, // the plate names the character
    color: COLORS[i % COLORS.length]!,
    room: roomId(HERO_ROSTER.findIndex((c) => c.id === who.get(teamId)?.id)),
    finished: false,
    roomsVisited: 1,
  }));
}

/** Walk strip layout, in board pixels (drawn at SCALE): 2 rows of 5 lanes, each walker pacing ±PACE around its lane centre. */
const LANE = 120;
const ROW = 84;
const PACE = 36;
const SPEED = 24; // px per second — a calm walk
const SCALE = 2;

type Frame = { x: number; y: number; w: number; h: number };
type Sheet = { frames: Record<string, { frame: Frame }>; meta: { image: string } };
const loadSheet = async (url: string): Promise<{ img: HTMLImageElement; frames: Record<string, { frame: Frame }> }> => {
  const sheet = (await (await fetch(url)).json()) as Sheet;
  const img = new Image();
  img.src = `/tiles/${sheet.meta.image}`;
  await img.decode();
  return { img, frames: sheet.frames };
};

/** A plain 2D canvas from the same atlas images (hero frames, the board's floor tile): a second WebGL context beside the
 * board's broke the headless capture browser ("Could not initialize shader"). */
function WalkStrip() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = canvas.current;
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx) return;
    let raf = 0;
    let stopped = false;
    void Promise.all([loadSheet('/tiles/heroes-64.json'), loadSheet('/tiles/runecrawl-32.json')]).then(([heroes, board]) => {
      if (stopped) return;
      const floor = board.frames.floor_base_01?.frame;
      const draw = () => {
        ctx.imageSmoothingEnabled = false;
        ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
        ctx.fillStyle = '#0b0908';
        ctx.fillRect(0, 0, 5 * LANE, 2 * ROW);
        if (floor) for (let y = 0; y < 2 * ROW; y += floor.h) for (let x = 0; x < 5 * LANE; x += floor.w) ctx.drawImage(board.img, floor.x, floor.y, floor.w, floor.h, x, y, floor.w, floor.h);
        const t = performance.now() / 1000;
        HERO_ROSTER.forEach((c, i) => {
          const x0 = (i % 5) * LANE + LANE / 2;
          const feet = Math.floor(i / 5) * ROW + ROW - 16;
          // back and forth at a steady pace (a triangle wave), turning at each end: the sprite faces the way it walks
          const period = (4 * PACE) / SPEED;
          const p = ((t + i * 0.37 * period) % period) / period;
          const right = p < 0.5;
          const x = Math.round(x0 + (right ? -PACE + p * 4 * PACE : PACE - (p - 0.5) * 4 * PACE));
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.beginPath();
          ctx.ellipse(x, feet, 14, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          const f = heroes.frames[`hero_${c.id}_walk_f${String(Math.floor(t * HERO_WALK_FPS) % 8).padStart(2, '0')}`]?.frame;
          if (f) {
            ctx.save();
            ctx.translate(x, feet - (c.feet + 1));
            if ((right ? 'right' : 'left') !== c.faces) ctx.scale(-1, 1);
            ctx.drawImage(heroes.img, f.x, f.y, f.w, f.h, -HERO_FRAME / 2, 0, f.w, f.h);
            ctx.restore();
          }
          ctx.font = '10px "Jersey 10", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#e8d9b0';
          ctx.fillText(c.name, x0, feet + 14);
        });
        raf = requestAnimationFrame(draw);
      };
      draw();
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
    };
  }, []);
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 16 }}>
      <canvas ref={canvas} width={5 * LANE * SCALE} height={2 * ROW * SCALE} />
    </div>
  );
}

const SCENE_TEAMS = heroSceneTeams();

/** `scene=heroes`: the board (one canvas per page — the headless capture browser stops painting a WebGL board beside a
 * second canvas); `scene=heroes-walk`: the walk strip. */
export default function HeroScene({ walk = false }: { walk?: boolean }) {
  return walk ? <WalkStrip /> : <PixiBoard view={SCENE_VIEW} teams={SCENE_TEAMS} myTeamId="hero-scene-0" revealAll onMove={() => undefined} />;
}
