// Dev capture helper (owner 2026-10-04): log in, run JS in the SAME tab (hover/focus/aiming states), screenshot it via the
// headless browser's DevTools port — daedalus-browse shot without a route opened a fresh logged-out tab.
// usage: node scripts/cdp-shot.mjs <out.png> <width> <height> <loginUrl> <js-after-load>
import fs from 'node:fs';
const [out, W, H, login, js] = process.argv.slice(2);
const tabs = await (await fetch('http://172.23.0.3:9222/json')).json();
const tab = tabs.find((t) => t.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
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
