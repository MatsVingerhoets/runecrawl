import type { ClaimChoices, ClaimKind } from './claims.js';
import type { LogDrop, TaskDrop } from './taskDrops.js';
import { availableMoves, edgeKey, exits, otherEnd, requirementScore, type MoveOption } from './engine.js';
import { stepDirection, type Direction } from './locate.js';
import { contractById, contractMinutes, liveContractOffer } from './contracts.js';
import { DEFAULT_RULES, type DungeonTier, type EventRules, type RelicId, type TierReward } from './rules.js';
import { anvilUsesLeft } from './anvil.js';
import { jokerUsesLeft } from './joker.js';
import { portalAwake, portalDestinations } from './portals.js';
import { chestLooted, mimicDetected, mimicLured, mimicRevealed, mimicTask } from './mimic.js';
import { vaultLooted } from './vault.js';
import { shrineUsed } from './shrine.js';
import { altarUsesLeft } from './altar.js';
import { caById } from './ca.js';
import { effectiveTask, modifierSummary } from './modifiers.js';
import { activeEffects, type ActiveEffect } from './effects.js';
import { caBonusState, type CaBonusState } from './caBonus.js';
import { cryptRelic, seerRing } from './crypt.js';
import type { FeedEntry } from './feed.js';
import type { LabyrinthId, Board, DropTask, Footprints, HallRun, Hint, LabyrinthGrid, LabyrinthTheme, PendingReward, Room, RoomId, RoomIntel, Sighting, TeamState } from './types.js';

/**
 * A room as a team is allowed to see it. Never carries chest contents. Fog rooms (visited / next to a visited one)
 * carry everything but contents; intel-only rooms (sys-06) carry exactly what the team learned: `kind` only with
 * `intel.kind`, `task` / `chest` only with `intel.content` (the name too — a task title gives the content away); a bare
 * position (a neighbour of an exits-revealed room) carries neither.
 */
export interface RoomView {
  id: RoomId;
  labyrinth: string;
  /** Absent for a position the team only knows exists. */
  kind?: Room['kind'];
  name: string;
  x: number;
  y: number;
  visited: boolean;
  /** This team completed the room's task (sys-12: Bait Chest targets). */
  completed?: true;
  /** What the team learned about this room beyond the fog (sys-06); absent when nothing. */
  intel?: RoomIntel;
  /** `intel.sides` (Clairvoyance): the sides this unvisited room opens to — its doorways, never the rooms beyond. */
  openings?: Direction[];
  /** Footprints' answer for this room (item-11). */
  footprints?: Footprints;
  /** Passed with a Cloak (item-02): the task was never done, the room never rewards; drawn apart from completed rooms. */
  bypassed?: true;
  /** The task as THIS team faces it (sys-08: modifiers applied). */
  task?: DropTask;
  /** The board's own task when a modifier changed it (so the client can say "3 (was 2)"). */
  taskBase?: DropTask;
  /** The modifiers on this room for this team: source item + delta each (never another team's). */
  taskModifiers?: { source: string; delta: number }[];
  /** `emptied`: by THIS team (owner 2026-10-17: every team its own chest). `mimic`: only once this team found it (room-types-04) — its fight, what it pays, and the progress while the team fights it. */
  /** room-types-07: a Bait Chest — `mine`: this team left it here; `task` / `progress`: the team is fighting a rival's bait here. */
  bait?: { mine?: true; known?: true; task?: DropTask; progress?: Record<string, number> };
  chest?: { emptied: boolean; mimic?: { task: DropTask; items: number; lured?: true; steal?: number; progress?: Record<string, number> } };
  /** The room's optional Combat Achievement (ca-04): like a task, only for visited rooms or `intel.content`. */
  caBonus?: { caId: string; state: CaBonusState; reward: TierReward };
  /** A crypt's task (crypt-04): like a task, only for visited rooms or `intel.content`. */
  crypt?: { task: DropTask; relic?: RelicId };
  /**
   * A Hall of Champions (ca-06), same visibility as `crypt`: its three difficulties with their prizes — never the CA, which
   * is drawn when the team picks — and this team's run there (`run.caId` once drawn; `run.until` is server time).
   */
  hall?: { slots: { tier: DungeonTier; reward: TierReward }[]; minutes: number; run?: HallRun };
  /** A Smith's Anvil (room-types-08), same visibility as `crypt`: the forges this team has left here. */
  anvil?: { usesLeft: number };
  /** room-types-09: swaps this team has left in this Joker's Room. */
  joker?: { usesLeft: number };
  /** room-types-15: an Ancient Portal and whether this team has woken it. */
  ancientPortal?: { awake: boolean };
  /** portal-links-01: this is the partner of the portal the team stands on, shown as a shadowy preview (kind only). */
  portalGlimpse?: boolean;
  /** An Ancient Portal's pair (0, 1, …) once its kind is known: each pair has its own swirl colour (owner 2026-11-02). */
  portalPair?: number;
  /** room-types-11: whether this team has emptied this Sealed Vault. */
  vault?: { looted: boolean };
  /** room-types-14: offerings this team has left here and what each rarity buys (from the rules). */
  altar?: { usesLeft: number; offerings: EventRules['altar']['offerings'] };
  /** room-types-10: the shrine's trade (from the rules); whether this team woke it, carries a curse, and whether that curse is this shrine's. */
  shrine?: { used: boolean; cursed: boolean; active: boolean; bossDelta: number; reward: EventRules['shrine']['reward'] };
  /** The room holds a portal (art/PORTAL.md): a teleport room (boss-teleport-01). */
  portal?: boolean;
  /** Boss rooms: the hidden exit in the back wall (boss-exit-door) — sealed until this team has beaten the boss. The
   * client plays the 'opening' sequence itself when it sees sealed → open. */
  exitDoor?: 'sealed' | 'open';
}

export interface EdgeView {
  from: RoomId;
  to: RoomId;
  oneWay?: boolean;
  /** A teleport (teleport room → boss room); only sent once the team has been to both ends. */
  teleport?: boolean;
  door?: { key: string; open: boolean };
}

export interface TeamToken {
  teamId: string;
  name: string;
  color: string;
  /** Empty when a rival is out of sight (sys-07). */
  room: RoomId;
  /** Which labyrinth the team is in: a coarse public fact (item-05: the Swap Stone picker lists same-labyrinth rivals only). */
  labyrinth?: LabyrinthId;
  finished: boolean;
  roomsVisited: number;
  /** A Tracking Rune sighting standing in for a hidden rival: `room` is where it was seen, `at` when (sys-07 / item-11). */
  ghost?: { at: string };
  /** layout-03 (owner 2026-10-20), public facts for the team legend and its hover card — never a room, boss or labyrinth:
   * rooms completed across every labyrinth, */
  roomsCompleted?: number;
  /** the members' names (RSN, else display name, else username), */
  members?: string[];
  /** and the team's place at the end boss (the last labyrinth's boss) once it beat it; voided clears do not count. */
  finishPlace?: number;
  /** contract-04: the team is under a Blood Contract (public: the feed announces it) — the legend marks it and a second contract is not offered on it. */
  contracted?: boolean;
}

export interface TeamView {
  /** Labyrinth names + grid size only: entry/boss room ids would reveal unexplored rooms. */
  board: { id: string; name: string; labyrinths: { id: string; name: string; theme?: LabyrinthTheme; grid?: LabyrinthGrid }[] };
  rooms: RoomView[];
  edges: EdgeView[];
  state: {
    currentRoom: RoomId;
    currentRoomDone: boolean;
    progress: Record<string, number>;
    inventory: Record<string, number>;
    /** Units sealed in a Sealed Pouch, per item (sys-13: the own-item picker offers unpouched units only). */
    pouched?: Record<string, number>;
    finished: boolean;
    moves: MoveOption[];
    /** The team state's write counter; sent back with every action so a stale click is refused (sys-16). */
    rev: number;
    /** Armed items waiting for their trigger (Greedy Hands, Scavenger Bag, Mimic Lure), by id; out of the hotbar. */
    armed?: string[];
    /** A started crypt (crypt-04): its room and progress; the team cannot leave until it is done. */
    cryptRun?: { room: RoomId; progress: Record<string, number> } | null;
    /** Relics held (crypt-04: a crypt whose relic the team holds is cleared). */
    relics?: RelicId[];
    /** room-types-15: the awake portals the team can travel to from here (empty unless it stands on an awake portal). */
    portalTargets?: RoomId[];
    /** contract-02: the three tasks a held Blood Contract offers (the same on every refresh); null until asked for. */
    contractOffer?: ContractCard[] | null;
    /** contract-03: the Blood Contract the team is under — its dungeon tasks are frozen until `have` reaches `need`.
     *  `by` (the caster's team id) only with `rules.hostile.revealAttacker`; `lockedRoom` = the room whose task it froze. */
    contract?: { title: string; have: number; need: number; lockedRoom: RoomId | null; by?: string } | null;
  };
  /** Tracking Rune snapshot of the rivals (sys-06 / item-11); absent in fixtures. */
  sightings?: Sighting[];
  /** Compass hints (sys-06 / item-09). */
  hints?: Hint[];
  /** What happened to the team, newest first (sys-11); attached by the server, absent in fixtures. */
  feed?: FeedEntry[];
  /** Reward offers waiting for the team's answer (reward-02); absent in fixtures. */
  pendingRewards?: PendingReward[];
  /** Who cleared each boss, in order (boss-reward-02): public to every team; attached by the server, absent in fixtures. */
  bossStandings?: BossStanding[];
  /** task-card-drop-checklist: the own team's drops that counted towards the current attempt (room task, fight or crypt run), oldest first. */
  taskDrops?: TaskDrop[];
  /** item-log-widget: the own team's latest counted OSRS drops in any room, newest first (the log's Drops tab). */
  logDrops?: LogDrop[];
  /** team-panel-02: the team's persistent / pending effects, data-driven (shared `activeEffects`). */
  activeEffects?: ActiveEffect[];
  /** manual-upload-approval: the team's screenshot claims an admin has not checked yet (they count for nothing until accepted); attached by the server. */
  claims?: PendingClaim[];
  /** manual-upload-approval: what the team may claim with a screenshot right now (`claimChoices`); attached by the server. */
  claimChoices?: ClaimChoices;
  /** manual-upload-approval: the event's passwords for the days around now (the client shows its own day's); attached by the server. */
  passwords?: { day: string; password: string }[];
}

/** A screenshot claim waiting for an admin (manual-upload-approval). */
export interface PendingClaim {
  id: string;
  kind: ClaimKind;
  /** The item, the boss, or the CA id. */
  name: string;
  quantity: number;
  /** The room the team stood in when it was sent. */
  room: RoomId;
  at: string;
}

/** One Blood Contract task as a card: what to do and how long it should take a team. */
export interface ContractCard {
  id: string;
  title: string;
  minutes: number;
}

export interface BossStanding {
  /** The boss room (named here because a team may not have seen it yet: places are public, the room is not). */
  room: RoomId;
  name: string;
  clears: { team: { id: string; name: string; color: string }; place: number; at: string }[];
}

/** Rooms a team knows about: everything visited plus every room adjacent to a visited one. A teleport does not
 * reveal where it leads: the boss room stays blacked out until the team arrives (owner, 2026-09-30). */
export function visibleRooms(board: Board, state: TeamState): Set<RoomId> {
  const seen = new Set<RoomId>(state.visited);
  for (const id of state.visited) for (const e of exits(board, id)) if (!e.teleport) seen.add(otherEnd(e, id));
  return seen;
}

/**
 * Rooms the team knows exist (sys-06): the fog set plus every room with intel plus the neighbours of an exits-revealed
 * room (as bare positions; never across a teleport).
 */
export function knownRooms(board: Board, state: TeamState): Set<RoomId> {
  const known = visibleRooms(board, state);
  for (const s of state.sightings) if (board.rooms[s.room]) known.add(s.room); // a rival was seen standing there (item-11)
  for (const [id, intel] of Object.entries(state.intel)) {
    if (!board.rooms[id] || Object.keys(intel).length === 0) continue;
    known.add(id);
    if (intel.exits) for (const e of exits(board, id)) if (!e.teleport) known.add(otherEnd(e, id));
  }
  return known;
}

/**
 * Fog-of-war projection of the authoritative state. This is the ONLY shape that may leave the server.
 * `revealAll` (admin preview only) exposes every room and edge; chest contents stay hidden even then.
 */
export function buildTeamView(board: Board, state: TeamState, emptiedChests: readonly RoomId[], revealAll = false, rules: Pick<EventRules, 'taskModifiers' | 'hostile' | 'scavengerBag' | 'greedyHands' | 'crypt' | 'ca' | 'anvil' | 'joker' | 'shrine' | 'altar' | 'mimic'> = DEFAULT_RULES): TeamView {
  const fog = revealAll ? new Set<RoomId>(Object.keys(board.rooms)) : visibleRooms(board, state);
  // crypt-02: the Tomb-Seer's Eye adds the ring beyond the fog as kind-only intel (computed, never stored)
  const seen = !revealAll && state.relics.includes('tomb-seers-eye') ? seerRing(board, fog) : new Set<RoomId>();
  // portal-links-01 (owner: "a shadowy preview"): standing on a portal shows its partner as kind-only intel, never stored
  const glimpse = new Set(revealAll ? [] : portalDestinations(board, state).filter((id) => !fog.has(id)));
  const known = revealAll ? fog : new Set([...knownRooms(board, state), ...seen, ...glimpse]);
  const intelOf = (id: RoomId): RoomIntel | undefined => {
    const i = seen.has(id) || glimpse.has(id) ? { kind: true as const, ...state.intel[id] } : state.intel[id];
    return i && Object.keys(i).length > 0 ? i : undefined;
  };
  const rooms: RoomView[] = [...known].map((id) => {
    const r = board.rooms[id]!;
    const intel = intelOf(id);
    const inFog = fog.has(id);
    const content = inFog || !!intel?.content;
    const kindKnown = inFog || !!intel?.kind || !!intel?.content;
    const view: RoomView = { id, labyrinth: r.labyrinth, name: content ? r.name : '', x: r.x, y: r.y, visited: state.visited.includes(id) };
    if (kindKnown) view.kind = r.kind;
    if (intel) view.intel = intel;
    if (!view.visited && state.intel[id]?.sides) {
      // every passage that touches the room, a one-way tunnel that only leads INTO it included (it is an entry all the same)
      const sides = board.edges.filter((e) => e.from === id || e.to === id).flatMap((e) => { const o = board.rooms[otherEnd(e, id)]; return !e.teleport && o && Math.abs(o.x - r.x) + Math.abs(o.y - r.y) === 1 ? [stepDirection(r, o)!] : []; });
      view.openings = (['N', 'E', 'S', 'W'] as const).filter((d) => sides.includes(d));
    }
    if (state.footprints[id]) view.footprints = state.footprints[id];
    if (state.visited.includes(id) && state.completed.includes(id)) view.completed = true;
    if (content && r.task) {
      // sys-08: the task as this team faces it; the board's count and the sources ride along when a modifier applies
      view.task = effectiveTask(r.task, state, id, rules);
      if (view.task !== r.task) {
        view.taskBase = r.task;
        view.taskModifiers = modifierSummary(state, id);
      }
    }
    if (state.bypassed.includes(id)) view.bypassed = true;
    // ca-04: the room's optional CA, wherever its task is visible; earned, open, or missed once the room is cleared
    if (content && r.caBonus) {
      const def = caById(r.caBonus.caId);
      if (def) view.caBonus = { caId: def.id, state: caBonusState(state, id), reward: rules.ca.tierRewards[def.dungeonTier] };
    }
    if (content && r.chest) {
      // owner 2026-10-17: every team its own chest; a mimic shows only once this team found it (never `r.chest.mimic` itself)
      view.chest = { emptied: chestLooted(state, id) || emptiedChests.includes(id) };
      const task = mimicRevealed(state, id) && !view.chest.emptied ? mimicTask(board, id, rules) : null;
      const lured = mimicLured(state, id) && !r.chest.mimic; // room-types-06: the team's lured mimic pays like any mimic, and cannot be stolen from
      if (task) view.chest.mimic = { task, items: rules.mimic.fightItems, ...(lured ? { lured: true as const } : {}), ...(mimicDetected(state, id) && r.chest.mimic ? { steal: rules.mimic.stealItems } : {}), ...(state.encounter?.room === id ? { progress: state.encounter.progress } : {}) };
    }
    if (state.traps.includes(id)) view.bait = { mine: true };
    // owner 2026-10-17: a team the bait caught (and that got away, e.g. by Smoke Bomb) sees the mimic in the room until it beats it
    if (state.intel[id]?.bait && !state.baited.includes(id)) view.bait = { ...view.bait, known: true };
    if (state.encounter?.kind === 'bait' && state.encounter.room === id) view.bait = { ...view.bait, task: state.encounter.task, progress: state.encounter.progress };
    if (content && r.crypt) {
      const relic = cryptRelic(board, r.labyrinth, rules);
      view.crypt = { task: r.crypt.task, ...(relic ? { relic } : {}) };
    }
    if (content && r.hall) {
      const run = state.ca.halls[id];
      view.hall = { slots: r.hall.slots.map((tier) => ({ tier, reward: rules.ca.tierRewards[tier] })), minutes: rules.ca.hall.timeLimitMinutes, ...(run ? { run } : {}) };
    }
    if (content && r.kind === 'anvil') view.anvil = { usesLeft: anvilUsesLeft(state, id, rules) };
    if (content && r.kind === 'altar') view.altar = { usesLeft: altarUsesLeft(state, id, rules), offerings: rules.altar.offerings };
    if (content && r.kind === 'shrine') view.shrine = { used: shrineUsed(state, id), cursed: !!state.shrine, active: state.shrine?.room === id, bossDelta: rules.shrine.bossDelta, reward: rules.shrine.reward };
    if (content && r.kind === 'vault') view.vault = { looted: vaultLooted(state, id) };
    if (content && r.kind === 'ancient-portal') view.ancientPortal = { awake: portalAwake(state, id) };
    if (glimpse.has(id)) view.portalGlimpse = true;
    if (content && r.kind === 'joker') view.joker = { usesLeft: jokerUsesLeft(state, id, rules) };
    if (kindKnown && r.kind === 'teleport') view.portal = true;
    if (kindKnown && r.kind === 'ancient-portal' && r.portalPair !== undefined) view.portalPair = r.portalPair;
    if (inFog && r.kind === 'boss') view.exitDoor = state.completed.includes(id) ? 'open' : 'sealed';
    return view;
  });
  // Only openings of VISITED cells are known (an edge between two merely-adjacent cells would reveal a wall layout) —
  // plus every edge of a room whose exits were revealed (sys-06), plus the Tomb-Seer's passages into its ring.
  const exitsKnown = (id: RoomId) => state.visited.includes(id) || !!state.intel[id]?.exits || !!state.intel[id]?.sides; // `sides`: only the passages to rooms the team knows anyway (`known` is not widened)
  // crypt-02 (owner: option B): the Eye also shows the passage from the fog into each ring room — never a ring room's other exits
  const seerPassage = (e: { from: RoomId; to: RoomId; teleport?: boolean }) => !e.teleport && ((seen.has(e.from) && fog.has(e.to)) || (seen.has(e.to) && fog.has(e.from)));
  const edges: EdgeView[] = board.edges
    .filter((e) => known.has(e.from) && known.has(e.to) && (revealAll || exitsKnown(e.from) || exitsKnown(e.to) || seerPassage(e)))
    .map((e) => {
      const v: EdgeView = { from: e.from, to: e.to };
      if (e.oneWay) v.oneWay = true;
      if (e.teleport) v.teleport = true;
      if (e.door) v.door = { key: e.door.key, open: state.openedDoors.includes(edgeKey(e.from, e.to)) };
      return v;
    });
  return {
    board: { id: board.id, name: board.name, labyrinths: board.labyrinths.map(({ id, name, theme, grid }) => ({ id, name, ...(theme ? { theme } : {}), ...(grid ? { grid } : {}) })) },
    rooms,
    edges,
    state: {
      currentRoom: state.currentRoom,
      currentRoomDone: state.currentRoomDone,
      progress: state.progress,
      inventory: state.inventory,
      pouched: state.pouched,
      finished: state.finished,
      moves: availableMoves(board, state),
      rev: state.rev,
      armed: state.armed.map((a) => a.item),
      cryptRun: state.cryptRun,
      relics: state.relics,
      portalTargets: portalDestinations(board, state),
      contractOffer: (liveContractOffer(state)?.tasks ?? null)?.flatMap((id) => { const t = contractById(id); return t ? [{ id: t.id, title: t.title, minutes: contractMinutes(t) }] : []; }) ?? null,
      contract: state.contract
        ? { title: state.contract.task.title, have: Math.min(requirementScore(state.contract.task.options[0]![0]!, state.contract.progress), state.contract.task.options[0]![0]!.count), need: state.contract.task.options[0]![0]!.count, lockedRoom: state.contract.lockedRoom, ...(rules.hostile.revealAttacker ? { by: state.contract.by } : {}) }
        : null,
    },
    sightings: state.sightings,
    hints: state.hints,
    pendingRewards: state.pendingRewards,
    activeEffects: activeEffects(state, board, rules), // team-panel-02: derived from the own state only
  };
}

