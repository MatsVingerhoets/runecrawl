// anim-01-chest-open dev capture (2026-10-22): on /preview?scene=walk&room=<chest room>, tap the own room (opens the chest),
// freeze the board's burst at a few ms (ticker stopped, the burst's clock set back), then let the hand-off open the
// found-item modal and freeze its fly-in at a few ms; stitch both rows into one PNG.
// usage: [BURST=rise|pop|beam|flash] node scripts/burst-strip.mjs <out.png> [room] [board ms, e.g. 0,150,300,450,600] [fly ms, e.g. 0,120,240,480]
import fs from 'node:fs';
import { execSync } from 'node:child_process';
import { PNG } from 'pngjs';
const out = process.argv[2], room = process.argv[3] || 'sewers-0-2';
const boardMs = (process.argv[4] || '0,150,300,450,600').split(',').map(Number), flyMs = (process.argv[5] || '0,120,240,480').split(',').map(Number);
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
send('Page.navigate', { url: `http://workspace:5173/preview?scene=walk&room=${room}&burst=${process.env.BURST || 'rise'}` });
const t0 = Date.now(); while (Date.now() - t0 < 12000) { await ev('1'); await new Promise((r) => setTimeout(r, 250)); }
const tap = await ev(`new Promise((r) => { const s = window.__rc.scene; setTimeout(() => r('timeout'), 8000);
  window.__walk.tap();
  const wait = () => { const b = s.burst; if (b && Number.isFinite(b.start)) { window.__rc.app.ticker.stop(); const c = s.chests.get(${JSON.stringify(room)}), w = window.__rc.world;
    const scr = window.__rc.app.screen, box = window.__rc.app.canvas.getBoundingClientRect(); w.scale.set(3); w.position.set(Math.round(scr.width / 4 - 3 * (c.x + c.w / 2)), Math.round(scr.height / 2 - 3 * (c.y + c.h / 2) + 40)); // off-centre: the modal's fly-in has a way to go
    r({ cx: box.left + box.width / 4, cy: box.top + box.height / 2 }); } else setTimeout(wait, 30); }; wait(); })`);
if (!tap?.cx) { console.log('no burst', tap); process.exit(1); }
const crop = async (clip) => PNG.sync.read(Buffer.from((await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) })).result.data, 'base64'));
const row1 = [];
for (const ms of boardMs) {
  const dbg = await ev(`(() => { const s = window.__rc.scene, app = window.__rc.app; s.burst.start = performance.now() - ${ms}; s.burst.handed = true; app.ticker.update(); app.render(); const i = s.burst.icon; return JSON.stringify({ vis: i.visible, x: i.x, y: i.y, sc: i.scale.x, fh: i.texture.frame.height, sw: i.texture.source.width, sh: i.texture.source.height, cl: s.burst.closed.visible, ins: s.burst.inside }); })()`);
  if (process.env.DEBUG) console.log(ms, dbg);
  row1.push(await crop({ x: Math.round(tap.cx - 150), y: Math.round(tap.cy - 210), width: 300, height: 300 }));
}
// the hand-off: back to live time, let the modal open, then freeze its fly-in
await ev(`(() => { const s = window.__rc.scene; s.burst.handed = false; s.burst.start = performance.now() - s.burst.style.handoffMs + 10; window.__rc.app.ticker.start(); return 1; })()`);
await ev(`new Promise((r) => { const wait = () => { const a = document.querySelector('.modal-found .item-showcase')?.getAnimations?.()[0]; if (a) { window.__fly = a; a.pause(); r(1); } else setTimeout(wait, 10); }; wait(); setTimeout(() => r(0), 3000); })`);
const row2 = [];
for (const ms of flyMs) {
  await ev(`(() => { window.__fly.currentTime = ${ms}; return 1; })()`);
  await new Promise((r) => setTimeout(r, 120));
  row2.push(await crop({ x: 240, y: 0, width: 800, height: 800 }));
}
const pad = 8, W = Math.max(row1.length * (300 + pad), row2.length * (400 + pad)), H = 300 + pad + 400;
const o = new PNG({ width: W, height: H });
for (let i = 0; i < W * H; i++) { o.data[i * 4] = 20; o.data[i * 4 + 1] = 17; o.data[i * 4 + 2] = 15; o.data[i * 4 + 3] = 255; }
const blit = (s, dx, dy, k = 1) => { for (let y = 0; y < s.height * k; y++) for (let x = 0; x < s.width * k; x++) { const si = (((y / k) | 0) * s.width + ((x / k) | 0)) * 4, oi = ((dy + ((y) | 0)) * W + dx + x) * 4; if (dy + y >= H || dx + x >= W) continue; for (let c = 0; c < 4; c++) o.data[oi + c] = s.data[si + c]; } };
row1.forEach((s, i) => blit(s, i * (300 + pad), 0));
row2.forEach((s, i) => { const half = new PNG({ width: 400, height: 400 }); for (let y = 0; y < 400; y++) for (let x = 0; x < 400; x++) { const si = (y * 2 * s.width + x * 2) * 4, oi = (y * 400 + x) * 4; for (let c = 0; c < 4; c++) half.data[oi + c] = s.data[si + c]; } blit(half, i * (400 + pad), 300 + pad); });
fs.writeFileSync(out, PNG.sync.write(o));
console.log('saved', out, { board: boardMs, fly: flyMs });
process.exit(0);
