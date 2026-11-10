// task-pool-04: an overview page of the Monster Room bosses (owner 2026-11-05: "a page with all the bosses we've done so far
// and all that needs to be done"; "i would like to see their idle animation"). Done = a ROOM_BOSS_ART key, playing its idle in
// its room: the room + floor shadow from scripts/room-shot.ts (the board's own code + sheets, 16 px over the top wall for tall
// bosses), the boss (and a base prop) drawn on top from tiles/bosses.{png,json} at the board's fps; to do = every other Monster Room pool in TASK_POOL, a placeholder
// with its name. Multi-boss rooms (pool ids m…) get their own section: their look is not decided yet.
// Usage: node scripts/room-boss-overview.mjs   → client/public/art/room-boss-overview.html (+ art/boss-overview-<key>-<stamp>.png)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const kit = fs.readFileSync('client/src/game/roomKit.ts', 'utf8');
const artKeys = [...kit.slice(kit.indexOf('export const ROOM_BOSS_ART')).matchAll(/^ {2}([a-z0-9]+): \{ w:/gm)].map((m) => m[1]);
// pools that show another key's art (ROOM_BOSS_POOL_ART: clue rooms → uri, raid rooms → their chest)
const alias = Object.fromEntries([...kit.slice(kit.indexOf('export const ROOM_BOSS_POOL_ART')).split('};')[0].matchAll(/([a-z]+): '([a-z]+)'/g)].map((m) => [m[1], m[2]]));
const pool = fs.readFileSync('shared/src/game/taskPool.ts', 'utf8');
const monster = pool.slice(pool.indexOf('monster: ['), pool.indexOf('crypt: ['));
const pools = new Map(); // key → first task title
for (const m of monster.matchAll(/"title":"([^"]*)","pool":"([^"#]*)#/g)) if (!pools.has(m[2])) pools.set(m[2], m[1]);
// the boss's own name where the pool title names the group (Bandos) or the place
const NAMES = { graardor: 'General Graardor', kq: 'Kalphite Queen', hydra: 'Alchemical Hydra', kbd: 'King Black Dragon' };
const art = (k) => alias[k] ?? k;
const done = [...pools.keys()].filter((k) => artKeys.includes(art(k)));
const name = (k) => NAMES[k] ?? pools.get(k)?.split(':')[0] ?? k;
const rest = (k) => pools.get(k)?.split(':').slice(1).join(':').trim() ?? '';

const dir = 'client/public/art', stamp = Date.now().toString(36); // a new file name per run (owner: cached images)
for (const f of fs.readdirSync(dir)) if (f.startsWith('boss-overview-')) fs.rmSync(`${dir}/${f}`); // the last run's images (kept in art/ itself: Vite stops serving a re-created public subfolder)
const TOP = 16, live = {};
for (const k of done) {
  const json = `/tmp/boss-overview-${k}.json`;
  execFileSync('npx', ['tsx', 'scripts/room-shot.ts', 'task', 'sewers-7-3', `${dir}/boss-overview-${k}-${stamp}.png`, '1', '0'], { env: { ...process.env, ENEMY: `enemy_${art(k)}_f00`, PAD_TOP: String(TOP), BOSS_PARTS: json }, stdio: 'ignore' });
  live[k] = JSON.parse(fs.readFileSync(json, 'utf8'));
  fs.rmSync(json);
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const card = (k, img) => `<figure>${img}<figcaption><b>${esc(name(k))}</b>${img.startsWith('<canvas') ? '' : `<small>${esc(rest(k))}</small>`}</figcaption></figure>`;
const placeholder = '<div class="ph"><svg viewBox="0 0 64 64"><circle cx="32" cy="24" r="12"/><path d="M10 60c0-14 10-22 22-22s22 8 22 22z"/></svg></div>';
const todo = [...pools.keys()].filter((k) => !done.includes(k) && !/^m[a-z]{2}$/.test(k));
const multi = [...pools.keys()].filter((k) => !done.includes(k) && /^m[a-z]{2}$/.test(k));
const html = `<!doctype html><meta charset="utf-8"><title>Room bosses — overview</title>
<style>
body{background:#14100e;color:#e8dcc4;font:14px/1.35 ui-monospace,monospace;margin:24px 32px}
h1{font-size:20px;margin:0 0 4px}h2{font-size:16px;margin:28px 0 10px;color:#d9b36c}p{color:#9c8f7a;margin:0}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:14px}
.done{grid-template-columns:repeat(auto-fill,minmax(250px,1fr))}
figure{margin:0;background:#211a16;border:1px solid #3a2e25;border-radius:6px;padding:8px;text-align:center}
figure canvas{width:100%;image-rendering:pixelated;display:block}
figcaption{margin-top:6px}figcaption b{display:block}figcaption small{display:block;color:#8a7d69;font-size:11px;margin-top:2px}
.ph{aspect-ratio:1;background:#2b231d;border-radius:4px;display:flex;align-items:center;justify-content:center}
.ph svg{width:40%;fill:#4a3d32}
</style>
<h1>Room bosses</h1><p>${done.length} done · ${todo.length} to do · ${multi.length} multi-boss rooms (look not decided yet)</p>
<h2>Done — on the board (${done.length})</h2><div class="grid done">${done.map((k) => card(k, `<canvas data-boss="${k}" width="160" height="${160 + TOP}"></canvas>`)).join('')}</div>
<h2>To do (${todo.length})</h2><div class="grid">${todo.map((k) => card(k, placeholder)).join('')}</div>
<h2>Multi-boss rooms (${multi.length})</h2><div class="grid">${multi.map((k) => card(k, placeholder)).join('')}</div>
<script>
const LIVE = ${JSON.stringify(live)}, TOP = ${TOP}, stamp = '${stamp}';
const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = src; });
(async () => {
  const [sheet, atlas] = await Promise.all([load('../tiles/bosses.png?v=' + stamp), fetch('../tiles/bosses.json?v=' + stamp).then((r) => r.json())]);
  const cards = await Promise.all([...document.querySelectorAll('canvas[data-boss]')].map(async (c) => ({ c, g: c.getContext('2d'), bg: await load('boss-overview-' + c.dataset.boss + '-' + stamp + '.png'), parts: LIVE[c.dataset.boss] })));
  const t0 = performance.now();
  const tick = (now) => {
    for (const { c, g, bg, parts } of cards) {
      g.clearRect(0, 0, c.width, c.height); g.drawImage(bg, 0, 0);
      for (const p of parts) { // the board's loop: frame = elapsed × fps
        const f = atlas.frames[p.frames[Math.floor((Math.max(0, now - t0) / 1000) * p.fps) % p.frames.length]].frame;
        g.drawImage(sheet, f.x, f.y, f.w, f.h, p.x, p.y + TOP, f.w, f.h);
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
</script>
`;
fs.writeFileSync('client/public/art/room-boss-overview.html', html);
console.log(`done ${done.length}, to do ${todo.length}, multi ${multi.length} → client/public/art/room-boss-overview.html`);
