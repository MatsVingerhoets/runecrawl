// usage: node scripts/rd-edit.mjs <tool_id> <in.png> <out.png> [json fields] — RD canvas edit tools (k_centroid_downscale,
// palette_converter, …); the key from RETRO_DIFFUSION_API_KEY; "@file" field values are inlined as base64.
import fs from 'node:fs';
const [tool, input, out, extra] = process.argv.slice(2);
const body = { input_image: fs.readFileSync(input).toString('base64'), ...JSON.parse(extra ?? '{}') };
for (const k of Object.keys(body)) if (typeof body[k] === 'string' && body[k].startsWith('@')) body[k] = fs.readFileSync(body[k].slice(1)).toString('base64');
const r = await fetch(`https://api.retrodiffusion.ai/v2/edit/tools/${tool}`, { method: 'POST', headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const j = await r.json();
const img = (j.base64_images ?? [])[0];
if (img) { fs.writeFileSync(out, Buffer.from(img, 'base64')); console.log('saved', out); }
delete j.base64_images; console.log(r.status, JSON.stringify(j).slice(0, 400));
