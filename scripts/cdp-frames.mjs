// Dev capture helper (item-anim-01): a timed series of cropped screenshots of one page as a contact sheet (2× zoom,
// left → right, top → bottom; full screenshots cropped here — a clipped capture hung), to judge an animation from stills.
// usage: node scripts/cdp-frames.mjs <out.png> <url> <x,y,w,h> [frames=12] [everyMs=300] [cols=6]
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [out, url, clipArg, framesArg = '12', everyArg = '300', colsArg = '6'] = process.argv.slice(2);
const [cx, cy, cw, ch] = clipArg.split(',').map(Number);
const N = +framesArg, every = +everyArg, cols = +colsArg, Z = 2;
const CDP = 'http://172.23.0.3:9222';
for (const t of await (await fetch(`${CDP}/json`)).json()) await fetch(`${CDP}/json/close/${t.id}`);
const tab = await (await fetch(`${CDP}/json/new?about:blank`, { method: 'PUT' })).json();
setTimeout(() => { console.error('cdp-frames: timed out'); process.exit(1); }, 300000).unref();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && pending.has(d.id)) { pending.get(d.id)(d); pending.delete(d.id); } };
await new Promise((r) => (ws.onopen = r));
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(6000);
const rows = Math.ceil(N / cols), sheet = new PNG({ width: cols * (cw * Z + 4), height: rows * (ch * Z + 4) });
for (let f = 0; f < N; f++) {
  const t0 = Date.now();
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  console.error('frame', f, shot.error ?? 'ok');
  const img = PNG.sync.read(Buffer.from(shot.result.data, 'base64'));
  const bx = (f % cols) * (cw * Z + 4), by = Math.floor(f / cols) * (ch * Z + 4);
  for (let y = 0; y < ch * Z; y++) for (let x = 0; x < cw * Z; x++) {
    const si = ((cy + Math.floor(y / Z)) * img.width + cx + Math.floor(x / Z)) * 4, di = ((by + y) * sheet.width + bx + x) * 4;
    for (let c = 0; c < 4; c++) sheet.data[di + c] = img.data[si + c];
  }
  await sleep(Math.max(0, every - (Date.now() - t0)));
}
fs.writeFileSync(out, PNG.sync.write(sheet));
console.log('saved', out);
ws.close();
