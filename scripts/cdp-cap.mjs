// Dev capture (2026-10-20): like cdp-shot.mjs but without the cache-disabled Network domain, which stalled captures of
// the play layout; DSF=0.67 renders a 1920 × 950 layout as a smaller image (the headless browser stalls on 1920 at 1×).
// usage: [DSF=0.67] [JS='…run before the shot'] node scripts/cdp-cap.mjs <url> <width> <height> <out.png>
import fs from 'node:fs';
const CDP = 'http://172.23.0.3:9222';
for (const t of await (await fetch(`${CDP}/json`)).json()) await fetch(`${CDP}/json/close/${t.id}`);
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
setTimeout(() => { console.error('timed out'); process.exit(1); }, 90000).unref();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise((r) => (ws.onopen = r));
await send('Emulation.setDeviceMetricsOverride', { width: +process.argv[3], height: +process.argv[4], deviceScaleFactor: +(process.env.DSF ?? 1), mobile: false });
await send('Page.navigate', { url: process.argv[2] });
await new Promise((r) => setTimeout(r, 9000));
if (process.env.JS) console.log('eval:', JSON.stringify((await send('Runtime.evaluate', { expression: process.env.JS, returnByValue: true, awaitPromise: true })).result?.result?.value));
console.log('capturing');
await send('Page.enable'); await send('Page.bringToFront');
const shot = await send('Page.captureScreenshot', { format: 'png' }); if (!shot.result) { console.log(JSON.stringify(shot.error)); process.exit(1); }
fs.writeFileSync(process.argv[5], Buffer.from(shot.result.data, 'base64'));
console.log('saved');
process.exit(0);
