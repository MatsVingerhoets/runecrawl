import type { TeamToken, TeamView } from '@runecrawl/shared';

/** Dev-only fixture for /preview: a fogged 7×7 grid a few moves in. No server needed. */
const t = (title: string, item: string, count = 1) => ({ title, options: [[{ items: [item], count }]] });

export const previewView: TeamView = {
  board: {
    id: 'placeholder-v2',
    name: 'Placeholder dungeon',
    labyrinths: [
      { id: 'sewers', name: 'The Sunken Tombs', theme: 'toa', grid: { cols: 7, rows: 7 } },
      { id: 'catacombs', name: 'The Mossy Chambers', theme: 'cox', grid: { cols: 7, rows: 7 } },
      { id: 'volcano', name: 'The Blood Crypts', theme: 'tob', grid: { cols: 7, rows: 7 } },
    ],
  },
  rooms: [
    { id: 'sewers-0-0', labyrinth: 'sewers', kind: 'start', name: 'Entrance', x: 0, y: 0, visited: true },
    { id: 'sewers-0-1', labyrinth: 'sewers', kind: 'task', name: 'Giant rats: 3 Bones', x: 1, y: 0, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
    { id: 'sewers-1-1', labyrinth: 'sewers', kind: 'task', name: 'Cave slimes: 5 Swamp tar', x: 1, y: 1, visited: true, task: t('Cave slimes: 5 Swamp tar', 'Swamp tar', 5) },
    { id: 'sewers-1-0', labyrinth: 'sewers', kind: 'chest', name: 'Chest', x: 0, y: 1, visited: true, chest: { emptied: false } },
    { id: 'sewers-1-2', labyrinth: 'sewers', kind: 'task', name: 'Hill giants: 2 Big bones', x: 2, y: 1, visited: false, task: t('Hill giants: 2 Big bones', 'Big bones', 2) },
    { id: 'sewers-2-1', labyrinth: 'sewers', kind: 'task', name: 'Zombies: 10 Fishing bait', x: 1, y: 2, visited: false, task: t('Zombies: 10 Fishing bait', 'Fishing bait', 10) },
    { id: 'sewers-0-2', labyrinth: 'sewers', kind: 'task', name: 'Skeletons: 5 Bones', x: 2, y: 0, visited: true, task: t('Skeletons: 5 Bones', 'Bones', 5) },
    // exit cell + boss room known, so /preview also shows the alcove and corridor
    { id: 'sewers-3-6', labyrinth: 'sewers', kind: 'task', name: 'Ghouls: 4 Bones', x: 6, y: 3, visited: true, task: t('Ghouls: 4 Bones', 'Bones', 4) },
    { id: 'sewers-boss', labyrinth: 'sewers', kind: 'boss', name: 'Tombs of Amascut', x: 7, y: 3, visited: false, task: { title: 'Tombs of Amascut: any unique', options: [[{ items: ["Osmumten's fang", 'Lightbearer'], count: 1 }]] } },
  ],
  edges: [
    { from: 'sewers-0-0', to: 'sewers-0-1' },
    { from: 'sewers-0-0', to: 'sewers-1-0' },
    { from: 'sewers-0-1', to: 'sewers-1-1' },
    { from: 'sewers-1-1', to: 'sewers-1-2', oneWay: true }, // one-way east: the marker (marker-kit 1)
    { from: 'sewers-1-1', to: 'sewers-2-1' },
    { from: 'sewers-0-1', to: 'sewers-0-2', door: { key: 'rune:vault', open: false } },
    { from: 'sewers-3-6', to: 'sewers-boss' },
  ],
  state: {
    currentRoom: 'sewers-1-1',
    currentRoomDone: true,
    progress: { 'swamp tar': 5 },
    inventory: { 'rune:vault': 1 },
    finished: false,
    moves: [{ to: 'sewers-0-1' }, { to: 'sewers-1-2' }, { to: 'sewers-2-1' }],
    rev: 0,
  },
};

/**
 * sys-06: the three intel states on the fogged board (`/preview?scene=intel`) — all out of view of the current room
 * (1,1): a chest the team knows the KIND of (4,0), a skeleton room whose CONTENT it knows (3,2), and a room whose
 * EXITS it knows (1,4) with its two neighbours as bare positions (0,4) and (1,5).
 */
export const intelSceneView: TeamView = {
  ...previewView,
  rooms: [
    ...previewView.rooms,
    { id: 'sewers-0-4', labyrinth: 'sewers', kind: 'chest', name: '', x: 4, y: 0, visited: false, intel: { kind: true }, chest: undefined },
    { id: 'sewers-2-3', labyrinth: 'sewers', kind: 'task', name: 'Skeletons: 5 Bones', x: 3, y: 2, visited: false, intel: { kind: true, content: true }, task: t('Skeletons: 5 Bones', 'Bones', 5) },
    { id: 'sewers-4-1', labyrinth: 'sewers', name: '', x: 1, y: 4, visited: false, intel: { exits: true } },
    { id: 'sewers-4-0', labyrinth: 'sewers', name: '', x: 0, y: 4, visited: false },
    { id: 'sewers-5-1', labyrinth: 'sewers', name: '', x: 1, y: 5, visited: false },
  ],
  edges: [
    ...previewView.edges,
    { from: 'sewers-4-1', to: 'sewers-4-0', door: { key: 'rune:vault', open: false } },
    { from: 'sewers-4-1', to: 'sewers-5-1', oneWay: true },
  ],
};

export const previewTeams: TeamToken[] = [
  { teamId: 'me', name: 'Team Mats', color: '#e63946', room: 'sewers-1-1', finished: false, roomsVisited: 4 },
  { teamId: 'other', name: 'Team Green', color: '#2a9d8f', room: 'sewers-0-1', finished: false, roomsVisited: 2 },
  { teamId: 'far', name: 'Team Blue', color: '#457b9d', room: 'sewers-3-6', finished: false, roomsVisited: 30 },
];

/**
 * Content-kit ticket 11: the integration comparison scene — six rooms side by side at gameplay scale
 * (`/preview?scene=content`): empty · entrance · chest · enemy · reward/key · more weathered. Room ids are
 * chosen so their wear hash gives the intended level (clean, clean, worn, clean, worn, weathered).
 */
export const contentSceneView: TeamView = {
  board: { id: 'content-scene', name: 'Content kit scene', labyrinths: [{ id: 'scene', name: 'Content kit — six rooms', theme: 'toa', grid: { cols: 6, rows: 1 } }] },
  rooms: [
    { id: 'scene-empty-5', labyrinth: 'scene', kind: 'task', name: 'Giant rats: 3 Bones', x: 0, y: 0, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) }, // no rat art yet → an empty room with a label
    { id: 'scene-entrance-1', labyrinth: 'scene', kind: 'start', name: 'Entrance', x: 1, y: 0, visited: true },
    { id: 'scene-chest-0', labyrinth: 'scene', kind: 'chest', name: 'Chest', x: 2, y: 0, visited: true, chest: { emptied: false } },
    { id: 'scene-enemy-6', labyrinth: 'scene', kind: 'task', name: 'Skeletons: 5 Bones', x: 3, y: 0, visited: true, task: t('Skeletons: 5 Bones', 'Bones', 5) },
    { id: 'scene-chest-open-2', labyrinth: 'scene', kind: 'chest', name: 'Chest', x: 4, y: 0, visited: true, chest: { emptied: true } },
    { id: 'scene-weathered-2', labyrinth: 'scene', kind: 'task', name: 'Ghouls: 4 Bones', x: 5, y: 0, visited: true, task: t('Ghouls: 4 Bones', 'Bones', 4) },
    { id: 'scene-boss', labyrinth: 'scene', kind: 'boss', name: 'Tombs of Amascut', x: 6, y: 0, visited: false, task: { title: 'Tombs of Amascut: any unique', options: [[{ items: ["Osmumten's fang"], count: 1 }]] } },
  ],
  edges: [
    { from: 'scene-empty-5', to: 'scene-entrance-1' },
    { from: 'scene-entrance-1', to: 'scene-chest-0' },
    { from: 'scene-chest-0', to: 'scene-enemy-6', door: { key: 'rune:vault', open: false } },
    { from: 'scene-enemy-6', to: 'scene-chest-open-2' },
    { from: 'scene-chest-open-2', to: 'scene-weathered-2', door: { key: 'rune:vault', open: true } }, // an opened barrier
    { from: 'scene-weathered-2', to: 'scene-boss' },
  ],
  state: { currentRoom: 'scene-boss', currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 }, // current room = the alcove, so no frame or token covers the six rooms
};
export const contentSceneTeams: TeamToken[] = [];

/** crypt-06 (owner 2026-10-18: "give me the animation live"): `/preview?scene=special` — the special rooms in a row, the crypt
 *  in the middle with its breathing light as the current room (the camera centres on it; no hero token, no modal). */
export const specialSceneView: TeamView = {
  board: { id: 'special-scene', name: 'Special rooms scene', labyrinths: [{ id: 'sp', name: 'Special rooms', theme: 'toa', grid: { cols: 5, rows: 2 } }] },
  rooms: [
    { id: 'sp-shrine', labyrinth: 'sp', kind: 'shrine', name: 'Cursed Shrine', x: 0, y: 0, visited: true },
    { id: 'sp-vault', labyrinth: 'sp', kind: 'vault', name: 'Vault', x: 1, y: 0, visited: true },
    { id: 'sp-crypt', labyrinth: 'sp', kind: 'crypt', name: 'Crypt', x: 2, y: 0, visited: true },
    { id: 'sp-hall', labyrinth: 'sp', kind: 'hall', name: 'Hall of Champions', x: 3, y: 0, visited: true },
    { id: 'sp-altar', labyrinth: 'sp', kind: 'altar', name: 'Blood Altar', x: 4, y: 0, visited: true },
    // room-ambient-light: the second row, so every lit room type plays live
    { id: 'sp-anvil', labyrinth: 'sp', kind: 'anvil', name: "Smith's Anvil", x: 0, y: 1, visited: true },
    { id: 'sp-joker', labyrinth: 'sp', kind: 'joker', name: "Joker's Room", x: 1, y: 1, visited: true },
    { id: 'sp-portal-a', labyrinth: 'sp', kind: 'ancient-portal', name: 'Ancient Portal', x: 2, y: 1, visited: true, portalPair: 0 },
    { id: 'sp-portal-b', labyrinth: 'sp', kind: 'ancient-portal', name: 'Ancient Portal', x: 3, y: 1, visited: true, portalPair: 1 },
  ],
  edges: [
    { from: 'sp-shrine', to: 'sp-vault' },
    { from: 'sp-vault', to: 'sp-crypt', door: { key: 'rune:bone', open: true } },
    { from: 'sp-crypt', to: 'sp-hall' },
    { from: 'sp-hall', to: 'sp-altar' },
    { from: 'sp-shrine', to: 'sp-anvil' },
    { from: 'sp-anvil', to: 'sp-joker' },
    { from: 'sp-joker', to: 'sp-portal-a' },
    { from: 'sp-portal-a', to: 'sp-portal-b' },
  ],
  state: { currentRoom: 'sp-crypt', currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
};

/** The barrier scene's cross: five plain rooms around the middle one, the boss alcove as the current room so no hero or frame covers them. */
const crossSceneView: TeamView = {
  board: { id: 'doorway-scene', name: 'Doorway scene', labyrinths: [{ id: 'dw', name: 'Cross', theme: 'toa', grid: { cols: 3, rows: 3 } }] },
  rooms: [
    { id: 'dw-n', labyrinth: 'dw', kind: 'task', name: 'Giant rats: 3 Bones', x: 1, y: 0, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) }, // no rat art → empty rooms
    { id: 'dw-3', labyrinth: 'dw', kind: 'task', name: 'Giant rats: 3 Bones', x: 0, y: 1, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
    { id: 'dw-4', labyrinth: 'dw', kind: 'task', name: 'Giant rats: 3 Bones', x: 1, y: 1, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) }, // the middle room
    { id: 'dw-1', labyrinth: 'dw', kind: 'task', name: 'Giant rats: 3 Bones', x: 2, y: 1, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
    { id: 'dw-s', labyrinth: 'dw', kind: 'task', name: 'Giant rats: 3 Bones', x: 1, y: 2, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
    { id: 'dw-boss', labyrinth: 'dw', kind: 'boss', name: 'Tombs of Amascut', x: 3, y: 1, visited: false, task: { title: 'Tombs of Amascut: any unique', options: [[{ items: ["Osmumten's fang"], count: 1 }]] } },
  ],
  edges: [
    { from: 'dw-n', to: 'dw-4' },
    { from: 'dw-3', to: 'dw-4' },
    { from: 'dw-4', to: 'dw-1' },
    { from: 'dw-4', to: 'dw-s' },
    { from: 'dw-1', to: 'dw-boss' },
  ],
  state: { currentRoom: 'dw-boss', currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
};

/** Barrier scene (barrier-01): the cross with all four corridors locked, so the master shows on every side of the middle room (`/preview?scene=barrier`). */
export const barrierSceneView: TeamView = {
  ...crossSceneView,
  board: { id: 'barrier-scene', name: 'Barrier scene', labyrinths: [{ id: 'dw', name: 'Barriers — all four sides locked', theme: 'toa', grid: { cols: 3, rows: 3 } }] },
  edges: crossSceneView.edges.map((e) => (e.from === 'dw-n' || e.from === 'dw-3' || e.to === 'dw-1' || e.to === 'dw-s' ? { ...e, door: { key: 'rune:vault', open: false } } : e)),
};

/** `/preview?scene=intel` (sys-07): Team Green is a live rival next door; Team Blue is a Tracking Rune ghost in the scouted skeleton room, seen 12 minutes ago. */
export const intelSceneTeams: TeamToken[] = [
  previewTeams[0]!,
  previewTeams[1]!,
  { ...previewTeams[2]!, room: 'sewers-2-3', ghost: { at: new Date(Date.now() - 12 * 60_000).toISOString() } },
];

/**
 * Fog-of-war demo scenes (art/FOG-OF-WAR.md v2, test scenarios): `/preview?scene=fog-a|c|d` (B and E — moves and
 * transitions — come with fog-of-war-04).
 * B a scripted walk (`fog-b<step>`; `/preview?scene=fog-b` advances one step every few seconds): every move turns
 *   hidden neighbours into veiled ones, the room entered clears, rooms left behind go back under the mist.
 * A current room with four known neighbours (veiled) and known rooms two steps out (hidden by clouds) ·
 * C large hidden region: current in a corner, two neighbours veiled ·
 * D a discovered path whose earlier room has a known neighbour off the path: that corridor runs from a discovered
 *   room into a hidden room and must vanish into the clouds.
 */
export function fogSceneView(scene: string): TeamView {
  const lab = { id: 'fog', name: 'Fog of war — scene ' + scene.toUpperCase(), theme: 'toa' as const, grid: { cols: 7, rows: 7 } };
  const room = (x: number, y: number, visited: boolean, kind: 'start' | 'task' | 'chest' = 'task', name = `Room ${x},${y}`) => ({ id: `fog-${x}-${y}`, labyrinth: 'fog', kind, name, x, y, visited, ...(kind === 'task' ? { task: t(name, 'Bones', 1) } : kind === 'chest' ? { chest: { emptied: false } } : {}) });
  const edge = (a: [number, number], b: [number, number]) => ({ from: `fog-${a[0]}-${a[1]}`, to: `fog-${b[0]}-${b[1]}` });
  const scenes: Record<string, { rooms: ReturnType<typeof room>[]; edges: ReturnType<typeof edge>[]; current: string }> = {
    a: {
      rooms: [room(3, 3, true, 'start', 'Entrance'), room(3, 2, false, 'task', 'Skeletons: 5 Bones'), room(4, 3, false, 'chest', 'Chest'), room(3, 4, false), room(2, 3, false), room(3, 1, false), room(5, 3, false)],
      edges: [edge([3, 3], [3, 2]), edge([3, 3], [4, 3]), edge([3, 3], [3, 4]), edge([3, 3], [2, 3])],
      current: 'fog-3-3',
    },
    c: { rooms: [room(0, 0, true, 'start', 'Entrance'), room(1, 0, false), room(0, 1, false)], edges: [edge([0, 0], [1, 0]), edge([0, 0], [0, 1])], current: 'fog-0-0' },
    d: {
      rooms: [room(0, 3, true, 'start', 'Entrance'), room(1, 3, true), room(2, 3, true), room(3, 3, false, 'task', 'Skeletons: 5 Bones'), room(1, 2, false, 'chest', 'Chest')],
      edges: [edge([0, 3], [1, 3]), edge([1, 3], [2, 3]), edge([2, 3], [3, 3]), edge([1, 3], [1, 2])],
      current: 'fog-2-3',
    },
  };
  if (scene.startsWith('b')) scenes.b = walkScene(Number(scene.slice(1)) || 0, room, edge);
  const sc = scenes[scene.startsWith('b') ? 'b' : scene] ?? scenes.a!;
  return {
    board: { id: 'fog-scene', name: 'Fog of war scenes', labyrinths: [lab] },
    rooms: [...sc.rooms, { id: 'fog-boss', labyrinth: 'fog', kind: 'boss', name: 'Tombs of Amascut', x: 7, y: 3, visited: false, task: { title: 'Tombs of Amascut: any unique', options: [[{ items: ["Osmumten's fang"], count: 1 }]] } }],
    edges: sc.edges,
    state: { currentRoom: sc.current, currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
  };
}

/** The fog-b walk: step N = the team has walked the first N + 1 rooms of WALK; the client knows the rooms next to visited ones. */
const WALK: [number, number][] = [[1, 5], [2, 5], [3, 5], [3, 4], [4, 4], [4, 3], [4, 2], [5, 2], [5, 1]];
export const FOG_WALK_STEPS = WALK.length;
function walkScene<R, E>(step: number, room: (x: number, y: number, visited: boolean, kind?: 'start' | 'task' | 'chest', name?: string) => R & { id: string }, edge: (a: [number, number], b: [number, number]) => E) {
  const n = ((step % WALK.length) + WALK.length) % WALK.length;
  const path = WALK.slice(0, n + 1);
  const key = (p: [number, number]) => `${p[0]},${p[1]}`;
  const onPath = new Set(WALK.map(key));
  const rooms = new Map<string, R & { id: string }>();
  const edges: E[] = [];
  path.forEach((p, i) => {
    rooms.set(key(p), room(p[0], p[1], true, i === 0 ? 'start' : 'task', i === 0 ? 'Entrance' : undefined));
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q: [number, number] = [p[0] + dx, p[1] + dy];
      if (q[0] < 0 || q[1] < 0 || q[0] > 6 || q[1] > 6) continue;
      const next = WALK[WALK.findIndex((w) => key(w) === key(p)) + 1];
      const isNext = next && key(next) === key(q);
      if (!isNext && onPath.has(key(q))) continue; // the path's own rooms are linked only in walking order
      if (!isNext && (p[0] + p[1] + dx * 3 + dy) % 3 === 0) continue; // not every wall has a door
      if (!rooms.has(key(q))) rooms.set(key(q), room(q[0], q[1], false, (q[0] * 7 + q[1]) % 5 === 0 ? 'chest' : 'task'));
      edges.push(edge(p, q));
    }
  });
  const cur = path[path.length - 1]!;
  return { rooms: [...rooms.values()], edges, current: `fog-${cur[0]}-${cur[1]}` };
}

/**
 * Portal kit (art/PORTAL.md): the portal at gameplay scale in three dungeon styles (`/preview?scene=portal`, portal-02)
 * — the ToA kit room and two stand-ins tinted to the CoX (moss) and ToB (crimson) themes. Each labyrinth: a room with a
 * token, the portal room in the middle, the entrance. All rooms discovered (no current room), so no veil or frame
 * covers them. portal-links-01 (owner 2026-11-02, "each pair gets a color"): then the board's two Ancient Portal pairs,
 * its own colour and the second one, in a row below.
 */
const portalLab = (id: string, name: string, theme: 'toa' | 'cox' | 'tob') => ({ id, name, theme, grid: { cols: 3, rows: 2 } });
const portalRooms = (lab: string) => [
  { id: `${lab}-a-5`, labyrinth: lab, kind: 'task' as const, name: 'Giant rats: 3 Bones', x: 0, y: 0, visited: true, task: t('Giant rats: 3 Bones', 'Bones', 3) },
  { id: `${lab}-portal-1`, labyrinth: lab, kind: 'task' as const, name: 'Portal', x: 1, y: 0, visited: true, portal: true },
  { id: `${lab}-b-5`, labyrinth: lab, kind: 'start' as const, name: 'Entrance', x: 2, y: 0, visited: true },
  ...[0, 1].map((pair) => ({ id: `${lab}-ancient-${pair}`, labyrinth: lab, kind: 'ancient-portal' as const, name: 'Ancient Portal', x: pair, y: 1, visited: true, ancientPortal: { awake: true }, portalPair: pair })),
];
export const portalSceneView: TeamView = {
  board: { id: 'portal-scene', name: 'Portal scene', labyrinths: [portalLab('pa', 'Portal — ToA', 'toa'), portalLab('pb', 'Portal — CoX stand-in', 'cox'), portalLab('pc', 'Portal — ToB stand-in', 'tob')] },
  rooms: ['pa', 'pb', 'pc'].flatMap(portalRooms),
  edges: ['pa', 'pb', 'pc'].flatMap((l) => [{ from: `${l}-a-5`, to: `${l}-portal-1` }, { from: `${l}-portal-1`, to: `${l}-b-5` }, { from: `${l}-a-5`, to: `${l}-ancient-0` }, { from: `${l}-ancient-0`, to: `${l}-ancient-1` }]),
  state: { currentRoom: 'none', currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
};
export const portalSceneTeams: TeamToken[] = ['pa', 'pb', 'pc'].map((l, i) => ({ teamId: `t${i}`, name: 'Team Mats', color: '#e63946', room: `${l}-a-5`, finished: false, roomsVisited: 3 }));

/**
 * Boss exit door (boss-exit-door): `/preview?scene=boss-door` — two ToA boss rooms, the left one's door sealed, the
 * right one's open (the boss beaten), for judging the two end states before any animation.
 */
const doorLab = (id: string, name: string, theme: 'toa' | 'tob' | 'cox' = 'toa') => ({ id, name, theme, grid: { cols: 1, rows: 1 } });
const doorRooms = (lab: string, exitDoor: 'sealed' | 'open') => [
  { id: `${lab}-0-0`, labyrinth: lab, kind: 'start' as const, name: 'Entrance', x: 0, y: 0, visited: true },
  { id: `${lab}-boss`, labyrinth: lab, kind: 'boss' as const, name: 'Tombs of Amascut', x: 1, y: 0, visited: true, exitDoor, task: t('Tombs of Amascut: any unique', "Osmumten's fang") },
];
/** `theme`: which end boss stands there (dev `&theme=tob|cox` — each boss's own defeat). */
export const bossDoorSceneView = (right: 'sealed' | 'open' = 'open', theme: 'toa' | 'tob' | 'cox' = 'toa'): TeamView => ({
  board: { id: 'door-scene', name: 'Door scene', labyrinths: [doorLab('da', 'Sealed', theme), doorLab('db', right === 'open' ? 'Opens' : 'Opens…', theme)] },
  rooms: [...doorRooms('da', 'sealed'), ...doorRooms('db', right)],
  edges: [],
  state: { currentRoom: 'none', currentRoomDone: false, progress: {}, inventory: {}, finished: false, moves: [], rev: 0 },
});
