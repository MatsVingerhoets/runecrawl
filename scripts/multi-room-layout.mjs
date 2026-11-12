// task-pool-04 (owner 2026-11-11: "lets go with D and check if there are outliers"): where the bosses of every multi room
// stand in the D staging, and how much of each back boss the ones in front of it cover (frame 0, opaque pixels).
// The boss whose staging hides the least stands in front (FRONT px below the room's contact line), the others BACK px above it, pushed apart
// as far as 120 px (ROOM_BOSS_GROUP_W) allows. Bosses without art are left out.
// Usage: node scripts/multi-room-layout.mjs [front=14] [back=12]   → client/public/art/multi-rooms-v1.json + a table
import fs from 'node:fs';
import { PNG } from 'pngjs';
const FRONT = +(process.argv[2] ?? 14), BACK = +(process.argv[3] ?? 12), OVER = 6, GROUP = 120, CX = 80, CY = 80;
const sim = fs.readFileSync('scripts/task-pool-sim.mjs', 'utf8');
const atlas = PNG.sync.read(fs.readFileSync('client/public/tiles/bosses.png'));
const frames = JSON.parse(fs.readFileSync('client/public/tiles/bosses.json', 'utf8')).frames;
// members whose single room already shows another key's sprite: Rex is the Dagannoth Kings' boss, the Wilderness lesser
// bosses share their big sibling's (Callisto, Vet'ion, Venenatis)
const ALIAS = { rex: 'dks', artio: 'bears', calvarion: 'skeletons', spindel: 'spiders' };
const fr = (k) => frames[`enemy_${k}_f00`]?.frame;
const rooms = [...sim.matchAll(/multi(?:Or)?\('([a-z0-9]+#\d+)', \[([^\]]+)\], (['"])(.*?)\3,/g)].map((m) => ({ id: m[1], members: [...new Set(m[2].replace(/['\s]/g, '').split(',').map((k) => ALIAS[k] ?? k))], title: m[4].split(':')[0].slice(0, 60) }));
// a back boss stands BACK px up, but a tall one only as far as keeps its head within TOP px above the room (Hydra, Zulrah)
const TOP = 12, backY = (k) => Math.max(CY - BACK, Math.min(CY, fr(k).h - TOP));
const layout = (keys, f, flip) => {
  const rest = flip ? keys.filter((k) => k !== f).reverse() : keys.filter((k) => k !== f), wf = fr(f).w, out = [];
  if (rest.length === 1) {
    const wb = fr(rest[0]).w, sep = Math.min(GROUP - (wf + wb) / 2, (wf + wb) / 2 - OVER), xf = -(sep + (wf + wb) / 2) / 2 + wf / 2;
    const side = flip ? -1 : 1;
    out.push({ k: rest[0], x: Math.round(CX + side * (xf + sep)), y: backY(rest[0]), back: true }, { k: f, x: Math.round(CX + side * xf), y: CY + FRONT });
  } else {
    rest.forEach((k, i) => { const w = fr(k).w, off = Math.min(GROUP / 2 - w / 2, (wf + w) / 2 - OVER); out.push({ k, x: Math.round(CX + (i ? 1 : -1) * off), y: backY(k), back: true }); });
    out.push({ k: f, x: CX, y: rest.length ? CY + FRONT : CY });
  }
  return out;
};
const opaque = (o, x, y) => { const f = fr(o.k), lx = x - (o.x - Math.floor(f.w / 2)), ly = y - (o.y - f.h); return lx >= 0 && ly >= 0 && lx < f.w && ly < f.h && atlas.data[((f.y + ly) * atlas.width + f.x + lx) * 4 + 3] > 40; };
// each boss's own floor shadow, as the board draws it (ROOM_BOSS_ART[key].shadow in roomKit.ts; false = painted into the art)
const kit = fs.readFileSync('client/src/game/roomKit.ts', 'utf8'), shadows = {};
for (const m of kit.matchAll(/^  ([a-z0-9]+): \{ w: \d+, h: \d+,.*?shadow: (false|\[.*?\]|\{.*?\})/gm)) shadows[m[1]] = new Function('return ' + m[2])();
// rooms where three wide bosses pile into one lump (owner 2026-11-12: shown two of the three; the card lists all): the pair that hides the least
const PAIRS_ONLY = new Set(['myh#1', 'mvx#1', 'mxr#1']);
const out = [];
for (const r of rooms) {
  const keys = r.members.filter(fr), missing = r.members.filter((k) => !fr(k));
  if (!keys.length) { out.push({ ...r, keys, missing, L: [], hidden: 0, of: '', top: 0 }); continue; }
  // every boss tried in front (and the back ones on either side): the staging that hides the least wins
  let best = null;
  const sets = PAIRS_ONLY.has(r.id) && keys.length === 3 ? keys.map((drop) => keys.filter((k) => k !== drop)) : [keys];
  for (const set of sets) for (const f of set) for (const flip of [false, true]) {
    const L = layout(set, f, flip); let worst = 0, of = '';
    L.forEach((o, i) => {
    const f = fr(o.k); let n = 0, hid = 0;
    for (let y = o.y - f.h; y < o.y; y++) for (let x = o.x - Math.floor(f.w / 2); x < o.x + f.w; x++) if (opaque(o, x, y)) { n++; if (L.slice(i + 1).some((p) => opaque(p, x, y))) hid++; }
    if (hid / n > worst) { worst = hid / n; of = o.k; }
    });
    if (!best || worst < best.worst - 0.005) best = { L, worst, of };
  }
  const { L, worst, of } = best;
  out.push({ ...r, keys, missing, L, hidden: Math.round(worst * 100), of, top: Math.min(...L.map((o) => o.y - fr(o.k).h)) });
}
out.sort((a, b) => b.hidden - a.hidden);
fs.writeFileSync('client/public/art/multi-rooms-v1.json', JSON.stringify({ shadows, rooms: out }));
// the board's table: per multi room (pool id before '#') its bosses back to front, each on its floor-contact point of the 160-px cell
const table = out.filter((r) => r.L.length > 1).sort((a, b) => a.id.localeCompare(b.id)).map((r) => `  ${r.id.split('#')[0]}: [${r.L.map((o) => `{ key: '${o.k}', cx: ${o.x}, cy: ${o.y}${o.back ? ', back: true' : ''} }`).join(', ')}],`);
fs.writeFileSync('client/src/game/multiRooms.ts', `// GENERATED by scripts/multi-room-layout.mjs (task-pool-04, owner 2026-11-12: "build D in the room") — do not edit by hand.
// A multi-boss room shows all its bosses: the front one lit and ${FRONT} px below the enemy contact line, the others ${BACK} px
// above it and dimmed, overlapping to stay inside 120 px. Re-run the script after a boss sprite is added or resized.
export interface MultiRoomBoss { /** ROOM_BOSS_ART key */ key: string; /** floor-contact point in the cell */ cx: number; cy: number; /** stands behind: drawn dimmed */ back?: boolean }
export const MULTI_ROOM_LAYOUT: Readonly<Record<string, readonly MultiRoomBoss[]>> = {
${table.join('\n')}
};
/** A multi room with only one boss that has art shows that boss alone, like a single room. */
export const MULTI_ROOM_SINGLE: Readonly<Record<string, string>> = { ${out.filter((r) => r.L.length === 1).map((r) => `${r.id.split('#')[0]}: '${r.L[0].k}'`).join(', ')} };
`);
for (const r of out) console.log(r.id.padEnd(8), `${String(r.hidden).padStart(3)} %`, r.of.padEnd(10), 'top', String(r.top).padStart(4), r.keys.join('+') || '—', r.missing.length ? `NO ART ${r.missing.join('+')}` : '');
