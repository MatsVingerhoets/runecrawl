// Dev capture (2026-10-21): like cdp-cap.mjs, but polls the page with Runtime.evaluate every 250 ms while it loads instead of
// one long sleep (a page left idle stalled the headless browser), and waits for the board (`window.__rc`) when there is one.
// usage: [PRE='js on the app origin first'] [JS='js before the shot'] node scripts/cdp-poll.mjs <url> <out.png> [width] [height]
import fs from 'node:fs';
import { execSync } from 'node:child_process';
const host = execSync('getent ahosts browser').toString().split(/\s+/)[0];
const CDP = `http://${host}:9222`;
const log = (...a) => console.log(new Date().toISOString().slice(17, 23), ...a);
for (const t of await (await fetch(`${CDP}/json`)).json()) await fetch(`${CDP}/json/close/${t.id}`);
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise((r) => (ws.onopen = r));
if (process.env.REDUCED) await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }); // REDUCED=1: the page sees reduced motion
await send('Emulation.setDeviceMetricsOverride', { width: +(process.argv[4] ?? 1280), height: +(process.argv[5] ?? 800), deviceScaleFactor: +(process.env.DSF ?? 1), mobile: !!process.env.MOBILE });
if (process.env.PRE) {
  await send('Page.navigate', { url: new URL('/api/auth/me', process.argv[2]).href });
  await new Promise((r) => setTimeout(r, 1500));
  log('pre', JSON.stringify((await send('Runtime.evaluate', { expression: process.env.PRE, returnByValue: true })).result?.result?.value));
}
send('Page.navigate', { url: process.argv[2] });
const t0 = Date.now(); let board = false;
while (Date.now() - t0 < 12000) { board = !!(await send('Runtime.evaluate', { expression: '!!(window.__rc && window.__rc.app)', returnByValue: true })).result?.result?.value || board; await new Promise((r) => setTimeout(r, 250)); }
log('loaded, board:', board);
if (process.env.JS) log('js', JSON.stringify((await send('Runtime.evaluate', { expression: process.env.JS, returnByValue: true, awaitPromise: true })).result?.result?.value));
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(process.argv[3], Buffer.from(shot.result.data, 'base64'));
log('saved', process.argv[3]);
process.exit(0);
