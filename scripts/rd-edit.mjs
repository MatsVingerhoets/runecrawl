// usage: node scripts/rd-edit.mjs <tool_id> <params.json> <out.png> — RD edit tools (k_centroid_downscale is free);
// the key comes from RETRO_DIFFUSION_API_KEY; "@file" values are inlined as base64
import fs from 'node:fs';
const [tool, params, out] = process.argv.slice(2);
const p = JSON.parse(fs.readFileSync(params, 'utf8'));
for (const k of Object.keys(p)) if (typeof p[k] === 'string' && p[k].startsWith('@')) p[k] = fs.readFileSync(p[k].slice(1)).toString('base64');
const r = await fetch(`https://api.retrodiffusion.ai/v2/edit/tools/${tool}`, { method: 'POST', headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(p) });
const j = await r.json();
const b = j.outputImageBase64 ?? j.base64_images?.[0];
if (b) { fs.writeFileSync(out, Buffer.from(b, 'base64')); console.log('saved', out); }
console.log(r.status, 'cost', j.balance_cost ?? j.balanceCost, 'balance', j.remaining_balance);
