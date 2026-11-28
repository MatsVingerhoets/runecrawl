import { useEffect, useRef } from 'react';
import { speechStamp, type Speech } from './hotbarUse';
import { AnimatedSprite, Application, Assets, BitmapText, Container, Graphics, Sprite, Text, Texture, type Ticker, Rectangle } from 'pixi.js';
import { inShape, isMultiBoss, type LabyrinthTheme, type RoomView, type TeamToken, type TeamView } from '@runecrawl/shared';
import { posKey } from './hotbarUse';
import { agoLabel } from './ago';
import { pointAt, RUN, runDir, runFacing, runMs, runPath, runProgress, type Point, type RunDir } from './heroRun';
import { HANDOFF_MS, LID_FRAMES, lidFrame, stillOpening } from './chestBurst';
import { DEFAULT_THEME, FONT, FONT_SIZE, HERO_FRAME, SPEECH_FONT_SIZE, assignHeroes, hasArt, heroFor, heroFrames, loadArt, sprite, tex, THEMES } from './art';
import { planRun, SCARAB, SCARAB_CLIP, SCARAB_FRAMES, CRITTER_FRAMES, scarabAt, scarabSprite, type Heading, type ScarabRun } from './scarab';
import { ENTRANCE_ROPE, MOTE_COLOR, SHAFT_COLOR, motesAt, shaftLight } from './entranceShaft';
import { hasSpores, sporesAt } from './spores';
import { grainsOf, stepTrickle, trickleState, trickleStreams, SAND, TRICKLE_LOOK, type TrickleLook, type TrickleSource, type TrickleState } from './sandTrickle';
import { WALL_TOP_ART, MULTI_TURN, multiTurnAt, diesLead, bossRoomStyle, BOSS_ROOM_DEFAULT, type BossRoomStyle, diesFrameAt, type BossDies, type BossHd, SCONCE_FRAMES, SCONCE_ART, COBWEB_ART, cobwebParts, CRYSTAL_ART, crystalParts, sconceGlow, type ExitDoorState, GROUND_SHADOW_ALPHA, groundShadow, ROOM_LIGHT, roomLight, lightStep, LIGHT_FADE, type RoomLight, type Doors, BOSS_DOOR, EXIT_DOOR_MS, EXIT_DOOR_AT, exitDoorAt, BOSS_CONTACT, BOSS_SIZE, BOSS_WALL_TOP, bossRoomParts, ancientPortalFrames, BOSS_PORTAL, PORTAL_CENTRE, PORTAL_FPS, portalLift, portalPart, CELL, CONTENT_ART, FLOOR_RECT, floorVariantFor, FLOORS, GAP, PITCH, roomParts, WALL, WALL_TOP, BARRIER_PREVIEW, corridorFloorCentre, WARDEN_HOVER, BOSS_HD, BOSS_PLATFORM, hoverLift, hoverShadow, WARDEN_DEFEAT, DEFEAT_DEBRIS, defeatAt, debrisAt } from './roomKit';
import { type BarrierKind, barrierKindFor, barrierReady, emblemReady, type BarrierState, dissolveFrameAt, loopFrameAt, makeBarrier, nextBarrierState } from './barrier';

import { mazeLayout, type MazeCell } from './mazeLayout';
import type { Part } from './roomKit';
import shieldBarrierUrl from './fx/shield_barrier_01.png';
import shieldBreakUrl from './fx/shield_break_01.png';
import mirrorFloatUrl from './fx/mirror_float_01.png';
import mirrorReflectUrl from './fx/mirror_reflect_01.png';
import teleportUrl from './fx/teleport_01.png';
import gateShatterVaultH from './fx/gate_mine_barrier_shatter_vault_h_02.png';
import gateShatterVaultV from './fx/gate_mine_barrier_shatter_vault_v_02.png';
import gateShatterCryptH from './fx/gate_mine_barrier_shatter_crypt_h_02.png';
import gateShatterCryptV from './fx/gate_mine_barrier_shatter_crypt_v_02.png';
import gateGlowRuneVault from './fx/gate_mine_rune_vault_glow_02.png';
import gateGlowNullShard from './fx/gate_mine_null_shard_glow_02.png';
import gateGlowRuneBone from './fx/gate_mine_rune_bone_glow_02.png';
import gateBreakNullShard from './fx/gate_mine_null_shard_break_03.png';
import { GATE, GATE_HIT_MS, gateItemPose, gateStep, auraAlpha, auraBack, blockStep, PORT, BREAK_FRAMES, BREAK_MS, breakFrame, mirrorOrbit, mirrorUp, portStep, REVEAL, revealedNow, revealMotes, revealStep, shieldUp, teleported, type BoardFx } from './boardFx';
import { enemySpriteFor } from './enemies';
import { itemIcon } from './itemIcon';
import { bossSeen, markBossSeen, replayKey, setReplayEnd } from './bossReplay';
import { blendFogField, contentAlpha, FOG, type FogCell, fogCells, fogField, type FogField, veilAlpha, veilPieces, type Visibility } from './fog';
import { createMist, type Mist } from './fogMist';

const KIT_ART = [...FLOORS, ...CONTENT_ART, ...SCONCE_FRAMES, ...SCONCE_ART.tob.frames, ...SCONCE_ART.cox.frames, ...COBWEB_ART, ...CRYSTAL_ART, ...SCARAB_FRAMES, WALL_TOP_ART.tob, WALL_TOP_ART.cox, ...CRITTER_FRAMES.tob, ...CRITTER_FRAMES.cox, ENTRANCE_ROPE];

/**
 * Grid renderer for the modular room kit (epic "Modular Egyptian Maze Room System", owner, 2026-09-28;
 * spec in art/ROOM-KIT.md). A cell is ASSEMBLED from parts, never a painted whole: floor variant,
 * four wall strips, four corners, door pieces on open sides, 0–3 wear overlays. Parts arrive one at a
 * time (each judged on the board before the next is generated): until a part exists it is a flat
 * placeholder rectangle. Rooms carry no text labels (owner, 2026-09-30). Fog: art/FOG-OF-WAR.md (fog.ts),
 * the boss room included until it is reached. Rebuilt from scratch on every view change.
 */
const CW = CELL; // 160 (art/ROOM-KIT.md; geometry lives in roomKit.ts)
const CH = CELL;
const FLOOR_TOP = FLOOR_RECT.y;
const FLOOR_BOTTOM = FLOOR_RECT.y + FLOOR_RECT.h;
const FLOOR_LEFT = FLOOR_RECT.x;
const FLOOR_RIGHT = FLOOR_RECT.x + FLOOR_RECT.w;
const PAD = 48; // plate padding around the grid
const TITLE_H = 48; // title band on top of the plate
const CORRIDOR = 96; // grid → boss room: an empty stretch, the boss room is not joined to the maze (boss-teleport)
const ALCOVE_W = BOSS_SIZE;
const PLATE_GAP = 32;
const WIN_W = 220;
const LABYRINTHS_SHOWN = 1; // the room look is being worked out on ToA alone (owner, 2026-09-28); 3 shows all
/**
 * Stand-in tint of the (ToA) room kit per labyrinth theme, until the CoX and ToB dungeons get kits of their own: a
 * multiply over every kit sprite (rooms, corridors, boss room) — never over content, labels or the portal. Used by the
 * portal test scene (art/PORTAL.md, portal-02); the live board shows ToA only, so it is untouched.
 */
const KIT_TINT: Record<LabyrinthTheme, number> = { toa: 0xffffff, cox: 0xa4c2a0, tob: 0xd8949f };
/** board-ambience-per-theme: sand takes the board's tint; blood and water keep their own colours. */
const TRICKLE_TINT: Record<LabyrinthTheme, number> = { toa: KIT_TINT.toa, cox: 0xffffff, tob: 0xffffff };
const WALL_PLACEHOLDER = 0x3a2c18;
const GHOST_ALPHA = 0.5; // sys-07: a sighting's hero is see-through; a small label over its head says when it was seen // flat band under the wall strips (shows through until every part exists)

export interface PixiBoardProps {
  view: TeamView;
  teams: TeamToken[];
  myTeamId: string;
  onMove: (to: string) => void;
  /** hud-02: a tap on the team's own room (open the chest, bring a boss prompt back); the cursor shows when it does something. */
  onHere?: () => void;
  /** Admin preview: every cell's walls are known. */
  revealAll?: boolean;
  /** Dev scenes: how many labyrinths to draw (the live board draws LABYRINTHS_SHOWN). */
  labyrinthsShown?: number;
  /** Dev preview only (portal-links-01, owner 2026-11-01): a coloured line joins the two ends of each pair, one colour per pair. */
  devLinks?: [string, string][];
  /** What our hero says: a speech bubble over its head (hotbar feedback, owner 2026-10-01). */
  speech?: Speech | null;
  /** Select mode (sys-12): the item being aimed and the rooms it can be used on; tap-to-move is off meanwhile. */
  targetMode?: { item: string; valid: string[] } | null;
  /** A valid room was tapped in select mode. */
  onTarget?: (room: string) => void;
  /**
   * Uncleared barriers (owner 2026-10-15, preview first): every plain corridor next to a room this team has not cleared
   * carries the purple barrier — passable, not a lock — and it dissolves once both its rooms are cleared.
   */
  clearBarriers?: boolean;
  /** The pointer entered a room (its id) or left it (null). */
  onHover?: (room: string | null) => void;
  /** team-legend: the teams whose character is on screen, reported when that set changes (the page places the legend) */
  onShown?: (teamIds: string[]) => void;
  /** anim-01-chest-open: a chest in `room` just opened with a find — RD's golden rays play once per new `id` */
  burst?: ChestBurstEvent | null;
  /** …and at the hand-off the chest's mouth on the page (client px, its on-screen size), where the found-item modal picks it up */
  onBurst?: (id: number, at: { x: number; y: number; size: number }) => void;
  /** Dev scenes: the camera's first zoom on the own room (default 1) */
  startZoom?: number;
  /** manual-upload-approval: a tap on a way out the team cannot take yet (the hero may say why) */
  onBlocked?: (to: string) => void;
  /** sys-15: one-shot item effects on a team's character; each id plays once, only while that character is in sight */
  fx?: readonly BoardFx[];
}

export interface ChestBurstEvent {
  id: number;
  room: string;
}

/** A chest opening under way (anim-01-chest-open): RD's golden-rays frames over the chest, then the hand-off at its mouth. */
interface BurstObj {
  id: number;
  room: string;
  start: number;
  /** the frames, drawn over the open chest (hidden meanwhile) until the last one is up */
  sprite: Sprite;
  frames: Texture[];
  /** where the card's sprite takes off (world px) */
  mouth: Rect;
  handed: boolean;
}

interface Scene {
  app: Application;
  world: Container;
  layer: Container;
  /** fog of war: clock, per-labyrinth mist + transition state (survives redraws so the mist never jumps) */
  fog: FogScene;
  /** boss exit doors (boss-exit-door): the last state seen per boss room, and when its reveal started (survives redraws) */
  doors: Map<string, { state: 'sealed' | 'open'; start?: number }>;
  /** barriers (barrier-04): the last state seen per door edge, and when its dissolve started (survives redraws, so a
   *  barrier only dissolves when we saw it locked, and a redraw mid-dissolve carries on instead of restarting) */
  barriers: Map<string, BarrierState>;
  /** sys-15b: where each door edge's barrier stands (world px, its frame centre), as the last draw placed it, and its drawn view */
  barrierAt: Map<string, { x: number; y: number; dir: 'h' | 'v'; flip: boolean; kind: BarrierKind; view?: Container }>;
  /** sys-15b gate unlocks under way: the item thrown at a barrier, the cracks, then the shatter (or the failed shard) */
  gates: { fx: BoardFx; start: number; key?: string; from?: { x: number; y: number }; hover?: { x: number; y: number }; item?: Sprite; ghosts?: Sprite[]; sparks?: Graphics; whole?: Container; fx2?: Sprite; dissolving?: boolean }[];
  /** this draw's animated doors, driven by doorTicker */
  doorObjs: DoorObj[];
  /** this draw's breathing room lights (crypt-06), driven by lightTicker */
  lightObjs: LightObj[];
  /** board-hd-05 ambience C: each room's sand sources (survive redraws, so a heap never vanishes mid-fade) and this draw's
   *  layers to paint them on, driven by trickleTicker */
  trickles: Map<string, TrickleState[]>;
  trickleObjs: { g: Graphics; states: TrickleState[]; tint: number }[];
  /** board-hd-05 ambience D: each cleared room's scarab (its next run or the run under way; survives redraws) and this
   *  draw's sprites, driven by scarabTicker */
  scarabs: Map<string, ScarabState>;
  scarabObjs: { sprite: Sprite; state: ScarabState; frames: Texture[] }[];
  /** task-pool-04: this draw's multi-boss room bosses, driven by turnTicker */
  turnObjs: TurnObj[];
  /** board-hd-06: this draw's dust layers over the entrance rooms' sunlight shafts, driven by moteTicker */
  moteObjs: { g: Graphics; tint: number; color: number }[];
  /** board-ambience-per-theme: CoX rooms' glowing spores, driven by sporeTicker */
  sporeObjs: { g: Graphics; key: string; tint: number }[];
  /** board-hd-08: this draw's hovering Warden (sprite at rest y) and its shadow on the dais, driven by hoverTicker */
  hoverObjs: { sprite: Sprite; restY: number; shadow: Graphics; cx: number; cy: number }[];
  /** the speech bubble layer (screen space, over the board) and where our hero's head tops out this draw (world px) */
  speech: { layer: Container; id: number | null; heroTop: { x: number; y: number } | null; hide: number | null;
    /** the bubble's anchor (tail tip) inside its box, and the last remark that already faded (never shown again) */
    tip: { x: number; y: number }; faded: number | null;
    /** hud-02: the bubble's width and tail, so placeSpeech can keep it on screen near the board's edges and re-aim the tail */
    box?: { w: number; cx: number; tailAt: number; drawTail: (tx: number) => void } };
  /** team-legend: this draw's characters (world px, feet) and the teams last reported on screen (visibleTicker) */
  spots: { teamId: string; x: number; y: number; /** a Tracking Rune sighting, not the live character */ ghost?: boolean; /** the drawn character (rebuilt with every redraw) */ token?: Container }[];
  /** sys-15b: teleports under way, by team — where the character left and when; the flash's sprite. */
  ports: Map<string, { from: { x: number; y: number }; start: number; s?: Sprite }>;
  /** sys-15b: reveals under way — a ring of light spreads over a room an item just told the team about (world px, the room's centre), the room shows lit inside it, motes rise. */
  pulses: { x: number; y: number; start: number; seed: number; /** the room in its own lit colours, shown inside the ring */ lit: Container; hole?: Graphics; dim?: Graphics; g?: Graphics }[];
  shown: string;
  onShown?: (ids: string[]) => void;
  /** this draw's Tracking Rune ghost labels ("Seen 12m ago"), kept current by visibleTicker */
  ghostLabels: { label: Text; at: string }[];
  /** anim-03-hero-run: each drawn team's last room and spot (a room change to a corridor neighbour runs from there), the
   * way each character faces since its last run, and the runs under way (they outlive a redraw: the new token picks up) */
  lastSpot: Map<string, { room: string; x: number; y: number }>;
  facing: Map<string, 'left' | 'right'>;
  runs: Map<string, HeroRun>;
  /** select mode (sys-12): the current mode + callback (read by the cell taps), this draw's cells and rects, the highlight layer and its pulsing outlines */
  target: { mode: { item: string; valid: string[] } | null; onTarget?: (room: string) => void };
  cells: Map<string, { c: Container; cursor: string }>;
  /** The hover callback (room-types-14: a scouted room's task shows on the plaque while hovered); swapped without a redraw. */
  hover?: (room: string | null) => void;
  anchors: Map<string, Rect>;
  targets: Container | null;
  targetObjs: Graphics[];
  /** anim-01-chest-open: this draw's chests (world rect + the drawn sprite per room), the effects layer over the board, the burst under way */
  chests: Map<string, Rect & { sprite?: Sprite; name?: string }>;
  fx: Container;
  burst: BurstObj | null;
  /** sys-15: the item effects under way and every id already played (so a re-render never replays one) */
  flashes: { fx: BoardFx; start: number; g: Graphics; s?: Sprite; at?: { x: number; y: number; front: boolean } }[];
  /** The Shield's standing barrier: the team that shows it (own team, while it holds one), its drawing, and when each team's barrier last broke. */
  aura: { teamId: string | null; g: Sprite | null; broke: Map<string, number> };
  /** The Mirror Charm floating around the own character while the team holds one: its sprite, and the holder under the
   * tokens it moves into on the far half of its ring (rebuilt with every redraw). */
  mirror: { teamId: string | null; s: Sprite | null; back: Container | null; at: { x: number; y: number; front: boolean; teamId: string; when: number } | null; spent: Map<string, number> };
  flashed: Set<string>;
}

interface DoorObj {
  start: number;
  /** ms the door sequence waits for a long defeat take (roomKit diesLead) */
  lead: number;
  room: Container;
  home: { x: number; y: number };
  slab: Sprite;
  /** the emblem glows (board-hd-08), each `lead` ms ahead of the eyes; `flash` = a second layer over its glow that
   * thickens it at the flicker's peaks (no additive blend: it leaks in Pixi) */
  /** the exit's frames, sealed → open (the theme's own: the Egyptian gate, Olm's crystal) */
  frames: readonly string[];
  glows: { flare: Sprite; flash: Sprite; lead: number }[];
  /** one-shot effects already spawned: the jolt's dust burst, the settle puff */
  burst: boolean; puff: boolean;
  /** the defeated HD boss (board-hd-08) */
  defeat: DefeatObj | DiesObj | null;
  dust: Container;
  /** dust motes drift at a steady speed; stone chips (`grav`) drop and come to rest on `floor` */
  motes: { g: Graphics; x: number; y: number; vx: number; vy: number; born: number; life: number; grav?: number; floor?: number }[];
  lastSpawn: number;
}

const DUST = [0x896a3e, 0x745c3a, 0x6a512e]; // the wall's own stone tones: dust off the lintel and the panels
const DUST_LIFE = 700;
const CHIPS = [0x543e23, 0x443118, 0x5f4828]; // darker stone chips ground off the panels' edges

/** Plays each opening door from its start time: slab frame, orb flare, rumble shake, dust (ticket boss-exit-door). */
/** A room light that breathes (crypt-06): its sprite, the light and its subject, and the step shown last. */
interface LightObj { g: Sprite; light: RoomLight; part: Part; doors: Doors; step: number }
/**
 * One texture per (sprite, spot, step), painted once from `roomLight`'s runs and shared by every draw: a breath only swaps
 * textures. (Filling the ~3 200 runs as Graphics rects on every step stalled the page once the corridor fade came in.)
 */
const lightTextures = new Map<string, Texture>();
function lightTexture(light: RoomLight, part: Part, step: number, doors: Doors): Texture {
  const key = `${part.name}:${part.x},${part.y}:${+doors.north}${+doors.east}${+doors.south}${+doors.west}:${step}`;
  const hit = lightTextures.get(key);
  if (hit) return hit;
  const size = CELL + 2 * LIGHT_FADE;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  for (const r of roomLight(light, part, step, doors)) {
    const a = Math.round(r.alpha * 255);
    for (let x = r.x; x < r.x + r.w; x++) img.data.set([(r.color >> 16) & 0xff, (r.color >> 8) & 0xff, r.color & 0xff, a], ((r.y + LIGHT_FADE) * size + x + LIGHT_FADE) * 4);
  }
  ctx.putImageData(img, 0, 0);
  const texture = Texture.from(canvas);
  texture.source.scaleMode = 'nearest';
  lightTextures.set(key, texture);
  return texture;
}
function lightTicker(scene: Scene) {
  return () => {
    const now = performance.now();
    for (const l of scene.lightObjs) {
      if (l.g.destroyed) continue;
      const step = ambienceRests() ? 0 : lightStep(l.light, now); // reduced motion: every light holds its rest frame
      if (step !== l.step) { l.g.texture = lightTexture(l.light, l.part, step, l.doors); l.step = step; }
    }
  };
}

/** board-hd-05 ambience C (owner approved it on the board 2026-10-24): a room's or corridor's sand, `streams`
 *  on their own timers, from any of its spots; the states survive redraws by `key`. */
function addTrickle(scene: Scene, layer: Container, key: string, spots: TrickleSource[], o: { x: number; y: number }, tint: number, streams: number, look: TrickleLook = SAND) {
  const now = performance.now();
  const states = scene.trickles.get(key) ?? Array.from({ length: streams }, () => trickleState(spots, now, Math.random, look));
  if (import.meta.env.DEV && /[?&]drip=1/.test(window.location.search) && !scene.trickles.has(key)) for (const st of states) st.next = now; // dev preview: pour at once instead of after the first gap
  scene.trickles.set(key, states);
  const g = new Graphics();
  g.position.set(o.x, o.y);
  layer.addChild(g);
  scene.trickleObjs.push({ g, states, tint });
}

/** board-ambience-per-theme: with reduced motion the board's moving ambience (sand, drips, critters, dust, spores) rests —
 *  nothing falls, crawls or drifts; the still pieces (carvings, lights, cobwebs, crystals) stay. */
const ambienceRests = (): boolean => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** board-hd-05: steps every drawn room's sand and repaints it; grains are 1 screen px (never under half an art px). */
function trickleTicker(scene: Scene) {
  return () => {
    const now = performance.now(), size = Math.max(0.5, 1 / scene.world.scale.x), rest = ambienceRests();
    for (const t of scene.trickleObjs) {
      if (t.g.destroyed) continue;
      t.g.clear();
      if (rest) continue;
      for (const s of t.states) {
        stepTrickle(s, now, Math.random, t.states.filter((o) => o !== s).map((o) => o.src));
        for (const p of grainsOf(s, now)) t.g.rect(Math.floor(p.x / size) * size, Math.floor(p.y / size) * size, size, size * p.len).fill({ color: p.tone, alpha: p.alpha }); // on the screen-pixel grid
      }
      t.g.tint = t.tint;
    }
  };
}

/** board-ambience-per-theme: the spores rising in some CoX rooms (spores.ts), 1 art px each. */
function sporeTicker(scene: Scene) {
  return () => {
    const now = performance.now();
    for (const o of scene.sporeObjs) {
      if (o.g.destroyed) continue;
      o.g.clear();
      if (ambienceRests()) continue;
      for (const p of sporesAt(o.key, now)) if (p.alpha > 0.02) o.g.rect(p.x, p.y, 1, 1).fill({ color: p.color, alpha: p.alpha });
      o.g.tint = o.tint;
    }
  };
}

/** board-hd-06: the dust drifting in each drawn entrance's sunlight shaft (entranceShaft.ts), 1 art px per mote. */
function moteTicker(scene: Scene) {
  return () => {
    const now = performance.now();
    for (const m of scene.moteObjs) {
      if (m.g.destroyed) continue;
      m.g.clear();
      if (ambienceRests()) continue;
      for (const p of motesAt(now)) if (p.alpha > 0) m.g.rect(p.x, p.y, 1, 1).fill({ color: m.color, alpha: p.alpha });
      m.g.tint = m.tint;
    }
  };
}

/** board-hd-08: the HD Warden's hover — the portal's float (roomKit WARDEN_HOVER) on the clock, its shadow redrawn per px of lift. */
function hoverTicker(scene: Scene) {
  let last = -1;
  return () => {
    const lift = hoverLift(performance.now());
    if (lift === last && scene.hoverObjs.every((h) => h.shadow.width > 0)) return;
    last = lift;
    for (const h of scene.hoverObjs) {
      if (h.sprite.destroyed || h.shadow.destroyed) continue;
      h.sprite.y = h.restY - lift;
      drawHoverShadow(h.shadow, h.cx, h.cy, lift);
    }
  };
}

/** The hovering boss's shadow on the dais: a pixel-crisp oval, a darker core and a lighter rim, smaller the higher it is. */
function drawHoverShadow(g: Graphics, cx: number, cy: number, lift: number, oval = hoverShadow(lift)) {
  const { rx, ry, alpha } = oval; // `oval`: a standing end boss's own fixed shadow (BOSS_HD stands)
  g.clear();
  for (let dy = -ry; dy <= ry; dy++) {
    const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2)));
    if (half <= 0) continue;
    const core = Math.abs(dy) < ry * 0.67 ? Math.floor(half * 0.67) : 0; // the core and the rim side by side, never stacked
    if (core > 0) g.rect(cx - core, cy + dy, 2 * core, 1).fill({ color: 0x0e0a06, alpha });
    const rims: [number, number][] = core > 0 ? [[cx - half, half - core], [cx + core, half - core]] : [[cx - half, 2 * half]];
    for (const [x0, w] of rims) if (w > 0) g.rect(x0, cy + dy, w, 1).fill({ color: 0x0e0a06, alpha: alpha * 0.55 });
  }
}

/** board-hd-08: the HD Warden's defeat on the dais (roomKit WARDEN_DEFEAT) — its frames and the drama around them. */
interface DefeatObj { sprite: Sprite; frames: Texture[]; shadow: Graphics; glow: Sprite; floor: Sprite; debris: Graphics; flash: Graphics; lift0: number; core: { x: number; y: number }; floorDy: number }
let redGlow: Texture | null = null;
/** A soft red light (a radial gradient, 128 px), scaled per use: the core's swelling glow and the light over the floor. */
function redGlowTexture(): Texture {
  if (redGlow) return redGlow;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,58,26,1)');
  r.addColorStop(1, 'rgba(255,40,10,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return (redGlow = Texture.from(c));
}
/** A standing end boss's defeat take (roomKit BossDies, Verzik): the frames once, its oval shadow shrinking away with it. */
interface DiesObj { sprite: Sprite; frames: Texture[]; shadow: Graphics; dies: BossDies; stands: NonNullable<BossHd['stands']> }
function makeDies(room: Container, dies: BossDies, stands: DiesObj['stands']): DiesObj {
  const shadow = new Graphics(), frames = dies.frames.map((n) => tex(n)), sprite = new Sprite(frames[0]!);
  sprite.anchor.set(dies.axis / dies.size, dies.bottom / dies.size);
  sprite.position.set(BOSS_CONTACT.x, BOSS_CONTACT.y);
  room.addChild(shadow, sprite);
  return { sprite, frames, shadow, dies, stands };
}
function drawDies(o: DiesObj, time: number) {
  const f = diesFrameAt(time, o.frames.length, o.dies.ms), k = o.dies.shadow[f] ?? 0;
  o.sprite.texture = o.frames[f]!;
  o.shadow.visible = k > 0;
  if (k > 0) drawHoverShadow(o.shadow, BOSS_CONTACT.x, BOSS_CONTACT.y + o.stands.dy, 0, { rx: Math.round(o.stands.rx * k), ry: Math.max(2, Math.round(o.stands.ry * Math.min(1, k))), alpha: o.stands.alpha * Math.min(1, k) }); // wider when it lies down, never taller or darker
}
function makeDefeat(room: Container, lift0: number): DefeatObj {
  const D = WARDEN_DEFEAT, rest = BOSS_CONTACT.y - WARDEN_HOVER.rest;
  const shadow = new Graphics(), glow = new Sprite(redGlowTexture()), floor = new Sprite(redGlowTexture()), debris = new Graphics(), flash = new Graphics();
  const frames = D.frames.map((n) => tex(n)), sprite = new Sprite(frames[0]!);
  sprite.anchor.set(D.axis / D.size, D.bottom / D.size);
  for (const l of [glow, floor]) { l.anchor.set(0.5); l.blendMode = 'screen'; }
  flash.rect(0, 0, BOSS_SIZE, BOSS_SIZE).fill({ color: 0xffffff });
  room.addChild(shadow, glow, sprite, debris, floor, flash);
  const at = defeatAt(D.burst, 0); // the debris flies from the core where it is at the burst
  const core = { x: BOSS_CONTACT.x - D.axis + D.core.x, y: rest - D.bottom - at.rise + D.core.y };
  return { sprite, frames, shadow, glow, floor, debris, flash, lift0, core, floorDy: BOSS_CONTACT.y - 4 - core.y };
}
function drawDefeat(o: DefeatObj, time: number) {
  const t = Math.min(time, 60_000); // the open room: long since at rest
  const D = WARDEN_DEFEAT, at = defeatAt(t, o.lift0), rest = BOSS_CONTACT.y - WARDEN_HOVER.rest;
  o.sprite.texture = o.frames[at.frame]!;
  o.sprite.position.set(BOSS_CONTACT.x + at.x, rest + at.y);
  if (at.lift === null) o.shadow.visible = false;
  else drawHoverShadow(o.shadow, BOSS_CONTACT.x, BOSS_CONTACT.y + WARDEN_HOVER.shadow.dy, at.lift);
  o.glow.visible = at.glow > 0; // swelling behind the core
  o.glow.alpha = 0.35 * at.glow;
  o.glow.scale.set((2 * (30 + 40 * at.glow)) / 128);
  o.glow.position.set(BOSS_CONTACT.x - D.axis + D.core.x + at.x, rest - D.bottom + at.y + D.core.y);
  o.floor.visible = at.floor > 0; // the red light washing over the floor after the burst
  o.floor.alpha = at.floor;
  o.floor.scale.set(220 / 128);
  o.floor.position.set(o.core.x, o.core.y + o.floorDy);
  o.flash.visible = at.flash !== null;
  if (at.flash) { o.flash.tint = at.flash.color; o.flash.alpha = at.flash.alpha; }
  o.debris.clear();
  const e = t - D.burst;
  if (e >= 0) for (const p of DEFEAT_DEBRIS) { // chunks + embers flung out; the chunks stay where they come to rest
    const q = debrisAt(p, e, o.floorDy);
    if (q.alpha <= 0) continue;
    const P = BOSS_PLATFORM, x = q.y === o.floorDy ? Math.min(P.x + P.w - p.size - 2, Math.max(P.x + 2, o.core.x + q.x)) : o.core.x + q.x; // landed: it stays on the dais
    o.debris.rect(x, o.core.y + q.y - p.size, p.size, p.size).fill({ color: p.color, alpha: q.alpha });
  }
}

interface ScarabState { next: number; run: ScarabRun | null; heading: Heading | null }

/** board-hd-05 ambience D: a cleared room's scarab — a sprite clipped to the floor, so it comes out from under one wall and
 *  goes back under another (client/src/game/scarab.ts). Its first run starts somewhere within one gap from now. */
function addScarab(scene: Scene, layer: Container, key: string, o: { x: number; y: number }, tint: number, frames: readonly string[] = SCARAB_FRAMES) {
  const now = performance.now();
  const state = scene.scarabs.get(key) ?? { next: now + Math.random() * SCARAB.gapMs[1], run: null, heading: null };
  if (import.meta.env.DEV && /[?&]drip=1/.test(window.location.search) && !scene.scarabs.has(key)) state.next = now; // dev preview: the first run starts at once
  scene.scarabs.set(key, state);
  const holder = new Container();
  holder.position.set(o.x, o.y);
  const clip = new Graphics().rect(SCARAB_CLIP.x, SCARAB_CLIP.y, SCARAB_CLIP.w, SCARAB_CLIP.h).fill(0xffffff);
  const sp = sprite(frames[0]!);
  sp.anchor.set(0.5);
  sp.tint = tint;
  sp.visible = false;
  holder.addChild(clip, sp);
  holder.mask = clip;
  layer.addChild(holder);
  scene.scarabObjs.push({ sprite: sp, state, frames: frames.map((n) => tex(n)) });
}

/** task-pool-04: one boss of a multi-boss room — its sprite and floor shadow, which turn it has, its own see-through value. */
interface TurnObj { sp: Sprite; shadow?: Graphics; turn: { i: number; n: number }; alpha: number; dim: number; offset: number }
/** task-pool-04 (owner 2026-11-12: "shadow change is really cool ... lets go with 9"): a multi-boss room's bosses take turns on
 *  the enemy spot — the one standing there goes dark, the dark shape becomes the next boss, which lights up (roomKit multiTurnAt). */
function turnTicker(scene: Scene) {
  const mixTo = (dark: number) => { const c = (sh: number) => Math.round(255 + (((MULTI_TURN.dark >> sh) & 255) - 255) * dark); return (c(16) << 16) | (c(8) << 8) | c(0); };
  return () => {
    const frozen = import.meta.env.DEV ? (window as unknown as { __turnFreeze?: number }).__turnFreeze : undefined; // dev: hold the loop at t ms (captures)
    const now = performance.now();
    for (const o of scene.turnObjs) {
      if (o.sp.destroyed) continue;
      const at = multiTurnAt(frozen ?? now + o.offset, o.turn.i, o.turn.n);
      o.sp.visible = at.alpha > 0;
      o.sp.alpha = o.alpha * at.alpha;
      o.sp.tint = darken(mixTo(at.dark), o.dim);
      if (o.shadow && !o.shadow.destroyed) { o.shadow.visible = at.alpha > 0; o.shadow.alpha = at.alpha; }
    }
  };
}

/** board-hd-05: starts, moves and ends every drawn cleared room's scarab run (8 headings from 2 poses in quarter turns: the
 *  pixels stay whole). */
function scarabTicker(scene: Scene) {
  return () => {
    const now = performance.now();
    for (const { sprite: sp, state: s, frames } of scene.scarabObjs) {
      if (sp.destroyed) continue;
      if (ambienceRests()) { sp.visible = false; continue; }
      if (!s.run && now >= s.next) { s.run = planRun(now); s.heading = null; }
      if (!s.run) { sp.visible = false; continue; }
      const at = scarabAt(s.run, now, s.heading);
      if (at.done) {
        s.run = null;
        s.next = now + SCARAB.gapMs[0] + Math.random() * (SCARAB.gapMs[1] - SCARAB.gapMs[0]);
        sp.visible = false;
        continue;
      }
      s.heading = at.heading;
      const { frame, quarter } = scarabSprite(at.heading, at.leg); // straight or diagonal pose, turned in quarter turns
      sp.texture = frames[frame]!;
      sp.position.set(at.x + 0.5, at.y + 0.5); // an odd-sized frame turns about its centre pixel's middle: stays on the grid
      sp.rotation = (quarter * Math.PI) / 2;
      sp.visible = true;
    }
  };
}

function doorTicker(scene: Scene) {
  return () => {
    const now = performance.now();
    const frozen = import.meta.env.DEV ? (window as unknown as { __doorFreeze?: number }).__doorFreeze : undefined; // dev: hold the reveal at t ms (captures)
    for (const d of scene.doorObjs) {
      if (d.room.destroyed) continue;
      const raw = frozen ?? now - d.start, t = raw - d.lead; // a long defeat take plays first: the door's own clock starts `lead` later
      const at = exitDoorAt(t);
      d.slab.texture = tex(d.frames[at.frame]!);
      for (const g of d.glows) { const e = exitDoorAt(t + g.lead); g.flare.alpha = e.flare; g.flash.alpha = e.flash; }
      if (d.defeat && !d.defeat.sprite.destroyed) { if ('dies' in d.defeat) drawDies(d.defeat, raw); else drawDefeat(d.defeat, t); }
      d.room.position.set(d.home.x + at.offset.x, d.home.y + at.offset.y); // whole screen px: jolt, rumble, settle thud
      const spawn = (colors: readonly number[], m: Omit<DoorObj['motes'][number], 'g' | 'born'>) => {
        const g = new Graphics().rect(0, 0, 2, 2).fill({ color: colors[Math.floor(Math.random() * colors.length)]! });
        d.dust.addChild(g);
        d.motes.push({ ...m, g, born: now });
      };
      // board-hd-08: the gate parts — grit sifts from the lintel (the row above the panels), the middle panel grinds into
      // the sill (chips at its foot), the outer panels scrape past the jambs (chips at the jamb edges)
      const lintel = BOSS_DOOR.y - 2, sill = BOSS_DOOR.y + BOSS_DOOR.h - 2, mid = BOSS_DOOR.x + BOSS_DOOR.w / 2;
      const gateX = () => BOSS_DOOR.x + 2 + Math.floor(Math.random() * ((BOSS_DOOR.w - 4) / 2)) * 2;
      const chipX = () => { const r = Math.random(); return r < 0.5 ? mid - 8 + Math.floor(Math.random() * 8) * 2 : r < 0.75 ? BOSS_DOOR.x : BOSS_DOOR.x + BOSS_DOOR.w - 2; };
      if (!d.burst && t >= EXIT_DOOR_AT.jolt && t < EXIT_DOOR_AT.move + 200) { // the mechanism jolts: grit shaken out of the seams
        d.burst = true;
        for (let i = 0; i < 14; i++) {
          const top = i % 2 === 0, px = gateX();
          spawn(DUST, top
            ? { x: px, y: lintel, vx: 0, vy: 0.02 + Math.random() * 0.015, life: DUST_LIFE }
            : { x: px, y: sill, vx: (px < mid ? -1 : 1) * (0.015 + Math.random() * 0.02), vy: 0.006, life: DUST_LIFE });
        }
      }
      if (at.dust && now - d.lastSpawn > 70) { // while it grinds: grit sifts from the lintel, now and then a chip off a panel's edge
        d.lastSpawn = now;
        spawn(DUST, { x: gateX(), y: lintel, vx: 0, vy: 0.028, life: DUST_LIFE });
        if (Math.random() < 0.35) spawn(CHIPS, { x: chipX(), y: sill - 2, vx: (Math.random() - 0.5) * 0.02, vy: 0, grav: 0.0007, floor: sill + 4 + Math.floor(Math.random() * 3) * 2, life: 900 });
      }
      if (!d.puff && t >= EXIT_DOOR_AT.settle) { // the panels lock home: a last puff off the lintel and the sill
        d.puff = true;
        for (let i = 0; i < 8; i++) spawn(DUST, { x: gateX(), y: i % 2 ? lintel : sill, vx: (Math.random() - 0.5) * 0.02, vy: 0.012, life: DUST_LIFE });
      }
      d.motes = d.motes.filter((m) => {
        const age = now - m.born;
        if (age > m.life || m.g.destroyed) { m.g.destroy(); return false; }
        const y = m.grav ? Math.min(m.floor ?? Infinity, m.y + m.vy * age + 0.5 * m.grav * age * age) : m.y + m.vy * age;
        m.g.position.set(Math.round((m.x + m.vx * age) / 2) * 2, Math.round(y / 2) * 2); // on the 2-px pixel grid
        m.g.alpha = m.grav ? Math.min(1, 3 * (1 - age / m.life)) : 0.85 * (1 - age / m.life); // chips stay solid, then fade where they lie
        return true;
      });
    }
    scene.doorObjs = scene.doorObjs.filter((d) => !d.room.destroyed && (frozen !== undefined || now - d.start < EXIT_DOOR_MS + d.lead + DUST_LIFE || d.motes.length > 0));
  };
}

interface FogLab {
  /** target field and the shape it is morphing out of since `start` (performance.now ms) */
  field: FogField;
  from: FogField;
  start: number;
  /** visibility per cell now, the one before the last change, and when it changed */
  vis: Map<string, Visibility>;
  prevVis: Map<string, Visibility>;
  visAt: number;
  /** the team's room at the last draw: rooms that came into view because the team moved (the Tomb-Seer's ring, a
   *  portal's glimpse) are walking, not an item — no reveal for them (owner 2026-11-25) */
  room?: string;
  mist?: Mist;
}
interface FogScene {
  clock: number;
  sinceRender: number;
  labs: Map<string, FogLab>;
  /** rooms fading out while the mist closes over them */
  fades: { obj: Container; start: number; ms: number; from: number; to: number }[];
  /** each room's veil darkness, tweened toward its target; kept across redraws so a change always starts from what is on
   * screen (a redraw mid-tween, or two moves in quick succession, never makes the veil jump) */
  veils: Map<string, VeilTween>;
  /** each room's content-sprite visibility (1 shown, 0 gone), tweened the same way as the veil */
  shows: Map<string, VeilTween>;
  /** this draw's veil graphics / content-sprite containers and the tween that drives each */
  veilObjs: { g: Container; key: string; tweens: Map<string, VeilTween> }[];
}
interface VeilTween {
  from: number;
  to: number;
  start: number;
  ms: number;
}
const veilNow = (v: VeilTween, now: number) => v.from + (v.to - v.from) * ease((now - v.start) / v.ms);

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const sameField = (a: FogField, b: FogField) => a.w === b.w && a.h === b.h && a.data.every((v, i) => Math.abs(v - b.data[i]!) < 1e-4);
const sameVis = (a: Map<string, Visibility>, b: Map<string, Visibility>) => a.size === b.size && [...a].every(([k, v]) => b.get(k) === v);

/** The fog ticker: advances the mist clock, redraws each mist at FOG.cloudFps (FOG.transitionFps while a transition runs), runs the fades. */
function fogTicker(scene: Scene) {
  return (ticker: Ticker) => {
    const f = scene.fog;
    const now = performance.now();
    f.clock += ticker.deltaMS / 1000;
    f.sinceRender += ticker.deltaMS;
    let moving = false;
    const mixes = [...f.labs.values()].map((l) => {
      const m = ease((now - l.start) / FOG.hiddenToAdjacentMs);
      if (m < 1) moving = true;
      return m;
    });
    if (f.sinceRender >= 1000 / (moving ? FOG.transitionFps : FOG.cloudFps)) {
      f.sinceRender = 0;
      [...f.labs.values()].forEach((l, i) => l.mist?.update(f.clock, mixes[i]!));
    }
    for (const { g, key, tweens } of f.veilObjs) {
      const v = tweens.get(key);
      if (v && !g.destroyed) g.alpha = veilNow(v, now);
    }
    f.fades = f.fades.filter((d) => {
      if (d.obj.destroyed) return false;
      const k = ease((now - d.start) / d.ms);
      d.obj.alpha = d.from + (d.to - d.from) * k;
      return k < 1;
    });
  };
}

export function PixiBoard({ view, teams, myTeamId, onMove, onHere, revealAll = false, labyrinthsShown, devLinks, speech = null, targetMode, onTarget, clearBarriers = false, onHover, onShown, fx, burst = null, onBurst, startZoom, onBlocked }: PixiBoardProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const latest = useRef<PixiBoardProps>({ view, teams, myTeamId, onMove, onHere, revealAll, labyrinthsShown, devLinks, speech, clearBarriers, startZoom });
  const centeredOnce = useRef(false);

  useEffect(() => {
    const host = hostRef.current!;
    let cancelled = false;
    let scene: Scene | null = null;
    (async () => {
      const app = new Application();
      await app.init({ background: '#0b0908', resizeTo: host, antialias: false, roundPixels: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
      await loadArt();
      if (cancelled) {
        app.destroy(true, { children: true });
        return;
      }
      host.appendChild(app.canvas);
      const world = new Container();
      const layer = new Container();
      const speechLayer = new Container(); // screen space, over the board: the bubble keeps its size at any zoom
      const fx = new Container(); // anim-01-chest-open: board moments over everything in the world, under the speech bubble
      world.addChild(layer, fx);
      app.stage.addChild(world, speechLayer);
      scene = { app, world, layer, fog: { clock: 0, sinceRender: Infinity, labs: new Map(), fades: [], veils: new Map(), shows: new Map(), veilObjs: [] }, doors: new Map(), barriers: new Map(), doorObjs: [], lightObjs: [], trickles: new Map(), trickleObjs: [], scarabs: new Map(), scarabObjs: [], turnObjs: [], moteObjs: [], sporeObjs: [], hoverObjs: [], speech: { layer: speechLayer, id: null, heroTop: null, hide: null, tip: { x: 0, y: 0 }, faded: null }, spots: [], ghostLabels: [], lastSpot: new Map(), facing: new Map(), runs: new Map(), shown: '', onShown: (ids) => latest.current.onShown?.(ids), target: { mode: null }, cells: new Map(), anchors: new Map(), targets: null, targetObjs: [], chests: new Map(), fx, burst: null, flashes: [], flashed: new Set(), aura: { teamId: null, g: null, broke: new Map() }, mirror: { teamId: null, s: null, back: null, at: null, spent: new Map() }, ports: new Map(), pulses: [], barrierAt: new Map(), gates: [] };
      sceneRef.current = scene;
      scene.hover = latest.current.onHover;
      app.ticker.add(fogTicker(scene));
      app.ticker.add(doorTicker(scene));
      app.ticker.add(lightTicker(scene));
      app.ticker.add(trickleTicker(scene));
      app.ticker.add(scarabTicker(scene));
      app.ticker.add(turnTicker(scene));
      app.ticker.add(moteTicker(scene));
      app.ticker.add(sporeTicker(scene));
      app.ticker.add(hoverTicker(scene));
      app.ticker.add(speechTicker(scene));
      app.ticker.add(runTicker(scene));
      app.ticker.add(visibleTicker(scene));
      app.ticker.add(targetTicker(scene));
      app.ticker.add(burstTicker(scene, (id, at) => latest.current.onBurst?.(id, at)));
      app.ticker.add(flashTicker(scene));
      app.ticker.add(gateTicker(scene, () => latest.current.view.state.currentRoom));
      installPanZoom(app, world);
      draw(scene, latest.current, centeredOnce);
    })();
    const onVisible = () => { if (!document.hidden && sceneRef.current) draw(sceneRef.current, latest.current, centeredOnce); }; // a waiting boss sequence starts
    document.addEventListener('visibilitychange', onVisible);
    // the board takes the height the page leaves it (owner 2026-10-04: everything fits the window), which also changes
    // when a panel under it grows — Pixi's resizeTo only listens to the window, so follow the host box too
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => sceneRef.current?.app.resize());
    ro?.observe(host);
    return () => {
      cancelled = true;
      ro?.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      sceneRef.current = null;
      if (scene) {
        if (scene.speech.hide) clearTimeout(scene.speech.hide);
        for (const l of scene.fog.labs.values()) l.mist?.destroy();
        scene.app.destroy(true, { children: true });
        scene = null;
      }
    };
  }, []);

  useEffect(() => {
    latest.current = { ...latest.current, onShown };
  }, [onShown]);

  useEffect(() => {
    latest.current = { ...latest.current, onHover };
    if (sceneRef.current) sceneRef.current.hover = onHover;
  }, [onHover]);

  useEffect(() => {
    latest.current = { ...latest.current, view, teams, myTeamId, onMove, onHere, onBlocked, revealAll, labyrinthsShown, devLinks, clearBarriers };
    if (sceneRef.current) draw(sceneRef.current, latest.current, centeredOnce);
  }, [view, teams, myTeamId, onMove, onHere, onBlocked, revealAll, labyrinthsShown, devLinks, clearBarriers]);

  useEffect(() => {
    latest.current = { ...latest.current, onBurst };
  }, [onBurst]);

  // after the view's redraw above, so the chest already shows open and `scene.chests` knows where it stands
  useEffect(() => {
    if (burst && sceneRef.current && sceneRef.current.burst?.id !== burst.id) startBurst(sceneRef.current, burst, (id, at) => latest.current.onBurst?.(id, at));
  }, [burst]);

  // sys-15: new item effects start on the next frame; ids already played are skipped
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !fx) return;
    for (const f of fx) {
      if (scene.flashed.has(f.id)) continue;
      scene.flashed.add(f.id);
      if (f.kind === 'gate') { gateIcon(f.gate!.item); scene.gates.push({ fx: f, start: performance.now() }); continue; } // sys-15b: drawn by gateTicker
      const g = new Graphics();
      scene.fx.addChild(g);
      scene.flashes.push({ fx: f, start: performance.now(), g });
      if (f.kind === 'break') scene.aura.broke.set(f.teamId, performance.now());
      if (f.kind === 'reflect') scene.mirror.spent.set(f.teamId, performance.now());
    }
  }, [fx]);

  useEffect(() => {
    latest.current = { ...latest.current, speech };
    if (sceneRef.current) drawSpeech(sceneRef.current, latest.current);
  }, [speech]);

  useEffect(() => {
    latest.current = { ...latest.current, targetMode, onTarget };
    if (!sceneRef.current) return;
    const was = sceneRef.current.target.mode;
    sceneRef.current.target = { mode: targetMode ?? null, onTarget };
    drawTargets(sceneRef.current);
    if (targetMode && !was) frameTargets(sceneRef.current, [latest.current.view.state.currentRoom, ...targetMode.valid]); // room-types-16: a far portal comes into view
  }, [targetMode, onTarget]);

  return (
    <div className="board-row"> {/* layout-04: the page places the team legend (play3 left column); the board only reports who is on screen */}
      <div ref={hostRef} className="pixi-host" />
    </div>
  );
}

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface LabLayout {
  id: string;
  name: string;
  theme: LabyrinthTheme;
  cols: number;
  rows: number;
  /** Whether (x, y) belongs to the labyrinth's shape (board-layouts-01: L, U…; default the whole rectangle). */
  inShape: (x: number, y: number) => boolean;
  ox: number;
  oy: number;
  plate: Rect;
  alcove: Rect;
}

function layouts(view: TeamView, shown = LABYRINTHS_SHOWN): LabLayout[] {
  const list: LabLayout[] = [];
  let ox = PAD;
  const oy = PAD + TITLE_H;
  for (const lab of view.board.labyrinths.slice(0, shown)) {
    const cols = lab.grid?.cols ?? 7;
    const rows = lab.grid?.rows ?? 7;
    const gridW = cols * PITCH - GAP; // cells at the corridor pitch, no gap after the last one
    const gridH = rows * PITCH - GAP;
    const plate = { x: ox - PAD, y: oy - PAD - TITLE_H, w: gridW + CORRIDOR + ALCOVE_W + 2 * PAD, h: gridH + 2 * PAD + TITLE_H };
    const alcove = { x: ox + gridW + CORRIDOR, y: oy + Math.round((gridH - BOSS_SIZE) / 2), w: BOSS_SIZE, h: BOSS_SIZE }; // the boss room, centred on the grid
    const grid = lab.grid ?? { cols, rows };
    list.push({ id: lab.id, name: lab.name, theme: lab.theme ?? DEFAULT_THEME, cols, rows, inShape: (x, y) => inShape(grid, x, y), ox, oy, plate, alcove });
    ox = plate.x + plate.w + PLATE_GAP + PAD;
  }
  return list;
}

const text = (str: string, font: string, opts: { size?: number; wrap?: number; align?: 'left' | 'center' | 'right' } = {}) =>
  new BitmapText({
    text: str,
    style: { fontFamily: font, fontSize: opts.size ?? FONT_SIZE, wordWrap: opts.wrap !== undefined, wordWrapWidth: opts.wrap ?? 0, align: opts.align ?? 'center', lineHeight: (opts.size ?? FONT_SIZE) + 2 },
  });

const darken = (color: number, f: number) => {
  const r = Math.round(((color >> 16) & 0xff) * f);
  const g = Math.round(((color >> 8) & 0xff) * f);
  const b = Math.round((color & 0xff) * f);
  return (r << 16) | (g << 8) | b;
};

/**
 * One cell of the room kit, tinted down for fog (`dim` 1 = visited): the parts from `roomParts()`
 * (floor, walls, corners, doors) as sprites over a flat
 * placeholder band; a part whose art does not exist yet is skipped so the placeholder shows through.
 */
/**
 * The room-content layer (content-kit ticket 10): independent of the room shell, drawn from `cell.config` /
 * `cell.content` — sprites on their lane contact points (placement rules) and the label (label rules).
 * Swap a sprite name in the config and nothing else changes.
 */
/** The Combat Achievement badge on a Monster Room with a CA bonus (ca-05, scripts/marker-kit.mjs). */
function roomContent(o: { x: number; y: number }, dim: number, cell: MazeCell, sprites = new Container(), portal: readonly string[] | null = null, lights?: LightObj[], onSprite?: (part: Part, sp: Sprite) => void, turns?: TurnObj[], theme: LabyrinthTheme = 'toa'): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  c.addChild(sprites); // content sprites + label on their own, so fog of war can fade them out of a room that leaves view
  const addLight = (part: Part) => {
    const light = ROOM_LIGHT[part.name]!, step = lights && !ambienceRests() ? lightStep(light, performance.now()) : 0;
    const doors = { north: cell.north, east: cell.east, south: cell.south, west: cell.west };
    const g = new Sprite(lightTexture(light, part, step, doors)); // reaches half a corridor past the walls (the fade)
    g.position.set(-LIGHT_FADE, -LIGHT_FADE);
    if (lights && light.pulse) lights.push({ g, light, part, doors, step }); // breathes while the room is drawn live (not while the mist closes over it)
    g.tint = darken(0xffffff, dim);
    sprites.addChild(g);
  };
  if (portal === BOSS_PORTAL.ring) {
    if ([...BOSS_PORTAL.ring, ...BOSS_PORTAL.shadow].every((n) => hasArt(n))) sprites.addChild(bossPortal());
  } else if (portal && portal.every((n) => hasArt(n))) { // the portal lies in the middle of the room (art/PORTAL.md)
    const p = portalPart(undefined, undefined, portal);
    if (ROOM_LIGHT[p.name]) addLight(p); // room-ambient-light: the Ancient Portal lights its room in its own colour
    const sp = partSprite(p);
    sp.position.set(p.x, p.y);
    sprites.addChild(sp);
  }
  for (const part of cell.content) { // crypt-06: a lit room's light, under every sprite of the room
    if (part.light && hasArt(part.name)) addLight(part);
  }
  for (const part of cell.content) { // board-hd-06: the entrance's sunlight shaft, under the rope (two screen-blended layers)
    if (!part.shaft || !hasArt(part.name)) continue;
    const { cone, patch } = shaftLight();
    for (const runs of [cone, patch]) {
      const g = new Graphics();
      const mock = import.meta.env.DEV ? new URLSearchParams(window.location.search).get('shaft') : null; // dev: ?shaft=rrggbb tries another light colour
      const color = mock ? parseInt(mock, 16) : SHAFT_COLOR[theme]; // each board's own light (sun / moon / cave)
      for (const r of runs) g.rect(r.x, r.y, r.w, r.h).fill({ color, alpha: r.alpha });
      g.blendMode = 'screen'; // brightens the room's own floor, never greys it
      g.tint = darken(0xffffff, dim);
      sprites.addChild(g);
    }
  }
  for (const part of cell.content) {
    if (!hasArt(part.name)) continue;
    if (part.turn && !turns && part.turn.i > 0) continue; // a multi-boss room drawn still (leaving view): its first boss only
    let shadow: Graphics | undefined;
    if (part.shadow) { // room-types-17: the floor shadow under an object standing straight on the floor
      const g = shadow = new Graphics();
      for (const r of groundShadow(part)) g.rect(r.x, r.y, r.w, r.h);
      g.fill({ color: 0x000000, alpha: GROUND_SHADOW_ALPHA });
      g.tint = darken(0xffffff, dim);
      sprites.addChild(g);
    }
    const sp = partSprite(part); // animated when the part has frames (a known mimic breathing, room-types-05)
    sp.position.set(part.x, part.y);
    if (part.alpha !== undefined) sp.alpha = part.alpha; // a ghost room boss (task-pool-04)
    sp.tint = darken(0xffffff, dim);
    if (part.turn && turns) turns.push({ sp, shadow, turn: part.turn, alpha: part.alpha ?? 1, dim, offset: (Math.abs(o.x * 7 + o.y * 13) % 5) * 1700 }); // task-pool-04: takes its turn (turnTicker); rooms are out of step
    sprites.addChild(sp);
    onSprite?.(part, sp);
  }
  c.hitArea = { contains: (px, py) => px >= FLOOR_LEFT && py >= FLOOR_TOP && px <= FLOOR_RIGHT && py <= FLOOR_BOTTOM };
  // no '?' marker for known-but-unvisited rooms any more: the fog-of-war veil is what says "not entered yet" (owner, 2026-09-29)
  // no room labels (owner, 2026-09-30): the sprites speak for themselves; the task is shown in the panel under the board
  return c;
}

/** boss-portal-special: the boss teleport — its ½-size ring and shadow layers doubled, the ring floated in whole screen px. */
function bossPortal(): Container {
  const c = new Container();
  c.position.set(PORTAL_CENTRE.x - BOSS_PORTAL.rest.x, PORTAL_CENTRE.y - BOSS_PORTAL.rest.y);
  const shadows = BOSS_PORTAL.shadow.map((n) => tex(n));
  const shadow = new Sprite(shadows[0]);
  const ring = new AnimatedSprite(BOSS_PORTAL.ring.map((n) => tex(n)));
  shadow.scale.set(BOSS_PORTAL.scale);
  ring.scale.set(BOSS_PORTAL.scale);
  ring.animationSpeed = PORTAL_FPS / 60;
  const float = (f: number) => {
    const lift = portalLift(f);
    ring.y = -lift;
    shadow.texture = shadows[lift]!;
  };
  ring.onFrameChange = float;
  float(0);
  ring.play();
  c.addChild(shadow, ring);
  return c;
}

/** A kit part as a sprite: the whole frame, or the (w × h) crop at (ox, oy) when the part walks a longer run. */
const partSprite = (part: Part): Sprite => {
  if (part.frames && part.frames.every((n) => hasArt(n))) { // an animated part (the braziers' fire): a looping pixel-art animation
    const anim = new AnimatedSprite(part.frames.map((n) => tex(n)));
    anim.animationSpeed = (part.fps ?? 5) / 60;
    anim.gotoAndPlay(part.phase ?? 0);
    return anim;
  }
  return part.ox === undefined && part.oy === undefined ? sprite(part.name) : sprite(part.name, part.w, part.h, undefined, part.ox ?? 0, part.oy ?? 0);
};

/** The standalone boss room (boss-teleport 3): 2 × 2 cells of the same kit parts, no doors. */
function bossRoom(o: { x: number; y: number }, floor: string, key: string, tint = 0xffffff, door: ExitDoorState = 'sealed', style: BossRoomStyle = BOSS_ROOM_DEFAULT): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  const base = new Graphics();
  base.rect(0, 0, BOSS_SIZE, BOSS_SIZE).fill({ color: WALL_PLACEHOLDER });
  c.addChild(base);
  for (const part of bossRoomParts(floor, undefined, door, style)) {
    if (!hasArt(part.name)) continue;
    const p = partSprite(part);
    p.position.set(part.x, part.y);
    p.tint = part.untinted ? 0xffffff : tint; // a theme's own parts are authored as seen (olm-boss-room)
    p.label = part.name; // the exit door's frames go right over the back wall
    c.addChild(p);
  }
  return c;
}

function roomCell(o: { x: number; y: number }, th: (typeof THEMES)[LabyrinthTheme], dim: number, cell: MazeCell, tint = 0xffffff, theme: LabyrinthTheme = 'toa'): Container {
  const c = new Container();
  c.position.set(o.x, o.y);
  const walls = new Graphics();
  walls.rect(0, 0, CW, CH).fill({ color: darken(WALL_PLACEHOLDER, dim) });
  walls.rect(FLOOR_LEFT, FLOOR_TOP, FLOOR_RECT.w, FLOOR_RECT.h).fill({ color: darken(th.floor, dim) });
  c.addChild(walls);
  const light = SCONCE_ART[theme].frames.every((n) => hasArt(n)) ? SCONCE_ART[theme] : SCONCE_ART.toa; // each board's own wall light
  for (const part of [...roomParts(cell), ...cell.overlays, ...(cell.state === 'unknown' ? [] : theme === 'tob' ? cobwebParts(cell.key) : theme === 'cox' ? crystalParts(cell.key) : [])]) {
    if (!hasArt(part.name)) continue;
    if (part.name === SCONCE_FRAMES[0]) { // board-hd-05: a wall sconce's warm glow, under its sprite
      const g = new Graphics();
      for (const r of sconceGlow(part)) g.rect(r.x, r.y, r.w, r.h).fill({ color: light.own ? light.glow : r.color, alpha: r.alpha });
      g.tint = darken(light.own ? 0xffffff : tint, dim);
      c.addChild(g);
    }
    const isLight = part.name === SCONCE_FRAMES[0] && light.own;
    const own = part.name === WALL_TOP_ART.toa && hasArt(WALL_TOP_ART[theme]) ? { ...part, name: WALL_TOP_ART[theme] } : isLight ? { ...part, name: light.frames[0]!, frames: light.frames } : part; // each board's own carvings and light
    const p = partSprite(own);
    p.position.set(part.x, part.y);
    p.tint = darken(isLight || part.untinted ? 0xffffff : tint, dim);
    c.addChild(p);
  }
  return c;
}

/**
 * One barrier across a corridor (barrier-04, art/ROOM-KIT.md §Barriers), shown while `open` is false: a door edge's gate
 * variant while the door is locked, or the purple uncleared barrier while a room beside it is not cleared. When it opens
 * while we watch, the dissolve plays once — a redraw mid-dissolve carries on from the right frame — and an edge that was
 * already open when we first saw it draws nothing. The idle loop runs on a shared clock, so redraws never restart it.
 * The preview scene (`BARRIER_PREVIEW`) picks the kinds and dissolves every loop. `flip`: the side sheet leans west.
 */
function drawBarrier(scene: Scene, contents: Container, key: string, kind: BarrierKind | null, open: boolean, dir: 'h' | 'v', o: { x: number; y: number }, flip: boolean, demo = false, mark?: BarrierKind): void {
  const t = performance.now(), was = scene.barriers.get(key);
  const fc = corridorFloorCentre(dir);
  if (kind) scene.barrierAt.set(key, { x: o.x + fc.x, y: o.y + fc.y, dir, flip, kind });
  // sys-15b: a rune just broke this barrier — the gate effect draws it and its shatter, so no dissolve here
  if (open && scene.gates.some((g) => g.key === key && g.fx.gate?.open)) { scene.barriers.set(key, { state: 'open' }); return; }
  const now = nextBarrierState(was, open, t);
  scene.barriers.set(key, now);
  if (!kind || now.state === 'open' || !barrierReady(kind, dir) || (mark && !emblemReady(mark, dir)) || (demo && open)) return;
  const b = makeBarrier(kind, dir, loopFrameAt(t), mark);
  b.view.position.set(o.x + fc.x, o.y + fc.y);
  const at = scene.barrierAt.get(key);
  if (at) at.view = b.view;
  if (flip) b.view.scale.x = -1; // the east-leaning sprite mirrored (owner: the right one is the left one mirrored)
  contents.addChild(b.view);
  if (demo) {
    const loop = (): void => b.dissolve(() => setTimeout(() => { if (b.view.destroyed) return; b.reset(); loop(); }, 1000)); // preview: dissolve every loop, 1 s open, back
    loop();
  } else if (now.state === 'dissolving') {
    b.dissolveNow(dissolveFrameAt(t - now.start!), () => { if (scene.barriers.get(key)?.state === 'dissolving') scene.barriers.set(key, { state: 'open' }); });
  }
}

/** The gate kind a door edge shows: the door's rune, or in the barrier preview scene the kinds it was asked for. */
function doorKind(lab: { cols: number; rows: number }, door: { key: string }, x: number, y: number, dir: 'h' | 'v'): BarrierKind | null {
  if (!BARRIER_PREVIEW.on) return barrierKindFor(door.key);
  const near = dir === 'h' ? x + 0.5 < (lab.cols - 1) / 2 : y + 0.5 < (lab.rows - 1) / 2, k = BARRIER_PREVIEW.kinds;
  return k.length === 4 ? k[(dir === 'h' ? 1 : 0) + (near ? 0 : 2)]! : k[near ? 0 : 1]!;
}

function draw(scene: Scene, props: PixiBoardProps, centeredOnce: { current: boolean }) {
  const { view, teams, myTeamId, onMove, onHere, revealAll } = props;
  const { layer, app, world } = scene;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  const labs = layouts(view, props.labyrinthsShown);
  const byPos = new Map(view.rooms.map((r) => [`${r.labyrinth}:${r.x},${r.y}`, r]));
  const byId = new Map(view.rooms.map((r) => [r.id, r]));
  const moves = new Map(view.state.moves.map((m) => [m.to, m]));
  const cur = view.state.currentRoom;
  const edgeBetween = (a: string, b: string) => view.edges.find((e) => (e.from === a && e.to === b) || (e.from === b && e.to === a));
  const known = (r: RoomView | undefined) => !!r && (r.visited || !!revealAll);
  /** This team cleared the room: its task done (or passed with a Cloak), or a visited room without a task. */
  const cleared = (r: RoomView | undefined) => !!r && (r.id === cur ? view.state.currentRoomDone : !!r.completed || !!r.bypassed || (r.visited && !r.task));
  // ca-05 (owner): a corridor into a room with an open CA bonus shows the crossed swords on its barrier, no tag on the room;
  // not the bonus room you stand in, or its exits would read as bonuses in the rooms beyond
  const caBonusOpen = (r: RoomView | undefined) => !!r && r.id !== cur && r.caBonus?.state === 'open'; // a skipped room keeps it (owner 2026-10-16)
  /** multi-room-03: the triple knot marks the way into an uncleared multi-boss room (its task in view, like the CA swords). */
  const multiAhead = (r: RoomView | undefined) => !!r && r.id !== cur && !cleared(r) && isMultiBoss(r.task);
  const cellOrigin = (lab: LabLayout, x: number, y: number) => ({ x: lab.ox + x * PITCH, y: lab.oy + y * PITCH });

  const plates = new Container();
  const rooms = new Container();
  const contents = new Container();
  const leaving = new Container(); // rooms the mist is closing over (fading out under it)
  const veil = new Container(); // fog of war (art/FOG-OF-WAR.md): the adjacent-room veil and the mist are their own layers above rooms + contents, below the UI (frames, tokens, chrome)
  const fog = new Container();
  // barriers above the veil and mist: a barrier sits mid-corridor, so the veil over the near half of a corridor into an
  // unexplored room cut it in two (owner 2026-10-15: "clipping with the shadows"); an energy field lights itself
  const barriers = new Container();
  const frames = new Graphics();
  const targets = new Container(); // select-mode highlights (sys-12): over rooms and frames, under tokens
  const tokens = new Container();
  const chrome = new Container();
  layer.addChild(plates, rooms, contents, leaving, veil, fog, barriers, frames, targets, tokens, chrome);
  scene.targets = targets;
  scene.mirror.back = tokens.addChild(new Container()); // under every character: the floating mirror's far half
  // dev preview (portal-links-01): which portal pairs with which — a line in the pair's colour, a ring on both ends
  if (props.devLinks?.length) {
    const links = new Graphics();
    const PAIR_COLOURS = [0xff4fd8, 0x3fe0ff, 0xffd23f, 0x7dff5a, 0xff7a3f, 0xb48cff];
    const centre = (id: string) => {
      const r = byId.get(id);
      const lab = r && labs.find((l) => l.id === r.labyrinth);
      return r && lab ? { x: cellOrigin(lab, r.x, r.y).x + CELL / 2, y: cellOrigin(lab, r.x, r.y).y + CELL / 2 } : undefined;
    };
    props.devLinks.forEach(([a, b], i) => {
      const [p, q] = [centre(a), centre(b)];
      if (!p || !q) return;
      const color = PAIR_COLOURS[i % PAIR_COLOURS.length]!;
      links.moveTo(p.x, p.y).lineTo(q.x, q.y).stroke({ width: 6, color, alpha: 0.85 });
      for (const c of [p, q]) links.circle(c.x, c.y, CELL * 0.42).stroke({ width: 6, color, alpha: 0.95 });
    });
    chrome.addChild(links);
  }
  scene.cells = new Map();
  const now = performance.now();
  const fogPrev = scene.fog.labs;
  scene.fog.labs = new Map();
  scene.fog.fades = [];
  scene.fog.veilObjs = [];
  for (const d of scene.doorObjs) for (const m of d.motes) m.g.destroy();
  scene.doorObjs = [];
  scene.lightObjs = [];
  scene.trickleObjs = [];
  scene.scarabObjs = [];
  scene.turnObjs = [];
  scene.moteObjs = [];
  scene.sporeObjs = [];
  scene.hoverObjs = [];
  for (const l of fogPrev.values()) l.mist?.destroy();
  if (import.meta.env.DEV) (window as unknown as { __rc?: unknown }).__rc = { world, layer, app, fog: scene.fog, doors: scene.doors, scene }; // dev only: lets headless screenshots frame a region exactly
  const anchors = new Map<string, Rect>(); // room → world rect (for frames/tokens)
  scene.anchors = anchors;
  scene.chests = new Map();

  const makeInteractive = (c: Container, r: RoomView) => {
    const move = moves.get(r.id);
    const here = r.id === view.state.currentRoom && !!onHere; // hud-02: the own room is tappable when it has something to do
    c.eventMode = 'static';
    c.cursor = move ? (move.blocked ? 'not-allowed' : 'pointer') : here ? 'pointer' : 'default';
    scene.cells.set(r.id, { c, cursor: c.cursor });
    c.on('pointerover', () => scene.hover?.(r.id));
    c.on('pointerout', () => scene.hover?.(null));
    c.on('pointertap', () => {
      const t = scene.target;
      if (t.mode) { // select mode (sys-12): a valid room is the pick, anything else is ignored; nobody moves
        if (t.mode.valid.includes(r.id)) t.onTarget?.(r.id);
        return;
      }
      if (here) onHere!();
      else if (move && !move.blocked) onMove(r.id);
      else if (move?.blocked) props.onBlocked?.(r.id);
    });
  };

  labs.forEach((lab, li) => {
    const th = THEMES[lab.theme];
    const bossRoom_ = view.rooms.find((r) => r.labyrinth === lab.id && r.kind === 'boss');

    // --- plate: frame + title band (placeholder for the generated plate art)
    const p = lab.plate;
    const plate = new Graphics();
    plate.roundRect(p.x, p.y, p.w, p.h, 12).fill({ color: th.plate }).stroke({ width: 6, color: th.frame });
    plate.roundRect(p.x + 10, p.y + 10, p.w - 20, p.h - 20, 8).stroke({ width: 2, color: darken(th.frame, 0.6) });
    plates.addChild(plate);
    const title = text(lab.name.toUpperCase(), FONT.title, { size: FONT_SIZE * 2 });
    title.anchor.set(0.5, 0.5);
    title.position.set(p.x + p.w / 2, p.y + TITLE_H / 2 + PAD / 2);
    chrome.addChild(title); // plate title + counter are UI: above the fog, which may drift under the title band
    const sub = text(`${li + 1} / ${labs.length}`, FONT.dim);
    sub.anchor.set(1, 0.5);
    sub.position.set(p.x + p.w - PAD / 2, p.y + TITLE_H / 2 + PAD / 2);
    chrome.addChild(sub);

    // --- the maze: per-cell room data + corridors from the edges the client knows (mazeLayout, tested)
    const labRooms = view.rooms.filter((r) => r.labyrinth === lab.id && r.kind !== 'boss').map((r) => { const enemy = enemySpriteFor(r.task); return enemy ? { ...r, enemy } : r; });
    const maze = mazeLayout(lab.id, lab.cols, lab.rows, labRooms, view.edges, (id) => known(byId.get(id)), KIT_ART.filter((n) => hasArt(n)), lab.inShape);

    // --- fog of war (v2): visibility per cell relative to the current room; hidden cells are not drawn at all and get
    // the mist, adjacent cells are drawn under the veil, revealed cells under the darker veil, visible / discovered plain
    const visibility = fogCells(maze, cur);
    const visibilityAt = new Map(visibility.map((c) => [`${c.x},${c.y}`, c.visibility]));

    // the mist: one field for the whole labyrinth; when it changed, morph out of whatever is on screen right now
    const field = fogField(visibility, lab.cols, lab.rows);
    const was = fogPrev.get(lab.id);
    let from = field, start = -Infinity;
    if (was && sameField(was.field, field)) ({ from, start } = was);
    else if (was) { from = blendFogField(was.from, was.field, ease((now - was.start) / FOG.hiddenToAdjacentMs)); start = now; }
    let prevVis = new Map<string, Visibility>(), visAt = -Infinity;
    if (was && sameVis(was.vis, visibilityAt)) ({ prevVis, visAt } = was);
    else if (was) { prevVis = was.vis; visAt = now; }
    // sys-15b: the reveal plays on every room an item just told the team about (never on a first draw; not with reduced motion)
    // …and only when the team stayed put: rooms that appear because it moved (Tomb-Seer's Eye, portal glimpse) just show
    if (was && visAt === now && was.room === cur && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      for (const [at, vis] of visibilityAt) {
        if (!revealedNow(prevVis.get(at) ?? 'hidden', vis)) continue;
        const [x, y] = at.split(',').map(Number) as [number, number], o = cellOrigin(lab, x, y);
        // the room as it looks lit (no veil), shown inside the spreading ring — its real colours, not a tint
        const mc = maze.cells.find((c) => c.x === x && c.y === y), lit = new Container();
        if (mc) {
          lit.addChild(roomCell(o, th, 1, mc, KIT_TINT[lab.theme], lab.theme));
          if (vis === 'scouted' && byPos.get(`${lab.id}:${x},${y}`)) lit.addChild(roomContent(o, 1, mc, undefined, undefined, undefined, undefined, undefined, lab.theme));
        }
        lit.visible = false; // until the ring starts
        scene.fx.addChild(lit);
        scene.pulses.push({ x: o.x + CW / 2, y: o.y + CH / 2, start: now, seed: x * 131 + y * 17 + 1, lit });
      }
    }
    const mist = createMist(field, from, { x: lab.ox, y: lab.oy });
    mist.view.position.set(lab.ox + field.x0, lab.oy + field.y0);
    fog.addChild(mist.view);
    scene.fog.labs.set(lab.id, { field, from, start, vis: visibilityAt, prevVis, visAt, room: cur, mist });
    scene.fog.sinceRender = Infinity; // render the new mist on the next tick
    // the veil: one piece per veiled room (+ the near halves of its corridors). Each room tweens its own darkness toward
    // its state's target — lifting off the room entered (FOG.adjacentToVisibleMs), darkening / lightening as it leaves / joins
    // the rooms next to you (FOG.veilChangeMs) — starting from the value on screen; a room coming out of the mist gets its
    // veil at once (the mist retreating over it is the transition)
    for (const c of visibility) {
      const key = `${lab.id}:${c.x},${c.y}`;
      const target = veilAlpha(c.visibility), was = scene.fog.veils.get(key);
      if (c.visibility === 'hidden') scene.fog.veils.delete(key);
      else if (!was) scene.fog.veils.set(key, { from: target, to: target, start: now, ms: 1 });
      else if (was.to !== target) scene.fog.veils.set(key, { from: veilNow(was, now), to: target, start: now, ms: target === 0 ? FOG.adjacentToVisibleMs : FOG.veilChangeMs });
    }
    const shown = (c: FogCell) => { const v = scene.fog.veils.get(`${lab.id}:${c.x},${c.y}`); return !!v && (v.to > 0 || veilNow(v, now) > 0); };
    const perCell = new Map<string, Graphics>();
    for (const piece of veilPieces(visibility, maze.corridors, shown)) {
      const key = `${lab.id}:${piece.x},${piece.y}`;
      let g = perCell.get(key);
      if (!g) {
        g = new Graphics();
        g.alpha = veilNow(scene.fog.veils.get(key)!, now);
        perCell.set(key, g);
        veil.addChild(g);
        scene.fog.veilObjs.push({ g, key, tweens: scene.fog.veils });
      }
      g.rect(lab.ox + piece.rect.x, lab.oy + piece.rect.y, piece.rect.w, piece.rect.h).fill({ color: FOG.veilTint });
    }
    /** a room that just became hidden stays drawn (fading) while the mist closes over it */
    const closing = (x: number, y: number) => now - visAt < FOG.hiddenToAdjacentMs && (prevVis.get(`${x},${y}`) ?? 'hidden') !== 'hidden';

    // --- corridors in the gaps: one per connected pair with a known end (corridor-kit) + its wear; empty gap otherwise.
    // Drawn BEFORE the cells, so anything a cell hangs into a passage mouth later covers the corridor there.
    for (const c of maze.corridors) {
      const o = cellOrigin(lab, c.x, c.y);
      for (const part of c.parts) {
        if (!hasArt(part.name)) continue;
        const p = sprite(part.name);
        p.position.set(o.x + part.x, o.y + part.y);
        p.tint = KIT_TINT[lab.theme]; // brightness comes from the veil / cloud layers above, not from the corridor
        rooms.addChild(p);
      }
      if (c.trickles.length) addTrickle(scene, rooms, `${lab.id}:${c.from}:${c.dir}`, c.trickles, o, TRICKLE_TINT[lab.theme], 1, TRICKLE_LOOK[lab.theme]); // one stream: a corridor is narrow
    }

    // --- cells: floor + wall bands each
    for (const mc of maze.cells) {
      {
        const { x, y } = mc;
        const r = byPos.get(`${lab.id}:${x},${y}`);
        const o = cellOrigin(lab, x, y);
        const dim = 1; // the veil / mist do the darkening now
        if (visibilityAt.get(`${x},${y}`) === 'hidden') { // under the mist: no silhouette, no sprites…
          scene.fog.shows.delete(`${lab.id}:${x},${y}`);
          // …but a cell to aim at: Clairvoyance / Ink reach into the mist (sys-12, owner 2026-10-02) — an invisible hit box, tapped only in select mode
          const pk = posKey(lab.id, x, y);
          scene.anchors.set(pk, { x: o.x, y: o.y, w: CW, h: CH });
          const hit = new Container();
          hit.position.set(o.x, o.y);
          hit.hitArea = { contains: (px, py) => px >= 0 && py >= 0 && px <= CW && py <= CH };
          hit.eventMode = 'static';
          hit.on('pointertap', () => { const t = scene.target; if (t.mode?.valid.includes(pk)) t.onTarget?.(pk); });
          chrome.addChild(hit);
          scene.cells.set(pk, { c: hit, cursor: 'default' });
          if (!closing(x, y)) continue;
          const c = new Container(); // …except while the mist is still closing over it
          c.addChild(roomCell(o, th, dim, mc, KIT_TINT[lab.theme], lab.theme));
          if (r) c.addChild(roomContent(o, dim, mc, undefined, undefined, undefined, undefined, undefined, lab.theme));
          const was = veilAlpha(prevVis.get(`${x},${y}`) ?? 'hidden');
          if (was > 0) c.addChild(new Graphics().rect(o.x, o.y, CW, CH).fill({ color: FOG.veilTint, alpha: was }));
          leaving.addChild(c);
          scene.fog.fades.push({ obj: c, start: visAt, ms: FOG.hiddenToAdjacentMs, from: 1, to: 0 });
          continue;
        }
        rooms.addChild(roomCell(o, th, dim, mc, KIT_TINT[lab.theme], lab.theme));
        if (mc.trickles.length) addTrickle(scene, rooms, `${lab.id}:${x},${y}`, mc.trickles, o, darken(TRICKLE_TINT[lab.theme], dim), trickleStreams(`${lab.id}:${x},${y}`), TRICKLE_LOOK[lab.theme]);
        if (!r) continue;
        if (lab.theme === 'cox' && hasSpores(`${lab.id}:${x},${y}`)) { const g = new Graphics(); g.position.set(o.x, o.y); rooms.addChild(g); scene.sporeObjs.push({ g, key: `${lab.id}:${x},${y}`, tint: darken(0xffffff, dim) }); } // glowing spores, over the floor
        if (cleared(r)) addScarab(scene, rooms, `${lab.id}:${x},${y}`, o, darken(TRICKLE_TINT[lab.theme], dim), CRITTER_FRAMES[lab.theme]); // only rooms this team cleared
        anchors.set(r.id, { x: o.x, y: o.y, w: CW, h: CH });
        // content sprites + label fade out when the room leaves view (REVEALED) and back in when it comes into view again
        const key = `${lab.id}:${x},${y}`, target = contentAlpha(visibilityAt.get(`${x},${y}`)!), was = scene.fog.shows.get(key);
        if (!was) scene.fog.shows.set(key, { from: target, to: target, start: now, ms: 1 });
        else if (was.to !== target) scene.fog.shows.set(key, { from: veilNow(was, now), to: target, start: now, ms: FOG.veilChangeMs });
        const sprites = new Container();
        sprites.alpha = veilNow(scene.fog.shows.get(key)!, now);
        scene.fog.veilObjs.push({ g: sprites, key, tweens: scene.fog.shows });
        const onChest = (part: Part, sp: Sprite) => {
          if (part.name.startsWith('content_chest')) scene.chests.set(r.id, { x: o.x + part.x, y: o.y + part.y, w: part.w, h: part.h, sprite: sp, name: part.name }); // anim-01-chest-open
          if (part.shaft) { const g = new Graphics(); sp.parent?.addChild(g); scene.moteObjs.push({ g, tint: darken(0xffffff, dim), color: MOTE_COLOR[lab.theme] }); } // board-hd-06: dust over the rope
        };
        const cell = roomContent(o, dim, mc, sprites, r.portal ? BOSS_PORTAL.ring : r.kind === 'ancient-portal' ? ancientPortalFrames(lab.theme, r.portalPair) : null, scene.lightObjs, onChest, scene.turnObjs, lab.theme); // a room passed with a Cloak draws like any visited room (owner, 2026-10-02: no fade)
        makeInteractive(cell, r);
        contents.addChild(cell);
      }
    }

    // --- edge markers: one-way arrows on known cells; barriers on locked corridors next to a known cell (barrier-04)
    for (let y = 0; y < lab.rows; y++) {
      for (let x = 0; x < lab.cols; x++) {
        const r = byPos.get(`${lab.id}:${x},${y}`);
        if (!r) continue;
        const o = cellOrigin(lab, x, y);
        const sides: [dx: number, dy: number, mx: number, my: number][] = [
          [1, 0, o.x + CW + GAP / 2, o.y + CH / 2],
          [0, 1, o.x + CW / 2, o.y + CH + GAP / 2],
        ];
        for (const [dx, dy, mx, my] of sides) {
          const neighbour = byPos.get(`${lab.id}:${x + dx},${y + dy}`);
          const edge = neighbour ? edgeBetween(r.id, neighbour.id) : undefined;
          if (!edge) continue;
          // a door carries no label or key sprite (owner 2026-10-11: "remove the bronze key as well, it's just in the way");
          // which rune a barrier takes is told when the team tries to pass
          const dir = dx ? 'h' : 'v', seen = known(r) || known(neighbour);
          // the side sheet leans into the room it guards: the door edge points into the room behind the door
          if (edge.door && seen) drawBarrier(scene, barriers, `${edge.from}|${edge.to}`, doorKind(lab, edge.door, x, y, dir), edge.door.open, dir, o, dir === 'h' && edge.to === r.id, BARRIER_PREVIEW.on, BARRIER_PREVIEW.mark);
          // uncleared barriers: a plain corridor stays sealed in purple until both its rooms are cleared; it leans into the uncleared one
          // only beside rooms the team walked (not the admin reveal): ~150 animated barriers over a revealed board stalled the page
          else if (props.clearBarriers && (r.visited || !!neighbour?.visited) && !edge.teleport) drawBarrier(scene, barriers, `${edge.from}|${edge.to}`, 'shortcut', cleared(r) && cleared(neighbour), dir, o, dir === 'h' && !cleared(r), false, caBonusOpen(r) || caBonusOpen(neighbour) ? 'challenge' : multiAhead(r) || multiAhead(neighbour) ? 'multi' : undefined);
          if (!known(r)) continue;
          if (edge.oneWay) { // one-way passage: the kit marker (marker-kit 1), pointing along the allowed direction
            const ar = sprite('ui_marker_oneway_01');
            ar.anchor.set(0.5, 0.5);
            ar.position.set(mx, my);
            ar.rotation = Math.atan2(dy, dx) + (edge.from === r.id ? 0 : Math.PI);
            contents.addChild(ar);
          }
        }
      }
    }

    // --- the boss room: standalone, 2 × 2 cells of kit parts, not joined to the grid (boss-teleport 3); the boss sprite
    // comes with boss-teleport 5
    const a = lab.alcove;
    // the exit door (boss-exit-door): the death + reveal plays once per browser — live when the kill lands while we
    // watch, otherwise the first time this browser sees the room open (a Dink kill); while the tab is hidden the room
    // stays sealed with the boss standing and the sequence starts when the tab comes back (bossReplay.ts)
    const doorKey = bossRoom_?.id ?? `${lab.id}:boss`;
    const dieLead = BOSS_HD[lab.theme]?.dies?.frames.every((n) => hasArt(n)) ? diesLead(BOSS_HD[lab.theme]!.dies) : 0; // a long defeat (Verzik's bat) holds the door back
    const doorWas = scene.doors.get(doorKey);
    const seenKey = bossRoom_ ? replayKey(view.board.id, myTeamId, bossRoom_.id) : '';
    let doorNow = bossRoom_?.exitDoor ?? 'sealed';
    let doorStart = doorWas?.start;
    if (doorNow === 'open' && doorWas?.state !== 'open' && (doorWas?.state === 'sealed' || !bossSeen(seenKey))) {
      if (document.hidden) doorNow = 'sealed'; // waits for visibilitychange
      else {
        doorStart = now;
        markBossSeen(seenKey);
        setReplayEnd(doorKey, now + EXIT_DOOR_MS + dieLead);
      }
    }
    scene.doors.set(doorKey, { state: doorNow, ...(doorStart !== undefined ? { start: doorStart } : {}) });
    const doorFrozen = import.meta.env.DEV && (window as unknown as { __doorFreeze?: number }).__doorFreeze !== undefined; // dev captures
    const opening = doorNow === 'open' && doorStart !== undefined && (doorFrozen || now - doorStart < EXIT_DOOR_MS + dieLead + DUST_LIFE);
const style = hasArt(bossRoomStyle(lab.theme).interior ?? 'boss_wall_top_03') ? bossRoomStyle(lab.theme) : BOSS_ROOM_DEFAULT; // the theme's own boss room (Olm's crystals), once its art is there
        const bossC = bossRoom(a, floorVariantFor(`${lab.id}:boss`, FLOORS.filter((n) => hasArt(n))) ?? 'floor_base_01', `${lab.id}:boss`, KIT_TINT[lab.theme], opening ? 'opening' : doorNow, style);
    rooms.addChild(bossC);
    // the boss on the dais (boss-teleport 5): a dark silhouette under the veil until the team arrives (owner, option B —
    // something big waits there, no details), hovering and breathing while it is fought; beaten, its core overloads and
    // the remains stay on the dais (board-hd-08)
    let defeat: DoorObj['defeat'] = null;
    const noBoss = import.meta.env.DEV && new URLSearchParams(window.location.search).has('noboss'); // dev: the room without the boss (owner reviews)
    // board-hd-08: a boss with HD art hovers over the dais, breathing (BOSS_HD); themes without art show an empty dais
    const hd = BOSS_HD[lab.theme];
    const useHd = !!hd && hasArt(hd.still);
    if (useHd && !noBoss && doorNow === 'sealed') {
      const shadow = new Graphics(); // on the dais under it, drawn by hoverTicker
      bossC.addChild(shadow);
      const idle = hd.idle.frames.every((n) => hasArt(n));
      const b = idle ? new AnimatedSprite(hd.idle.frames.map((n) => tex(n))) : new Sprite(tex(hd.still));
      if (b instanceof AnimatedSprite) {
        b.anchor.set(hd.idle.axis / hd.idle.w, hd.idle.bottom / hd.idle.h); // the breathing loop, same spot as the still
        b.animationSpeed = hd.idle.fps / 60;
        b.gotoAndPlay(Math.floor((now / 1000) * hd.idle.fps) % hd.idle.frames.length); // on the clock: redraws never restart it
      } else b.anchor.set(lab.theme === 'toa' ? 42 / 88 : 0.5, 1); // the Warden's symmetry axis (x ≈ 42.4) on the room's centre, whole pixels
      if (!bossRoom_) { b.tint = 0x404040; shadow.alpha = 0.6; } // the silhouette before the team arrives (owner, 2026-09-30)
      if (hd.stands) { // stands on the dais on its own legs (Verzik): one soft oval under the whole sprite, no hover
        b.position.set(BOSS_CONTACT.x, BOSS_CONTACT.y);
        drawHoverShadow(shadow, BOSS_CONTACT.x, BOSS_CONTACT.y + hd.stands.dy, 0, hd.stands);
        bossC.addChild(b);
      } else {
        const restY = BOSS_CONTACT.y - WARDEN_HOVER.rest; // levitating: 10 px over the dais at its lowest
        b.position.set(BOSS_CONTACT.x, restY - hoverLift(now));
        bossC.addChild(b);
        scene.hoverObjs.push({ sprite: b, restY, shadow, cx: BOSS_CONTACT.x, cy: BOSS_CONTACT.y + WARDEN_HOVER.shadow.dy });
      }
    } else if (useHd && hd.defeat && !noBoss && WARDEN_DEFEAT.frames.every((n) => hasArt(n))) {
      // beaten: its core overloads and it bursts apart (board-hd-08, owner's pick); the remains stay on the dais
      const o = makeDefeat(bossC, doorStart !== undefined ? hoverLift(doorStart) : 0);
      drawDefeat(o, opening ? (doorFrozen ? (window as unknown as { __doorFreeze: number }).__doorFreeze : now - doorStart!) : Infinity);
      if (opening) defeat = o;
    } else if (useHd && hd.dies && hd.stands && !noBoss && (opening || hd.dies.rests) && hd.dies.frames.every((n) => hasArt(n))) {
      // beaten: its own defeat take plays once while the door sequence runs (Verzik flees as a bat, Olm collapses);
      // afterwards the dais is bare, or its remains stay (`rests`: Olm's body)
      const o = makeDies(bossC, hd.dies, hd.stands);
      drawDies(o, opening ? (doorFrozen ? (window as unknown as { __doorFreeze: number }).__doorFreeze : now - doorStart!) : Infinity);
      if (opening) defeat = o;
    }
    // until the team has teleported in, the boss room is blacked out like an unvisited room out of view — its shape
    // under the darker veil, no mist, nothing inside shown (owner, 2026-09-30; the server does not send it before then);
    // the veil lifts when the team arrives
    {
      const key = `${lab.id}:boss`;
      const target = bossRoom_ ? 0 : FOG.revealedOpacity, was = scene.fog.veils.get(key);
      if (!was) scene.fog.veils.set(key, { from: target, to: target, start: now, ms: 1 });
      else if (was.to !== target) scene.fog.veils.set(key, { from: veilNow(was, now), to: target, start: now, ms: target === 0 ? FOG.adjacentToVisibleMs : FOG.veilChangeMs });
      const g = new Graphics().rect(a.x, a.y, a.w, a.h).fill({ color: FOG.veilTint });
      g.alpha = veilNow(scene.fog.veils.get(key)!, now);
      veil.addChild(g);
      scene.fog.veilObjs.push({ g, key, tweens: scene.fog.veils });
    }
    if (opening && style.door.frames.every((n) => hasArt(n))) {
      const ownTint = style.interior ? 0xffffff : KIT_TINT[lab.theme];
      const slab = sprite(style.door.frames[0]!);
      slab.position.set(style.door.rect.x, style.door.rect.y);
      slab.tint = ownTint;
      const wallTop = bossC.getChildByLabel(style.interior ?? 'boss_wall_top_03');
      bossC.addChildAt(slab, wallTop ? bossC.getChildIndex(wallTop) + 1 : bossC.children.length); // on the wall, under the sides and the boss
      // the emblems wake in a cascade toward the gate: each sputters on, then a second layer at the peaks (board-hd-08)
      const glows = style.glows.filter((g) => hasArt(g.name)).map((g) => {
        const [flare, flash] = [sprite(g.name), sprite(g.name)];
        for (const s of [flare, flash]) {
          s.position.set(g.rect.x, g.rect.y);
          s.alpha = 0;
          s.tint = ownTint;
          bossC.addChildAt(s, bossC.getChildIndex(slab) + 1);
        }
        return { flare, flash, lead: g.lead };
      });
      const dust = new Container();
      bossC.addChild(dust);
      scene.doorObjs.push({ start: doorStart!, lead: dieLead, room: bossC, home: { x: a.x, y: a.y }, slab, frames: style.door.frames, glows, burst: false, puff: false, defeat, dust, motes: [], lastSpawn: 0 });
    }
    const alc = new Container();
    alc.position.set(a.x, a.y);
    if (bossRoom_) {
      anchors.set(bossRoom_.id, a); // no name label: the boss sprite speaks for itself (owner, 2026-09-30)
      alc.hitArea = { contains: (px, py) => px >= WALL && py >= BOSS_WALL_TOP && px <= a.w - WALL && py <= a.h - WALL };
      makeInteractive(alc, bossRoom_);
      const onward = bossRoom_.id === cur && doorNow === 'open' ? view.state.moves.find((m) => !m.blocked) : undefined;
      if (onward) { // the open gate is the way through (the app asks "continue?" first)
        const gate = new Container();
        gate.position.set(a.x + BOSS_DOOR.x, a.y + BOSS_DOOR.y);
        gate.hitArea = { contains: (px, py) => px >= 0 && py >= 0 && px <= BOSS_DOOR.w && py <= BOSS_DOOR.h };
        gate.eventMode = 'static';
        gate.cursor = 'pointer';
        gate.on('pointertap', () => { if (!scene.target.mode) onMove(onward.to); });
        contents.addChild(gate);
      }
    }
    contents.addChild(alc);

    // --- chrome: start marker on the first labyrinth, prize after the last
    if (li === 0) {
      const start = text('START HERE >', FONT.title, { size: FONT_SIZE * 2 });
      start.anchor.set(0, 0.5);
      start.position.set(p.x + PAD / 2, p.y + TITLE_H / 2 + PAD / 2);
      chrome.addChild(start);
    }
    if (li === labs.length - 1) {
      const wx = p.x + p.w + PLATE_GAP;
      const wy = lab.oy + (lab.rows * PITCH - GAP) / 2;
      const chest = sprite(view.state.finished ? 'win_chest_open' : 'win_chest_closed');
      chest.anchor.set(0.5, 1);
      chest.position.set(wx + WIN_W / 2, wy);
      chrome.addChild(chest);
      const gz = text('GZ YOU WIN!', FONT.title, { size: FONT_SIZE * 2 });
      gz.anchor.set(0.5, 0);
      gz.position.set(wx + WIN_W / 2, wy + 8);
      chrome.addChild(gz);
    }
  });


  // --- frames for blocked moves (around the floor of the room); none around the current room (owner, 2026-09-30: the
  // square read as an overlay — the token's ring marks it) nor around reachable ones (owner, 2026-09-29: noise)
  for (const r of view.rooms) {
    const a = anchors.get(r.id);
    const move = moves.get(r.id);
    if (!a || !move?.blocked) continue;
    const color = move.blocked === 'locked' ? 0xc0392b : 0x5a4632;
    // around the floor of the room (every room is a kit room now: cells and the boss room)
    const fx = a.x + WALL + 2;
    const top = r.kind === 'boss' ? BOSS_WALL_TOP : WALL_TOP; // the boss room's back wall is twice as tall
    const fy = a.y + top + 2;
    const fw = a.w - 2 * WALL - 4;
    const fh = a.h - top - WALL - 4;
    frames.roundRect(fx, fy, fw, fh, 4).stroke({ width: 3, color });
  }

  // --- tokens (only in rooms we know)
  scene.aura.teamId = shieldUp(props.view) ? props.myTeamId ?? null : null;
  scene.mirror.teamId = mirrorUp(props.view) ? props.myTeamId ?? null : null;
  scene.speech.heroTop = null;
  scene.spots = [];
  scene.ghostLabels = [];
  const reduceMotion = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const drawn = new Set<string>();
  const heroes = assignHeroes(teams.map((t) => t.teamId)); // every team in the event, so characters stay distinct
  const perRoom = new Map<string, TeamToken[]>();
  for (const t of teams) if (anchors.has(t.room)) perRoom.set(t.room, [...(perRoom.get(t.room) ?? []), t]);
  for (const [roomId, list] of perRoom) {
    const a = anchors.get(roomId)!;
    const feet = a.h - WALL - 2 * FONT_SIZE - 8 + 6 + HERO_DROP; // in the bottom strip, under the room content, in a cell and in the boss room alike
    list.forEach((t, i) => {
      const token = new Container();
      const off = (i - (list.length - 1) / 2) * 44;
      const spot = { x: a.x + a.w / 2 + off, y: a.y + feet };
      token.position.set(spot.x, spot.y);
      // anim-03-hero-run: a room change to a corridor neighbour runs there from the last spot (never a sighting, a
      // teleport or with reduced motion); a run under way carries on in the new token, a newer move starts from its end
      let run = scene.runs.get(t.teamId);
      if (run && run.to !== roomId) { scene.runs.delete(t.teamId); run = undefined; }
      const prev = scene.lastSpot.get(t.teamId), from = prev && anchors.get(prev.room);
      const dir = !run && prev && from && prev.room !== roomId && !t.ghost && !reduceMotion && corridorBetween(view, prev.room, roomId) ? runDir(from, a) : null;
      if (dir && prev && from) {
        const path = runPath(from, prev, a, spot, dir);
        run = { to: roomId, path, start: now, ms: runMs(path), dir, mine: t.teamId === myTeamId, headTop: 0 };
        scene.runs.set(t.teamId, run);
      }
      // sys-15b: a room change with no corridor is a teleport — a flash where it left, then where it arrives (only once the
      // flash's art has loaded; never a sighting, a first sighting, or with reduced motion)
      if (!run && prev && !t.ghost && !reduceMotion && teleported(prev.room, roomId, corridorBetween(view, prev.room, roomId)) && portTextures()) scene.ports.set(t.teamId, { from: { x: prev.x, y: prev.y }, start: now });
      if (run) run.path[run.path.length - 1] = spot; // another team arrived meanwhile: run to the spot it leaves us
      scene.lastSpot.set(t.teamId, { room: roomId, ...spot });
      drawn.add(t.teamId);
      const color = parseInt(t.color.replace('#', ''), 16) || 0x888888;
      const shadow = new Graphics();
      // team-legend (owner 2026-10-20): every character stands on a ring in its team's colour — the legend beside the board names it
      shadow.ellipse(0, 0, 16, 6).fill({ color: 0x000000, alpha: t.ghost ? 0.2 : 0.45 });
      shadow.ellipse(0, 0, 18, 8).stroke({ width: 2, color, alpha: t.ghost ? 0.5 : 1 });
      token.addChild(shadow);
      // the team's character (team-characters-roster): its idle loop, feet on the token's floor spot, at its own speed and on
      // the clock (so a redraw never restarts it; teams start apart); the stand-in hero only when the hero atlas is missing
      const who = heroes.get(t.teamId);
      const idle = who ? heroFrames(who.id, 'idle') : null;
      let hero: Sprite;
      let headTop: number; // the head's top, in token coordinates (the name plate sits over it)
      const walk = who && run ? heroFrames(who.id, 'walk') : null;
      if (who && idle) {
        const anim = new AnimatedSprite(walk ?? idle);
        anim.anchor.set(who.cx / HERO_FRAME, (who.feet + 1) / HERO_FRAME); // the feet's centre over the shadow
        if (run && walk) {
          const facing = runFacing(run.dir, scene.facing.get(t.teamId) ?? who.faces);
          scene.facing.set(t.teamId, facing);
          anim.animationSpeed = RUN.fps / 60;
          anim.gotoAndPlay(Math.floor(((now - run.start) / 1000) * RUN.fps) % walk.length);
          run.idle = { frames: idle, fps: who.idleFps };
        } else {
          anim.animationSpeed = who.idleFps / 60;
          anim.gotoAndPlay((Math.floor((now / 1000) * who.idleFps) + (who.id.length + i) * 3) % idle.length);
        }
        anim.scale.x = (scene.facing.get(t.teamId) ?? who.faces) === who.faces ? 1 : -1; // since its last run it faces the way it ran
        hero = anim;
        headTop = 2 - (who.feet + 1 - who.head);
      } else {
        hero = sprite(heroFor(t.teamId));
        hero.anchor.set(0.5, 1);
        headTop = 2 - hero.height + 14; // the stand-in heroes start 14–18 px below their box top
      }
      hero.position.set(0, 2);
      if (t.ghost) hero.alpha = GHOST_ALPHA; // a Tracking Rune sighting, not a live rival (sys-07)
      token.addChild(hero);
      if (t.ghost) {
        // owner 2026-10-21: how old the sighting is, small, just over the ghost's head (not in the legend's hover card). A canvas
        // Text in Jersey 10 with a black outline: a BitmapText here froze the headless browser's software WebGL (2026-10-21)
        const label = new Text({ text: seenLabel(t.ghost.at), style: { fontFamily: SEEN_FONT, fontSize: SEEN_SIZE, fill: 0xe8d9b0, stroke: { color: 0x000000, width: 2 } } });
        label.scale.set(1 / scene.world.scale.x);
        label.anchor.set(0.5, 1);
        label.position.set(0, Math.round(headTop - 2));
        token.addChild(label);
        scene.ghostLabels.push({ label, at: t.ghost.at });
      }
      tokens.addChild(token);
      // no name plate over the room content (owner 2026-10-20): the legend beside the board names the team; the bubble stands over the head
      const at = run ? runPoint(run, now) : spot;
      token.position.set(at.x, at.y);
      const where = { teamId: t.teamId, x: at.x, y: at.y, ...(t.ghost ? { ghost: true } : { token }) };
      if (!t.ghost && scene.ports.has(t.teamId)) placePorted(token, scene.ports.get(t.teamId)!.from, at, portStep(portClock(scene.ports.get(t.teamId)!.start, now))); // still leaving: drawn at the old spot, in its bubble
      scene.spots.push(where);
      if (t.teamId === myTeamId) scene.speech.heroTop = { x: at.x, y: at.y + headTop - 2 };
      if (run) Object.assign(run, { token, hero, where, headTop });
    });
  }
  // a team no longer drawn (out of sight, or gone) forgets its spot and run: when it shows again it appears, it does not run
  for (const id of [...scene.lastSpot.keys()]) if (!drawn.has(id)) { scene.lastSpot.delete(id); scene.runs.delete(id); }

  drawTargets(scene); // select mode survives a redraw (a WS refresh recomputes the valid rooms upstream)
  drawSpeech(scene, props); // follows the hero; a move silences it (stamp)

  // --- initial camera
  if (!centeredOnce.current && revealAll) {
    let maxX = 0;
    let maxY = 0;
    for (const lab of labs) {
      maxX = Math.max(maxX, lab.plate.x + lab.plate.w + PLATE_GAP + WIN_W);
      maxY = Math.max(maxY, lab.plate.y + lab.plate.h);
    }
    const s = Math.min(app.screen.width / (maxX + PAD), app.screen.height / (maxY + PAD), 2.5);
    world.scale.set(s);
    world.position.set(Math.round((app.screen.width - maxX * s) / 2), Math.round((app.screen.height - maxY * s) / 2));
    centeredOnce.current = true;
  } else if (!centeredOnce.current) {
    const a = anchors.get(cur);
    if (a) {
      const s = props.startZoom ?? 1;
      world.scale.set(s);
      // whole pixels: on a half-pixel world origin `roundPixels` rounds neighbouring kit sprites different ways (a wall strip
      // one way, the floor beside it the other), leaving 1-px slivers and seams along the walls (seen at 1920 × 950, doorway-west-01)
      world.position.set(Math.round(app.screen.width / 2 - (a.x + a.w / 2) * s), Math.round(app.screen.height / 2 - (a.y + a.h / 2) * s));
      centeredOnce.current = true;
    }
  }
}

/** The hero's speech bubble (owner, 2026-10-01): parchment with a joint-brown outline, chamfered corners and a stepped
 * tail down to the name plate; text in the kit ink, answers in a deep kit red, one per line, tappable. Drawn in screen
 * space at the kit's 2× pixels (`P`) so zoom never shrinks it; the face is Jersey 10 (art.ts SPEECH_FONT); `speechTicker` keeps
 * it over the hero while the board pans and zooms. A plain remark fades after `holdMs`; a question stays until answered. */
export const SPEECH = { wrap: 220, pad: 8, gap: 4, holdMs: 3500, fadeMs: 400, fill: 0xe8d9b0, line: 0x2c1f10 } as const;
const P = 2; // one bubble pixel on screen (the kit's ×2)

const TARGET = { outline: 0xffb000, width: 4, dim: 0x000000, dimAlpha: 0.45, pulseMs: 900 };

/**
 * Select mode (sys-12): valid rooms get a pulsing gold outline, every other known room a dark wash; cursors follow.
 * Nothing when no mode is active (the wash is for picking only — visited rooms stay fully lit otherwise, owner rule).
 */
/** Select mode starts with every pickable room on screen (room-types-16: an awake portal far away): when one is off
 * screen the camera zooms out (never in) just enough to show them and the hero, centred; otherwise it stays put. */
function frameTargets(scene: Scene, ids: readonly string[]) {
  const rects = ids.map((id) => scene.anchors.get(id)).filter((a): a is NonNullable<typeof a> => !!a);
  if (rects.length < 2) return;
  const x0 = Math.min(...rects.map((a) => a.x)), y0 = Math.min(...rects.map((a) => a.y));
  const x1 = Math.max(...rects.map((a) => a.x + a.w)), y1 = Math.max(...rects.map((a) => a.y + a.h));
  const { world, app } = scene;
  const s0 = world.scale.x, W = app.screen.width, H = app.screen.height, M = 80;
  const onScreen = world.position.x + x0 * s0 >= M && world.position.y + y0 * s0 >= M && world.position.x + x1 * s0 <= W - M && world.position.y + y1 * s0 <= H - M;
  if (onScreen) return;
  const s = Math.min(s0, (W - 2 * M) / (x1 - x0), (H - 2 * M) / (y1 - y0));
  world.scale.set(s);
  world.position.set(Math.round(W / 2 - ((x0 + x1) / 2) * s), Math.round(H / 2 - ((y0 + y1) / 2) * s));
}

function drawTargets(scene: Scene) {
  const layer = scene.targets;
  if (!layer) return;
  layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  scene.targetObjs = [];
  const mode = scene.target.mode;
  for (const [id, cell] of scene.cells) cell.c.cursor = mode ? (mode.valid.includes(id) ? 'pointer' : 'not-allowed') : cell.cursor;
  if (!mode) return;
  for (const [id, a] of scene.anchors) {
    if (id.startsWith('pos:') && !mode.valid.includes(id)) continue; // the mist is dark enough: no wash on cells under it
    if (mode.valid.includes(id)) {
      const g = new Graphics();
      g.roundRect(a.x + 2, a.y + 2, a.w - 4, a.h - 4, 4).stroke({ width: TARGET.width, color: TARGET.outline });
      layer.addChild(g);
      scene.targetObjs.push(g);
    } else {
      layer.addChild(new Graphics().rect(a.x, a.y, a.w, a.h).fill({ color: TARGET.dim, alpha: TARGET.dimAlpha }));
    }
  }
}

function targetTicker(scene: Scene) {
  return () => {
    if (!scene.targetObjs.length) return;
    const a = 0.6 + 0.4 * Math.sin((performance.now() / TARGET.pulseMs) * Math.PI * 2);
    for (const g of scene.targetObjs) g.alpha = a;
  };
}

function drawSpeech(scene: Scene, props: PixiBoardProps) {
  const st = scene.speech;
  const sp = props.speech;
  // a move (or a changed bag) silences a remark for good: walking back must not bring an old line back (ca-07)
  if (sp && sp.stamp !== speechStamp(props.view)) st.faded = sp.id;
  const live = !!sp && !!st.heroTop && sp.stamp === speechStamp(props.view) && sp.id !== st.faded;
  if (live && st.id === sp.id && st.layer.children.length) return; // the same remark on a redraw: speechTicker follows the hero
  if (st.hide) clearTimeout(st.hide);
  st.hide = null;
  st.layer.removeChildren().forEach((c) => c.destroy({ children: true }));
  st.id = null;
  if (!live) return;
  st.id = sp.id;
  const { pad } = SPEECH;
  const lines: BitmapText[] = [text(sp.text, FONT.speech, { size: SPEECH_FONT_SIZE, wrap: SPEECH.wrap })];
  for (const o of sp.options ?? []) {
    const a = text(`> ${o.label}`, FONT.answer, { size: SPEECH_FONT_SIZE });
    a.eventMode = 'static';
    a.cursor = 'pointer';
    // an explicit hit area: Pixi only hit-tests a text through one, and a finger needs more than the glyphs (anchor 0.5, 0 → origin top centre)
    a.hitArea = new Rectangle(-a.width / 2 - pad, -P, a.width + 2 * pad, a.height + 2 * P);
    a.on('pointertap', (e) => { e.stopPropagation(); o.pick(); });
    lines.push(a);
  }
  const snap = (v: number) => Math.ceil(v / P) * P;
  const w = snap(Math.max(...lines.map((l) => l.width)) + 2 * pad);
  let y = pad;
  for (const [i, l] of lines.entries()) {
    if (i === 1) y += P * 2; // a little air between the question and its answers
    l.anchor.set(0.5, 0);
    l.position.set(Math.round(w / 2), y);
    y += l.height + P;
  }
  const h = snap(y - P + pad);
  const cx = snap(w / 2);
  const g = new Graphics();
  g.poly([P, 0, w - P, 0, w, P, w, h - P, w - P, h, P, h, 0, h - P, 0, P]).fill(SPEECH.line); // outline, chamfered corners
  g.poly([2 * P, P, w - 2 * P, P, w - P, 2 * P, w - P, h - 2 * P, w - 2 * P, h - P, 2 * P, h - P, P, h - 2 * P, P, 2 * P]).fill(SPEECH.fill);
  // the tail opens the bottom edge, then steps in to a point; drawn apart so it can slide along the edge when the bubble
  // is pushed in from the board's edge (placeSpeech) and still point at the hero
  const tail = new Graphics();
  const drawTail = (tx: number) => {
    tail.clear();
    tail.rect(tx - 2 * P, h - P, 4 * P, P).fill(SPEECH.fill);
    tail.rect(tx - 3 * P, h - P, P, P).fill(SPEECH.line).rect(tx + 2 * P, h - P, P, P).fill(SPEECH.line);
    tail.rect(tx - 2 * P, h, P, P).fill(SPEECH.line).rect(tx - P, h, 2 * P, P).fill(SPEECH.fill).rect(tx + P, h, P, P).fill(SPEECH.line);
    tail.rect(tx - P, h + P, 2 * P, P).fill(SPEECH.line);
  };
  drawTail(cx);
  const box = new Container();
  box.eventMode = 'static'; // taps on the bubble never reach the room under it
  box.on('pointertap', (e) => e.stopPropagation());
  box.addChild(g, tail, ...lines);
  st.tip = { x: cx, y: h + 2 * P + SPEECH.gap };
  st.box = { w, cx, tailAt: cx, drawTail };
  st.layer.addChild(box);
  placeSpeech(scene);
  if (!sp.options?.length) {
    st.hide = window.setTimeout(() => {
      const start = performance.now();
      const fade = () => {
        const k = (performance.now() - start) / SPEECH.fadeMs;
        if (box.destroyed) return scene.app.ticker.remove(fade);
        box.alpha = Math.max(0, 1 - k);
        if (k >= 1) { scene.app.ticker.remove(fade); box.destroy({ children: true }); st.faded = sp.id; st.id = null; }
      };
      scene.app.ticker.add(fade);
    }, SPEECH.holdMs);
  }
}

/** Puts the bubble's tail tip on the hero's name plate, in screen pixels (whole pixels, so the art stays crisp). */
function placeSpeech(scene: Scene) {
  const st = scene.speech;
  const box = st.layer.children[0];
  if (!box || !st.heroTop) return;
  const at = scene.world.toGlobal(st.heroTop);
  const ideal = Math.round(at.x - st.tip.x);
  const b = st.box;
  const x = b ? Math.max(P, Math.min(ideal, scene.app.screen.width - b.w - P)) : ideal; // hud-02: a hero by the board's edge keeps a whole bubble
  box.position.set(x, Math.round(at.y - st.tip.y));
  if (b) {
    const tx = Math.max(3 * P, Math.min(b.cx + (ideal - x), b.w - 3 * P)); // the tail slides towards the hero, within the bubble
    if (tx !== b.tailAt) { b.tailAt = tx; b.drawTail(tx); }
  }
}

const speechTicker = (scene: Scene) => () => placeSpeech(scene);

/** anim-03-hero-run: a run under way — its path, timing and the sprites of the token currently showing it (a redraw swaps them). */
interface HeroRun {
  to: string;
  path: Point[];
  start: number;
  ms: number;
  dir: RunDir;
  mine: boolean;
  headTop: number;
  token?: Container;
  hero?: Sprite;
  where?: { x: number; y: number };
  idle?: { frames: Texture[]; fps: number };
}

const runPoint = (run: HeroRun, now: number): Point => {
  const p = pointAt(run.path, runProgress(now - run.start, run.ms));
  return { x: Math.round(p.x), y: Math.round(p.y) }; // whole px: no shimmer on the pixel art
};

/** Two rooms joined by a walkable corridor this team knows (any non-teleport edge, either way): a move between them is a run. */
const corridorBetween = (view: TeamView, a: string, b: string) => view.edges.some((e) => !e.teleport && ((e.from === a && e.to === b) || (e.from === b && e.to === a)));

/**
 * anim-01-chest-open: plays RD's golden rays (`content_chest_rays_f*`) over the open chest in `ev.room` — the view already
 * shows it open, so the burst draws the chest until the last frame is up — then hands over to the card at the chest's mouth.
 * Reduced motion, the kit chest (no HD art) or no chest drawn: the hand-off at once.
 */
function startBurst(scene: Scene, ev: ChestBurstEvent, onBurst: (id: number, at: { x: number; y: number; size: number }) => void): void {
  const chest = scene.chests.get(ev.room);
  if (scene.burst) endBurst(scene);
  if (!chest || chest.name !== 'content_chest_open_06' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    if (chest) onBurst(ev.id, screenRect(scene, chest));
    else onBurst(ev.id, { x: window.innerWidth / 2, y: window.innerHeight / 2, size: 0 });
    return;
  }
  // the open chest (24 × 23) is the frames' chest body: the frames (40 × 42) stand on its floor line, 8 px further left
  const frames = Array.from({ length: LID_FRAMES }, (_, f) => tex(`content_chest_rays_f0${f}`));
  const sp = new Sprite(frames[0]);
  sp.position.set(chest.x - 8, chest.y + chest.h - sp.height);
  sp.tint = chest.sprite?.tint ?? 0xffffff;
  scene.fx.addChild(sp);
  // the mouth (rows 4–13, centre column 12 of the open chest): where the card's sprite starts its fly-in
  const mouth = { x: chest.x + 12 - BURST_ICON / 2, y: chest.y + 13 - BURST_ICON, w: BURST_ICON, h: BURST_ICON };
  scene.burst = { id: ev.id, room: ev.room, start: performance.now(), sprite: sp, frames, mouth, handed: false };
}

/** A world rect on the page (client px; its larger on-screen side as `size`). */
function screenRect(scene: Scene, r: Rect): { x: number; y: number; size: number } {
  const a = scene.world.toGlobal({ x: r.x, y: r.y }), b = scene.world.toGlobal({ x: r.x + r.w, y: r.y + r.h }), box = scene.app.canvas.getBoundingClientRect();
  return { x: box.left + a.x, y: box.top + a.y, size: Math.max(b.x - a.x, b.y - a.y) };
}

function endBurst(scene: Scene): void {
  const b = scene.burst;
  if (!b) return;
  const open = scene.chests.get(b.room)?.sprite;
  if (open && !open.destroyed) open.visible = true;
  b.sprite.destroy();
  scene.burst = null;
}

/** The card's sprite starts this big at the chest's mouth (world px): the 48-px icon at half size. */
const BURST_ICON = 24;

/** anim-01-chest-open: the frames over the chest (a redraw makes a new open sprite, so it is hidden every frame), then the
 * hand-off to the card. */
/**
 * sys-15, effect 1 — a protection blocked a hostile item: a barrier in the protection's colour snaps up around the
 * character (white for an instant), holds and fades, while a ripple runs out over the floor from its feet. It follows
 * the character (a run under way) and shows only on a live character in sight: a hidden rival's effect draws nothing.
 */
/** An oval on the board's pixel grid (`FX_PIXEL` cells, no smoothing), so effects sit in the pixel art: its filled
 * rows, or only its one-pixel rim (each row's cells the neighbouring rows do not cover). */
function pixelOval(g: Graphics, cx: number, cy: number, rx: number, ry: number, part: 'fill' | 'edge', color: number, alpha: number): void {
  const U = FX_PIXEL;
  if (alpha <= 0) return;
  const cells = part === 'edge' ? rimCells(rx, ry) : ovalRows(rx, ry).flatMap((r) => [{ x: -r.w, y: r.y, n: r.w * 2 }]);
  if (!cells.length) return;
  for (const c of cells) g.rect(cx + c.x * U, cy + c.y * U, ('n' in c ? (c.n as number) : 1) * U, U);
  g.fill({ color, alpha });
}

/** The oval's rows in effect pixels: row `y` spans -w .. w (the wider of the two grid lines it lies between). */
function ovalRows(rx: number, ry: number): { y: number; w: number }[] {
  const w0 = Math.round(rx / FX_PIXEL), h0 = Math.round(ry / FX_PIXEL);
  if (w0 < 1 || h0 < 1) return [];
  const half = (y: number) => (Math.abs(y) > h0 ? 0 : Math.max(1, Math.round(w0 * Math.sqrt(1 - (y * y) / (h0 * h0)))));
  return Array.from({ length: h0 * 2 }, (_, i) => ({ y: i - h0, w: Math.max(half(i - h0), half(i - h0 + 1)) }));
}

/** The oval's one-pixel rim as single effect pixels (each row's cells the neighbouring rows do not cover). */
function rimCells(rx: number, ry: number): { x: number; y: number }[] {
  const rows = ovalRows(rx, ry), out: { x: number; y: number }[] = [];
  rows.forEach((r, i) => {
    const inner = Math.max(0, Math.min(r.w - 1, rows[i - 1]?.w ?? 0, rows[i + 1]?.w ?? 0));
    for (let x = -r.w; x < r.w; x++) if (x < -inner || x >= inner) out.push({ x, y: r.y });
  });
  return out;
}

/** One effect pixel in world units: the characters' own pixel size on the board, so a drawn effect matches them. */
const FX_PIXEL = 2;

/** The Shield's standing barrier: Retro Diffusion's glass bubble (`art/gen/shield_glass_a_cracks_v1.png`, keyed by
 * `scripts/shield-barrier-key.mjs`), one sprite px per world unit. Null until it has loaded. */
/** How far above the feet the Shield's 64 × 80 canvas is centred, so the bubble's bottom rests just under them; the break's
 * larger frames share this centre. */
const SHIELD_UP = 29;
/** One frame of the break sheet (the barrier's canvas padded so the shards have room), 4 frames per row. */
const BREAK_FRAME = { w: 96, h: 112, perRow: 4 } as const;
let shieldTex: Texture | null = null, shieldAsked = false;
function shieldTexture(): Texture | null {
  if (!shieldAsked) {
    shieldAsked = true;
    void Assets.load<Texture>(shieldBarrierUrl).then((t) => { t.source.scaleMode = 'nearest'; shieldTex = t; }).catch(() => undefined);
  }
  return shieldTex;
}

/** The Shield breaking: Retro Diffusion's 8 frames (`art/gen/shield_glass_a_break_v2.png`, keyed like the barrier), cut
 * from their sheet. Null until loaded. */
let breakTex: Texture[] | null = null, breakAsked = false;
function breakTextures(): Texture[] | null {
  if (!breakAsked) {
    breakAsked = true;
    void Assets.load<Texture>(shieldBreakUrl).then((t) => {
      t.source.scaleMode = 'nearest';
      breakTex = Array.from({ length: BREAK_FRAMES }, (_, i) => new Texture({ source: t.source, frame: new Rectangle((i % BREAK_FRAME.perRow) * BREAK_FRAME.w, Math.floor(i / BREAK_FRAME.perRow) * BREAK_FRAME.h, BREAK_FRAME.w, BREAK_FRAME.h) }));
    }).catch(() => undefined);
  }
  return breakTex;
}

/** The floating Mirror Charm (`scripts/mirror-float-make.mjs`: the item's icon at half size). Null until loaded. */
let mirrorTex: Texture | null = null, mirrorAsked = false;
function mirrorTexture(): Texture | null {
  if (!mirrorAsked) {
    mirrorAsked = true;
    void Assets.load<Texture>(mirrorFloatUrl).then((t) => { t.source.scaleMode = 'nearest'; mirrorTex = t; }).catch(() => undefined);
  }
  return mirrorTex;
}
/** The ring's centre above the feet: the character's middle. */
const MIRROR_UP = 22;
/** Where a mirror flashes when it was not seen floating (a rival's): at the character's side, in front. */
const MIRROR_REST = { x: 22, y: 0 } as const;
/** How long ago the floating mirror may have last been seen for its reflect to flash at that spot (the view that spends
 * the charm and the feed entry that tells of it arrive together, a redraw apart). */
const MIRROR_SEEN_MS = 2000;
/** The Mirror Charm reflecting: Retro Diffusion's 8 frames from the floating mirror (`art/gen/mirror_reflect_v1.png`), 64 px
 * each, 4 per row. Null until loaded. */
let reflectTex: Texture[] | null = null, reflectAsked = false;
function reflectTextures(): Texture[] | null {
  if (!reflectAsked) {
    reflectAsked = true;
    void Assets.load<Texture>(mirrorReflectUrl).then((t) => {
      t.source.scaleMode = 'nearest';
      reflectTex = Array.from({ length: BREAK_FRAMES }, (_, i) => new Texture({ source: t.source, frame: new Rectangle((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64) }));
    }).catch(() => undefined);
  }
  return reflectTex;
}

/** sys-15b: the teleport bubble (Retro Diffusion after the OSRS teleport, owner 2026-11-20) — 8 frames of 64 px, 4 per
 * row, shrinking to a point. No teleport effect plays before it has loaded. */
let portTex: Texture[] | null = null, portAsked = false;
function portTextures(): Texture[] | null {
  if (!portAsked) {
    portAsked = true;
    void Assets.load<Texture>(teleportUrl).then((t) => {
      t.source.scaleMode = 'nearest';
      portTex = Array.from({ length: PORT.sizes.length }, (_, i) => new Texture({ source: t.source, frame: new Rectangle((i % 4) * 64, Math.floor(i / 4) * 64, 64, 64) }));
    }).catch(() => undefined);
  }
  return portTex;
}

/** The barrier's box around a character standing at (x, y): centre and radii in world units. */
const DOME = { up: 19, rx: 17, ry: 25 } as const;

/** The barrier at rest: a faint fill, its rim and the light on its shoulder. */
function drawDome(g: Graphics, cx: number, cy: number, rx: number, ry: number, color: number, alpha: number, fill = 0.22): void {
  pixelOval(g, cx, cy, rx, ry, 'fill', color, fill * alpha);
  pixelOval(g, cx, cy, rx, ry, 'edge', color, alpha);
  pixelOval(g, cx - Math.round(rx * 0.4), cy - Math.round(ry * 0.4), Math.max(2, Math.round(rx * 0.22)), Math.max(3, Math.round(ry * 0.24)), 'fill', 0xffffff, 0.4 * alpha);
}

/** A reveal's clock; dev: `window.__revealFreeze` holds it at that many ms (captures). */
const revealClock = (start: number, now: number): number => (import.meta.env.DEV ? (window as unknown as { __revealFreeze?: number }).__revealFreeze : undefined) ?? now - start;
/** The reveal's light: the ring's bright line and its warm trailing edge, a mote's head and its colour pixel. */
const REVEAL_TONES = { ring: 0xffe6a0, trail: 0xf0b850, head: 0xfff0bf, spark: 0xe9a93a } as const;
/** The wake's strength in bands from the crest back (stepped, as pixel art), and the faint ripple that follows the wave. */
const REVEAL_WAKE = [0.5, 0.34, 0.2, 0.1] as const, REVEAL_ECHO = 0.26;
/**
 * A circular wave of radius `r` around (cx, cy) in effect pixels, kept inside the room (`half` = half its side): a bright
 * crest one cell wide, a wake of `wake` px fading behind it in bands, and one faint ripple `echoGap` px further in.
 * Filled per cell by distance (concentric pixel circles leave holes between them), drawn as runs per row.
 */
function pixelWave(g: Graphics, cx: number, cy: number, r: number, wake: number, echoGap: number, half: number, alpha: number): void {
  const U = FX_PIXEL, lim = half / U;
  if (alpha <= 0 || r < U) return;
  // level 0 = crest, 1…n = wake bands, n + 1 = the following ripple, -1 = nothing
  const n = REVEAL_WAKE.length, runs: number[][] = Array.from({ length: n + 2 }, () => []);
  const level = (x: number, y: number): number => {
    const k = r - Math.hypot((x + 0.5) * U, (y + 0.5) * U);
    if (k < 0) return -1;
    if (k < U) return 0;
    if (k < U + wake) return 1 + Math.min(n - 1, Math.floor(((k - U) / wake) * n));
    return k >= echoGap && k < echoGap + U ? n + 1 : -1;
  };
  const reach = Math.min(lim, Math.ceil(r / U));
  for (let y = -reach; y < reach; y++) {
    let from = -reach, was = level(from, y);
    for (let x = -reach + 1; x <= reach; x++) {
      const l = x < reach ? level(x, y) : -2;
      if (l === was) continue;
      if (was >= 0) runs[was]!.push(from, y, x - from);
      from = x; was = l;
    }
  }
  runs.forEach((list, l) => {
    if (!list.length) return;
    for (let i = 0; i < list.length; i += 3) g.rect(cx + list[i]! * U, cy + list[i + 1]! * U, list[i + 2]! * U, U);
    g.fill({ color: l === 0 ? REVEAL_TONES.ring : REVEAL_TONES.trail, alpha: alpha * (l === 0 ? 0.9 : l > n ? REVEAL_ECHO : REVEAL_WAKE[l - 1]!) });
  });
}
/** A teleport's clock; dev: `window.__portFreeze` holds it at that many ms (captures). */
const portClock = (start: number, now: number): number => (import.meta.env.DEV ? (window as unknown as { __portFreeze?: number }).__portFreeze : undefined) ?? now - start;
/** The teleport bubble's centre above the character's feet. */
const PORT_UP = 20;
/** A teleporting character's token: at the spot the bubble is at, scaled about the bubble's centre (null: back to normal). */
function placePorted(token: Container, from: Point, to: Point, step: ReturnType<typeof portStep>): void {
  const at = step?.at === 'from' ? from : to, scale = step ? step.scale : 1;
  token.visible = scale > 0;
  token.scale.set(scale);
  token.position.set(Math.round(at.x), Math.round(at.y - PORT_UP + PORT_UP * scale));
}

const flashTicker = (scene: Scene) => () => {
  const now = performance.now(), still = ambienceRests();
  // the Shield's standing barrier (owner 2026-11-19): around the own character while the team holds one
  const a = scene.aura, own = a.teamId && !scene.ports.has(a.teamId) ? scene.spots.find((p) => p.teamId === a.teamId && !p.ghost) : undefined; // not mid-teleport
  if (own) {
    const tex = shieldTexture();
    if (tex && (!a.g || a.g.destroyed)) { a.g = new Sprite(tex); a.g.anchor.set(0.5); scene.fx.addChildAt(a.g, 0); }
    if (a.g) {
      const back = auraBack(now - (a.broke.get(a.teamId!) ?? -Infinity));
      a.g.visible = back > 0;
      a.g.alpha = auraAlpha(now, still) * back;
      a.g.position.set(Math.round(own.x), Math.round(own.y) - SHIELD_UP);
    }
  } else if (a.g && !a.g.destroyed) a.g.visible = false;
  // the Mirror Charm floats around the own character while the team holds one (owner 2026-11-20)
  const m = scene.mirror, holder = m.teamId && !scene.ports.has(m.teamId) ? scene.spots.find((p) => p.teamId === m.teamId && !p.ghost) : undefined, mtex = holder ? mirrorTexture() : null;
  if (holder && mtex) {
    if (!m.s || m.s.destroyed) { m.s = new Sprite(mtex); m.s.anchor.set(0.5); }
    const at = mirrorOrbit(now, still, !!own), home = at.front || !m.back || m.back.destroyed ? scene.fx : m.back;
    if (m.s.parent !== home) home.addChild(m.s);
    m.s.visible = now - (m.spent.get(m.teamId!) ?? -Infinity) > BREAK_MS + 600; // a second charm appears a moment after the first one's flash
    if (m.s.visible) m.at = { ...at, teamId: m.teamId!, when: now }; // where it was last seen: its reflect flashes there (the charm is already spent when the news arrives)
    m.s.position.set(Math.round(holder.x) + at.x, Math.round(holder.y) - MIRROR_UP + at.y);
  } else if (m.s && !m.s.destroyed) m.s.visible = false;
  // sys-15b: teleports — the bubble closes around the character where it left and shrinks with it, then the reverse
  portTextures(); // asked for early, so the first teleport already has its art
  for (const [teamId, port] of scene.ports) {
    const step = portStep(portClock(port.start, now)), frames = portTex, spot = scene.spots.find((p) => p.teamId === teamId && !p.ghost);
    if (!step || !frames || !spot) {
      if (spot?.token && !spot.token.destroyed) placePorted(spot.token, port.from, spot, null);
      port.s?.destroy();
      scene.ports.delete(teamId);
      continue;
    }
    if (!port.s || port.s.destroyed) { port.s = new Sprite(frames[0]!); port.s.anchor.set(0.5); scene.fx.addChild(port.s); }
    const at = step.at === 'from' ? port.from : spot;
    port.s.texture = frames[step.frame]!;
    port.s.alpha = PORT.alpha * step.glow;
    port.s.position.set(Math.round(at.x), Math.round(at.y) - PORT_UP);
    if (spot.token && !spot.token.destroyed) placePorted(spot.token, port.from, spot, step);
  }
  // sys-15b: reveals — a ring of light spreads from the room's centre, the room shows lit inside it, motes rise, then it settles under its veil
  scene.pulses = scene.pulses.filter((p) => {
    const t = revealClock(p.start, now), step = revealStep(t);
    if (!step) { p.g?.destroy(); p.hole?.destroy(); p.lit.destroy({ children: true }); return false; }
    const cx = Math.round(p.x), cy = Math.round(p.y);
    if (!p.hole || p.hole.destroyed) { p.hole = new Graphics(); scene.fx.addChild(p.hole); p.lit.mask = p.hole; }
    if (!p.g || p.g.destroyed) { p.g = new Graphics(); scene.fx.addChild(p.g); }
    p.lit.visible = true;
    p.hole.clear().circle(cx, cy, Math.max(1, step.radius)).fill(0xffffff); // the dark peels away behind the ring
    // settling: the veil's own darkness comes back over the lit room (fading the lit copy itself let its layers show through each other)
    if (!p.dim || p.dim.destroyed) { p.dim = new Graphics().rect(cx - CW / 2, cy - CH / 2, CW, CH).fill(FOG.veilTint); p.lit.addChild(p.dim); }
    p.dim.alpha = (1 - step.light) * FOG.revealedOpacity;
    p.lit.alpha = 1;
    p.g.clear();
    pixelWave(p.g, cx, cy, step.radius, step.wake, REVEAL.echoGap, CW / 2, step.ring);
    for (const m of revealMotes(p.seed, t)) {
      const x = cx + Math.round(m.x), y = cy + Math.round(m.y);
      p.g.rect(x, y, FX_PIXEL, FX_PIXEL).fill({ color: REVEAL_TONES.head, alpha: m.alpha });
      p.g.rect(x, y + FX_PIXEL, FX_PIXEL, FX_PIXEL).fill({ color: REVEAL_TONES.spark, alpha: m.alpha * 0.6 });
    }
    return true;
  });
  if (!scene.flashes.length) return;
  scene.flashes = scene.flashes.filter((f) => {
    const t = now - f.start, spot = scene.spots.find((p) => p.teamId === f.fx.teamId && !p.ghost);
    const { color } = f.fx;
    f.g.clear();
    if (f.fx.kind === 'reflect') { // the mirror flashes where it floated (own team) or at the character's side, and is gone
      const step = breakFrame(t, still), frames = reflectTextures();
      if (!step) { f.g.destroy(); f.s?.destroy(); return false; }
      if (!spot || !frames) { if (f.s) f.s.visible = false; return true; }
      // where the mirror was last seen floating, if that was this team's and only a moment ago; else the character's side
      const seen = scene.mirror.at;
      f.at ??= seen && seen.teamId === f.fx.teamId && f.start - seen.when < MIRROR_SEEN_MS ? { x: seen.x, y: seen.y, front: seen.front } : { ...MIRROR_REST, front: true };
      if (!f.s || f.s.destroyed) { f.s = new Sprite(frames[0]!); f.s.anchor.set(0.5); }
      const home = f.at.front || !scene.mirror.back || scene.mirror.back.destroyed ? scene.fx : scene.mirror.back; // behind the character if the mirror was
      if (f.s.parent !== home) home.addChild(f.s);
      f.s.visible = true;
      f.s.texture = frames[step.frame]!;
      f.s.alpha = step.alpha;
      f.s.position.set(Math.round(spot.x) + f.at.x, Math.round(spot.y) - MIRROR_UP + f.at.y);
      return true;
    }
    if (f.fx.kind === 'break') {
      const step = breakFrame(t, still), frames = breakTextures();
      if (!step) { f.g.destroy(); f.s?.destroy(); return false; }
      if (!spot || !frames) { if (f.s) f.s.visible = false; return true; }
      if (!f.s || f.s.destroyed) { f.s = new Sprite(frames[0]!); f.s.anchor.set(0.5); scene.fx.addChild(f.s); }
      f.s.visible = true;
      f.s.texture = frames[step.frame]!;
      f.s.alpha = step.alpha;
      f.s.position.set(Math.round(spot.x), Math.round(spot.y) - SHIELD_UP);
      return true;
    }
    const step = blockStep(t, still);
    if (!step) { f.g.destroy(); return false; }
    if (!spot) return true; // out of sight: nothing drawn, the effect simply runs out
    const cx = Math.round(spot.x), fy = Math.round(spot.y), cy = fy - DOME.up, rx = Math.round(DOME.rx * step.dome.size), ry = Math.round(DOME.ry * step.dome.size);
    if (step.ring.alpha > 0) pixelOval(f.g, cx, fy, Math.round(14 + 22 * step.ring.at), Math.round(5 + 8 * step.ring.at), 'edge', color, step.ring.alpha);
    drawDome(f.g, cx, cy, rx, ry, color, step.dome.alpha);
    if (step.flash > 0) pixelOval(f.g, cx, cy, rx, ry, 'fill', 0xffffff, 0.75 * step.flash);
    return true;
  });
};

/** sys-15b gate: the art — drawn by `scripts/gate-anim.mjs` from our own sprites (owner 2026-11-27: the RD takes were "pretty shit"), 16 frames of 64 px (the Null Shard break: 96 px), 4 per row. Item sheets hold the 48-px icon centred and
 *  are drawn at half size like the icon; the barrier shatter holds the 48×44 barrier frame centred, drawn 1:1. */
const GATE_SHEETS: Record<string, string> = {
  'shatter:vault:h': gateShatterVaultH, 'shatter:vault:v': gateShatterVaultV, 'shatter:crypt:h': gateShatterCryptH, 'shatter:crypt:v': gateShatterCryptV,
  'glow:rune:vault': gateGlowRuneVault, 'glow:null-shard': gateGlowNullShard, 'glow:rune:bone': gateGlowRuneBone, 'break:null-shard': gateBreakNullShard,
};
const gateSheetTex = new Map<string, Texture[] | null>();
function gateSheet(key: string): Texture[] | null {
  const url = GATE_SHEETS[key];
  if (!url) return null;
  if (!gateSheetTex.has(key)) {
    gateSheetTex.set(key, null);
    void Assets.load<Texture>(url).then((t) => {
      t.source.scaleMode = 'nearest';
      const fs = t.width / 4; // 64-px frames; the Null Shard break uses 96 so its pieces have room to fly
      gateSheetTex.set(key, Array.from({ length: GATE.frames }, (_, i) => new Texture({ source: t.source, frame: new Rectangle((i % 4) * fs, Math.floor(i / 4) * fs, fs, fs) })));
    }).catch(() => undefined);
  }
  return gateSheetTex.get(key) ?? null;
}
/** The item icons (`/art/ui/…`, 48 px), for an item with no glow sheet. */
const gateIcons = new Map<string, Texture | null>();
function gateIcon(item: string): Texture | null {
  if (!gateIcons.has(item)) {
    gateIcons.set(item, null);
    void Assets.load<Texture>(itemIcon(item)).then((t) => { t.source.scaleMode = 'nearest'; gateIcons.set(item, t); }).catch(() => undefined);
  }
  gateSheet(`glow:${item}`);
  gateSheet(`break:${item}`);
  return gateIcons.get(item) ?? null;
}
const GATE_ITEM_SCALE = 0.5;
/** How far above the character's feet the item appears: clear of the head, so the hero stays visible. */
const GATE_ABOVE_HEAD = 55;
/** …and over a front-facing barrier south of the hero it hangs this far above the barrier's centre: close to the hero, half behind the panel's top (owner 2026-11-27) */
const GATE_FACE_HOVER = 32;
const at0 = (scene: Scene, key: string) => scene.barrierAt.get(key)!;
/** The launch sparks in each item's own light (the Vault Rune's orange eye, the Null Shard's pale blue veins, bone). */
const GATE_SPARK: Record<string, { hot: number; glow: number }> = { 'rune:vault': { hot: 0xffe2a0, glow: 0xff9a2e }, 'null-shard': { hot: 0xffffff, glow: 0xa8dcff }, 'rune:bone': { hot: 0xffffff, glow: 0xd8d2c0 } };
/** dev: `window.__gateFreeze = ms` holds every gate effect at that moment (captures). */
const gateClock = (start: number, now: number): number => (import.meta.env.DEV ? (window as unknown as { __gateFreeze?: number }).__gateFreeze : undefined) ?? now - start;

/**
 * sys-15b gate unlock v2 (owner 2026-11-26): the own team's rune / Null Shard rises off its character and hangs in the
 * air before the barrier, glowing; then the glow stops and either the item is gone and the barrier shatters, or the
 * failed shard breaks in the air. Timing from `gateStep` / `gateItemPose` (boardFx.ts). A barrier with no shatter art
 * yet (face-on, crypt) falls back to its own dissolve at the same moment.
 */
const gateTicker = (scene: Scene, currentRoom: () => string) => () => {
  if (!scene.gates.length) return;
  const now = performance.now();
  scene.gates = scene.gates.filter((e) => {
    const gate = e.fx.gate!, open = gate.open, t = gateClock(e.start, now), step = gateStep(t, open);
    if (!step) { e.item?.destroy(); e.ghosts?.forEach((g) => g.destroy()); e.sparks?.destroy(); e.whole?.destroy({ children: true }); e.fx2?.destroy(); return false; }
    if (!e.key) {
      const here = currentRoom();
      e.key = [`${here}|${gate.to}`, `${gate.to}|${here}`].find((k) => scene.barrierAt.has(k));
      if (!e.key) return t < 3000; // the barrier is not drawn (yet): nothing to show, give up after a moment
      if (open) { scene.barriers.set(e.key, { state: 'open' }); const v = scene.barrierAt.get(e.key)!.view; if (v && !v.destroyed) v.visible = false; } // ours from now on
      const spot = scene.spots.find((p) => p.teamId === e.fx.teamId && !p.ghost);
      const b0 = at0(scene, e.key);
      e.hover = spot && b0.dir === 'v' && b0.y > spot.y ? { x: Math.round(b0.x), y: Math.round(b0.y) - GATE_FACE_HOVER } : undefined; // south, front-facing: it hangs just behind the panel's top edge, not on the hero
      e.from = spot ? { x: Math.round(spot.x) + Math.sign(Math.round(at0(scene, e.key).x) - spot.x) * 6, y: Math.round(spot.y) - GATE_ABOVE_HEAD } : undefined; // it appears just above the hero's head (in front of the body it hid him)
    }
    const at = scene.barrierAt.get(e.key)!, bx = Math.round(at.x), by = Math.round(at.y);
    // the barrier still standing until the hit (success: the board no longer draws it, so we do)
    // …and over a front-facing barrier south of the hero, a copy on top on a fail too: the item hangs BEHIND it (owner 2026-11-27)
    if ((open || e.hover) && (!e.whole || e.whole.destroyed)) { e.whole = makeBarrier(at.kind, at.dir, loopFrameAt(now)).view; e.whole.position.set(bx, by); if (at.flip) e.whole.scale.x = -1; scene.fx.addChildAt(e.whole, 0); }
    // the item: out from the hero, then hanging and glowing; on a fail the break sheet takes over at the hit
    const glowTex = gateSheet(`glow:${gate.item}`), icon = gateIcon(gate.item);
    if (e.from && step.item > 0) {
      const tex = step.glow !== null && glowTex ? glowTex[step.glow]! : glowTex && step.out === null ? glowTex[0]! : icon;
      if (tex && (!e.item || e.item.destroyed)) {
        e.ghosts = Array.from({ length: GATE.trail }, () => { const g = new Sprite(tex); g.anchor.set(0.5); g.scale.set(GATE_ITEM_SCALE); g.visible = false; scene.fx.addChild(g); return g; });
        e.item = new Sprite(tex); e.item.anchor.set(0.5); e.item.scale.set(GATE_ITEM_SCALE); scene.fx.addChild(e.item);
      }
      if (e.item && tex) {
        const bar = { x: bx, y: by }, p = gateItemPose(e.from, bar, t, e.hover);
        e.item.texture = tex;
        e.item.visible = true;
        e.item.alpha = step.item;
        e.item.scale.set(GATE_ITEM_SCALE * p.scale);
        e.item.position.set(Math.round(p.x), Math.round(p.y));
        // the afterimages while it flies: where it was a few frames ago, fading
        const flying = t >= GATE.popInMs && t < GATE.popInMs + GATE.flightMs + GATE.trailGapMs * GATE.trail;
        e.ghosts?.forEach((g, i) => {
          const back = t - (i + 1) * GATE.trailGapMs;
          g.visible = flying && back >= GATE.popInMs;
          if (!g.visible) return;
          const q = gateItemPose(e.from!, bar, back, e.hover);
          g.texture = tex;
          g.alpha = [0.45, 0.25, 0.12][i] ?? 0.1;
          g.position.set(Math.round(q.x), Math.round(q.y));
        });
      }
    } else { if (e.item) e.item.visible = false; e.ghosts?.forEach((g) => (g.visible = false)); }
    // the launch's sparks: a small burst out of the hero's hands as the item leaves, slowing and fading
    if (e.from) {
      if (!e.sparks || e.sparks.destroyed) { e.sparks = new Graphics(); scene.fx.addChild(e.sparks); }
      e.sparks.clear();
      const k = (t - GATE.popInMs) / GATE.sparkMs, tone = GATE_SPARK[gate.item] ?? GATE_SPARK['rune:vault']!;
      if (k >= 0 && k < 1) for (let i = 0; i < 9; i++) {
        const ang = -Math.PI / 2 + ((i - 4) / 4) * 1.25 + Math.sin(i * 7.3) * 0.15, reach = (6 + ((i * 5) % 7)) * (1 - Math.pow(1 - k, 3));
        const x = Math.round(e.from.x + Math.cos(ang) * reach), y = Math.round(e.from.y + GATE.dip + Math.sin(ang) * reach + 6 * k * k);
        e.sparks.rect(x, y, 1, 1).fill({ color: i % 3 === 0 ? tone.hot : tone.glow, alpha: 1 - k });
      }
    }
    if (e.hover && e.whole && !e.whole.destroyed && scene.fx.children.at(-1) !== e.whole) scene.fx.addChild(e.whole); // the barrier in front of the item
    if (step.frame === null) return true;
    if (open) {
      if (e.whole && !e.whole.destroyed) e.whole.visible = false;
      const frames = gateSheet(`shatter:${at.kind}:${at.dir}`);
      if (!frames) { // no RD shatter for this barrier yet: its own dissolve, once
        if (!e.dissolving) { e.dissolving = true; const b = makeBarrier(at.kind, at.dir, loopFrameAt(now)); b.view.position.set(bx, by); if (at.flip) b.view.scale.x = -1; scene.fx.addChildAt(b.view, 0); b.dissolveNow(0, () => b.view.destroy({ children: true })); }
        return true;
      }
      if (!e.fx2 || e.fx2.destroyed) { e.fx2 = new Sprite(frames[0]!); e.fx2.anchor.set(0.5); if (at.flip) e.fx2.scale.x = -1; e.fx2.position.set(bx, by); scene.fx.addChildAt(e.fx2, 0); }
      e.fx2.texture = frames[step.frame]!;
      e.fx2.alpha = step.fxAlpha;
      return true;
    }
    const frames = gateSheet(`break:${gate.item}`);
    if (!frames || !e.from) return true;
    if (!e.fx2 || e.fx2.destroyed) { e.fx2 = new Sprite(frames[0]!); e.fx2.anchor.set(0.5); e.fx2.scale.set(GATE_ITEM_SCALE); const p = gateItemPose(e.from, { x: bx, y: by }, GATE_HIT_MS, e.hover); e.fx2.position.set(Math.round(p.x), Math.round(p.y)); if (e.hover && e.whole && !e.whole.destroyed) scene.fx.addChildAt(e.fx2, scene.fx.getChildIndex(e.whole)); else scene.fx.addChild(e.fx2); }
    e.fx2.texture = frames[step.frame]!;
    e.fx2.alpha = step.fxAlpha;
    return true;
  });
};

const burstTicker = (scene: Scene, onBurst: (id: number, at: { x: number; y: number; size: number }) => void) => () => {
  const b = scene.burst;
  if (!b) return;
  const t = performance.now() - b.start, opening = stillOpening(t), open = scene.chests.get(b.room)?.sprite;
  if (open && !open.destroyed) open.visible = !opening;
  b.sprite.visible = opening;
  b.sprite.texture = b.frames[lidFrame(t)]!;
  if (!b.handed && t >= HANDOFF_MS) {
    b.handed = true;
    onBurst(b.id, screenRect(scene, b.mouth));
    endBurst(scene);
  }
};

/** anim-03-hero-run: moves each running character along its path every frame (the speech bubble and the legend's
 * on-screen spot follow); on arrival it drops back into its idle loop, facing the way it ran. */
const runTicker = (scene: Scene) => () => {
  if (scene.runs.size === 0) return;
  const now = performance.now();
  for (const [teamId, run] of scene.runs) {
    const at = runPoint(run, now);
    run.token?.position.set(at.x, at.y);
    if (run.where) { run.where.x = at.x; run.where.y = at.y; }
    if (run.mine) scene.speech.heroTop = { x: at.x, y: at.y + run.headTop - 2 };
    if (now - run.start < run.ms) continue;
    if (run.hero instanceof AnimatedSprite && run.idle) {
      run.hero.textures = run.idle.frames;
      run.hero.animationSpeed = run.idle.fps / 60;
      run.hero.gotoAndPlay(0);
    }
    scene.runs.delete(teamId);
  }
};

/** A Tracking Rune ghost's label over its head: its age, at 14 px on screen (owner 2026-10-21: "not too big like 16px", then "smaller, 12px", then "make it 14px"). */
const seenLabel = (at: string) => `Seen ${agoLabel(at)}`;
const SEEN_SIZE = 14;
const SEEN_FONT = 'Jersey 10';

/** team-legend (owner 2026-10-20): which teams' characters are on screen, reported when that set changes — the legend lights
 * their rows. A character counts once its ring is inside the board's view. Also keeps the ghost labels at screen size (every
 * frame, so a zoom never shows them scaled) and their age current. */
const visibleTicker = (scene: Scene) => {
  let since = Infinity;
  return (ticker: Ticker) => {
    const k = 1 / scene.world.scale.x;
    for (const g of scene.ghostLabels) if (g.label.scale.x !== k) g.label.scale.set(k); // 14 px on screen at any zoom, like the speech bubble
    since += ticker.deltaMS;
    if (since < 200) return;
    since = 0;
    const { world, app } = scene;
    const W = app.screen.width, H = app.screen.height, s = world.scale.x;
    const ids = [...new Set(scene.spots.filter((p) => {
      const x = world.position.x + p.x * s, y = world.position.y + p.y * s;
      return x >= 0 && x <= W && y >= 0 && y <= H;
    }).map((p) => p.teamId))].sort();
    for (const g of scene.ghostLabels) {
      const str = seenLabel(g.at);
      if (g.label.text !== str) g.label.text = str; // "Seen 12m ago" ticks over while the board stays put
    }
    const key = ids.join('\n');
    if (key !== scene.shown) {
      scene.shown = key;
      scene.onShown?.(ids);
    }
  };
};

/** The heroes stand this much lower than they used to (owner, 2026-10-01): the bottom strip is free since room labels went,
 * and the room content was lifted 16 px, so a hero and its name plate no longer cover the enemy or the chest. Feet at y 131:
 * the ring's bottom (140) stays 4 px clear of the bottom wall (144). At 136 it lay against the wall (owner 2026-11-16: "its
 * circle is against the bottom wall"). */
const HERO_DROP = 21;

/** Drag to pan, wheel to zoom, pinch on touch. */
function installPanZoom(app: Application, world: Container) {
  const canvas = app.canvas;
  const pointers = new Map<number, { x: number; y: number }>();
  let last: { x: number; y: number } | null = null;
  let lastDist = 0;
  let moved = false;
  canvas.style.touchAction = 'none';
  const zoomAt = (factor: number, cx: number, cy: number) => {
    const s = Math.min(3, Math.max(0.15, world.scale.x * factor));
    const wx = (cx - world.position.x) / world.scale.x;
    const wy = (cy - world.position.y) / world.scale.y;
    world.scale.set(s);
    world.position.set(cx - wx * s, cy - wy * s);
  };
  canvas.addEventListener('pointerdown', (e) => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.setPointerCapture(e.pointerId);
    last = { x: e.clientX, y: e.clientY };
    moved = false;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const dist = Math.hypot(a!.x - b!.x, a!.y - b!.y);
      const rect = canvas.getBoundingClientRect();
      if (lastDist) zoomAt(dist / lastDist, (a!.x + b!.x) / 2 - rect.left, (a!.y + b!.y) / 2 - rect.top);
      lastDist = dist;
      moved = true;
    } else if (last) {
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      world.position.x += dx;
      world.position.y += dy;
      last = { x: e.clientX, y: e.clientY };
    }
  });
  const up = (e: PointerEvent) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastDist = 0;
    if (pointers.size === 0) last = null;
    if (moved) app.stage.eventMode = 'none'; // a drag must not count as a tap on a cell
    setTimeout(() => (app.stage.eventMode = 'auto'), 0);
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.1 : 0.9, e.clientX - rect.left, e.clientY - rect.top);
    },
    { passive: false },
  );
}

export type { RoomView };
