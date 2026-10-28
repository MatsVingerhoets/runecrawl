// usage: node rd.mjs <params.json> [check]  — reads the key from RETRO_DIFFUSION_API_KEY; "@file" values are inlined as base64
import fs from 'node:fs';
const p = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const load = (v) => (typeof v === 'string' && v.startsWith('@') ? fs.readFileSync(v.slice(1)).toString('base64') : v);
for (const k of Object.keys(p)) p[k] = Array.isArray(p[k]) ? p[k].map(load) : load(p[k]);
if (process.argv[3] === 'check') p.check_cost = true;
const r = await fetch('https://api.retrodiffusion.ai/v2/inferences', { method: 'POST', headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
const j = await r.json();
if (process.argv[3] !== 'check') fs.writeFileSync(process.argv[2].replace(/\.json$/, '.res.json'), JSON.stringify({ ...j, base64_images: undefined })); // keep the paid answer (urls, ids)
const imgs = j.base64_images || [];
imgs.forEach((b, i) => { const out = `${process.argv[2].replace(/\.json$/, '')}-${i}.png`; fs.writeFileSync(out, Buffer.from(b, 'base64')); console.log('saved', out); });
delete j.base64_images; console.log(r.status, JSON.stringify(j).slice(0, 600));
