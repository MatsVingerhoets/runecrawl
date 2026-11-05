// task-pool-04: an overview page of the Monster Room bosses (owner 2026-11-05: "a page with all the bosses we've done so far
// and all that needs to be done"). Done = a ROOM_BOSS_ART key, shown in its room (scripts/room-shot.ts, the board's own
// code + sheets, 16 px over the top wall for tall bosses); to do = every other Monster Room pool in TASK_POOL, a placeholder
// with its name. Multi-boss rooms (pool ids m…) get their own section: their look is not decided yet.
// Usage: node scripts/room-boss-overview.mjs   → client/public/art/room-boss-overview.html (+ art/boss-overview-<key>-<stamp>.png)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const kit = fs.readFileSync('client/src/game/roomKit.ts', 'utf8');
const done = [...kit.slice(kit.indexOf('export const ROOM_BOSS_ART')).matchAll(/^ {2}([a-z]+): \{ w:/gm)].map((m) => m[1]);
const pool = fs.readFileSync('shared/src/game/taskPool.ts', 'utf8');
const monster = pool.slice(pool.indexOf('monster: ['), pool.indexOf('crypt: ['));
const pools = new Map(); // key → first task title
for (const m of monster.matchAll(/"title":"([^"]*)","pool":"([^"#]*)#/g)) if (!pools.has(m[2])) pools.set(m[2], m[1]);
// the boss's own name where the pool title names the group (Bandos) or the place
const NAMES = { graardor: 'General Graardor', kq: 'Kalphite Queen', hydra: 'Alchemical Hydra', kbd: 'King Black Dragon' };
const name = (k) => NAMES[k] ?? pools.get(k)?.split(':')[0] ?? k;
const rest = (k) => pools.get(k)?.split(':').slice(1).join(':').trim() ?? '';

const dir = 'client/public/art', stamp = Date.now().toString(36); // a new file name per run (owner: cached images)
for (const f of fs.readdirSync(dir)) if (f.startsWith('boss-overview-')) fs.rmSync(`${dir}/${f}`); // the last run's images (kept in art/ itself: Vite stops serving a re-created public subfolder)
for (const k of done) {
  execFileSync('npx', ['tsx', 'scripts/room-shot.ts', 'task', 'sewers-7-3', `${dir}/boss-overview-${k}-${stamp}.png`, '2', '0'], { env: { ...process.env, ENEMY: `enemy_${k}_f00`, PAD_TOP: '16' }, stdio: 'ignore' });
}
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const card = (k, img) => `<figure>${img}<figcaption><b>${esc(name(k))}</b>${img.startsWith('<img') ? '' : `<small>${esc(rest(k))}</small>`}</figcaption></figure>`;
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
figure img{width:100%;image-rendering:pixelated;display:block}
figcaption{margin-top:6px}figcaption b{display:block}figcaption small{display:block;color:#8a7d69;font-size:11px;margin-top:2px}
.ph{aspect-ratio:1;background:#2b231d;border-radius:4px;display:flex;align-items:center;justify-content:center}
.ph svg{width:40%;fill:#4a3d32}
</style>
<h1>Room bosses</h1><p>${done.length} done · ${todo.length} to do · ${multi.length} multi-boss rooms (look not decided yet)</p>
<h2>Done — on the board (${done.length})</h2><div class="grid done">${done.map((k) => card(k, `<img src="boss-overview-${k}-${stamp}.png" alt="">`)).join('')}</div>
<h2>To do (${todo.length})</h2><div class="grid">${todo.map((k) => card(k, placeholder)).join('')}</div>
<h2>Multi-boss rooms (${multi.length})</h2><div class="grid">${multi.map((k) => card(k, placeholder)).join('')}</div>
`;
fs.writeFileSync('client/public/art/room-boss-overview.html', html);
console.log(`done ${done.length}, to do ${todo.length}, multi ${multi.length} → client/public/art/room-boss-overview.html`);
