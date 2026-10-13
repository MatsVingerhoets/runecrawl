// Dev capture helper (owner 2026-10-04): log in, run JS in the SAME tab (hover/focus/aiming states), screenshot it via the
// headless browser's DevTools port — daedalus-browse shot without a route opened a fresh logged-out tab.
// usage: node scripts/cdp-shot.mjs <out.png> <width> <height> <loginUrl> <js-after-load>
import fs from 'node:fs';
const [out, W, H, login, js] = process.argv.slice(2);
const CDP = 'http://172.23.0.3:9222';
// a fresh tab each run (a reused tab can be frozen by an earlier reload); old ones are closed
for (const t of await (await fetch(`${CDP}/json`)).json()) await fetch(`${CDP}/json/close/${t.id}`);
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
setTimeout(() => { console.error('cdp-shot: timed out'); process.exit(1); }, 60000).unref();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Network.enable');
await send('Network.setCacheDisabled', { cacheDisabled: true }); // a rebuilt atlas / sprite must show, not the cached one (doorway-west-01)
await send('Emulation.setDeviceMetricsOverride', { width: +W, height: +H, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: login });
await sleep(6000);
const res = await send('Runtime.evaluate', { expression: js, returnByValue: true, awaitPromise: true });
console.log('eval:', JSON.stringify(res.result?.result?.value ?? res.result));
await sleep(500);
const shot = await send('Page.captureScreenshot', { format: 'png' });
fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
console.log('saved', out);
ws.close();
