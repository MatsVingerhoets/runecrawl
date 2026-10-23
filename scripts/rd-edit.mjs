// usage: node scripts/rd-edit.mjs <tool_id> <params.json> <out.png> — RD edit tools (k_centroid_downscale is free);
// the key comes from RETRO_DIFFUSION_API_KEY; "@file" values are inlined as base64
import fs from 'node:fs';
const [tool, params, out] = process.argv.slice(2);
const p = JSON.parse(fs.readFileSync(params, 'utf8'));
for (const k of Object.keys(p)) if (typeof p[k] === 'string' && p[k].startsWith('@')) p[k] = fs.readFileSync(p[k].slice(1)).toString('base64');
const r = await fetch(`https://api.retrodiffusion.ai/v2/edit/tools/${tool}`, { method: 'POST', headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
const j = await r.json();
// the image's field differs per tool and API version (2026-10-23: two paid image_edit takes were lost to a missing field):
// take the first long base64 string anywhere in the response; if none, keep the whole response next to `out`
const find = (v) => (typeof v === 'string' && v.length > 200 && /^[A-Za-z0-9+/=]+$/.test(v.slice(0, 200)) ? v : v && typeof v === 'object' ? Object.values(v).map(find).find(Boolean) : undefined);
const b = j.outputImageBase64 ?? j.base64_images?.[0] ?? find(j);
if (b) { fs.writeFileSync(out, Buffer.from(b, 'base64')); console.log('saved', out); }
else { fs.writeFileSync(`${out}.json`, JSON.stringify(j, null, 1)); console.log('NO IMAGE FOUND — response kept in', `${out}.json`, 'keys:', Object.keys(j).join(', ')); }
console.log(r.status, 'cost', j.balance_cost ?? j.balanceCost, 'balance', j.remaining_balance);
