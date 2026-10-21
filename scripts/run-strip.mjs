// anim-03-hero-run dev capture (2026-10-21): on /preview?scene=walk, tap the first neighbouring room, freeze the run at a few
// points (the board's ticker stopped, the run's clock set back) and stitch the captures into one strip at 2× zoom.
// usage: [START='js: a promise that starts a run and resolves to its team id'] node scripts/run-strip.mjs <out.png> [room-to-tap] [fractions]
// (default START: tap a neighbouring room of the own team, 'me'; e.g. START drives window.__walk.rival / move / clear)
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { PNG } from 'pngjs';
const out = process.argv[2], target = process.argv[3] || '', fracs = (process.argv[4] || '0,0.25,0.5,0.75,1').split(',').map(Number);
const host = execSync('getent ahosts browser').toString().split(/\s+/)[0];
const CDP = `http://${host}:9222`;
for (const t of await (await fetch(`${CDP}/json`)).json()) await fetch(`${CDP}/json/close/${t.id}`);
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
const ev = async (expression) => (await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })).result?.result?.value;
await new Promise((r) => (ws.onopen = r));
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
send('Page.navigate', { url: 'http://workspace:5173/preview?scene=walk' });
const t0 = Date.now(); while (Date.now() - t0 < 12000) { await ev('1'); await new Promise((r) => setTimeout(r, 250)); }
const start = process.env.START || `new Promise((r) => { const s = window.__rc.scene, here = s.lastSpot.get('me')?.room;
  const c = [...s.cells].find(([id, v]) => v.cursor === 'pointer' && id !== here && (!${JSON.stringify(target)} || id === ${JSON.stringify(target)}));
  c[1].c.emit('pointertap', {}); setTimeout(() => r('me'), 300); })`;
const tap = await ev(`new Promise((r) => { const s = window.__rc.scene; setTimeout(() => r('timeout'), 8000);
  Promise.resolve(${start}).then((team) => { const run = s.runs.get(team); if (!run) return r({ team, note: 'no run', runs: [...s.runs.keys()] });
    window.__run = run; window.__rc.app.ticker.stop();
    const xs = run.path.map((p) => p.x), ys = run.path.map((p) => p.y), w = window.__rc.world;
    const scr = window.__rc.app.screen, box = window.__rc.app.canvas.getBoundingClientRect();
    w.scale.set(2); w.position.set(Math.round(scr.width / 2 - (Math.min(...xs) + Math.max(...xs))), Math.round(scr.height / 2 - (Math.min(...ys) + Math.max(...ys)) + 30));
    r({ team, to: run.to, dir: run.dir, ms: Math.round(run.ms), cx: box.left + box.width / 2, cy: box.top + box.height / 2 }); }); })`);
if (!tap?.cx) { console.log('no run', tap); process.exit(1); }
console.log('tap', tap);
const shots = [];
for (const f of fracs) {
  await ev(`(() => { const run = window.__run, app = window.__rc.app; run.start = performance.now() - ${f} * run.ms; app.ticker.update(); app.render(); return 1; })()`);
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.round(tap.cx - 300), y: Math.round(tap.cy - 210), width: 600, height: 420, scale: 1 } });
  shots.push(PNG.sync.read(Buffer.from(shot.result.data, 'base64')));
}
const W = shots[0].width, H = shots[0].height, strip = new PNG({ width: W * shots.length, height: H });
shots.forEach((s, i) => PNG.bitblt(s, strip, 0, 0, W, H, i * W, 0));
fs.writeFileSync(out, PNG.sync.write(strip));
console.log('saved', out, fracs.join(' '));
process.exit(0);
