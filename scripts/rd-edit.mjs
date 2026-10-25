// usage: node scripts/rd-edit.mjs <tool_id> <in.png> <out.png> [json fields] — RD canvas edit tools (k_centroid_downscale,
// palette_converter, …); the key from RETRO_DIFFUSION_API_KEY; "@file" field values are inlined as base64.
import fs from 'node:fs';
const [tool, input, out, extra] = process.argv.slice(2);
const body = { input_image: fs.readFileSync(input).toString('base64'), ...JSON.parse(extra ?? '{}') };
for (const k of Object.keys(body)) if (typeof body[k] === 'string' && body[k].startsWith('@')) body[k] = fs.readFileSync(body[k].slice(1)).toString('base64');
const r = await fetch(`https://api.retrodiffusion.ai/v2/edit/tools/${tool}`, { method: 'POST', headers: { 'X-RD-Token': process.env.RETRO_DIFFUSION_API_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const j = await r.json();
fs.writeFileSync(`${out}.response.json`, JSON.stringify(j)); // always keep the raw answer: a paid result must never be lost to an unexpected field name
const img = (j.base64_images ?? j.output_images ?? [])[0] ?? j.base64_image ?? j.image ?? j.output_image;
if (img) { fs.writeFileSync(out, Buffer.from(img, 'base64')); console.log('saved', out); }
else if (j.output_urls?.[0]) { fs.writeFileSync(out, Buffer.from(await (await fetch(j.output_urls[0])).arrayBuffer())); console.log('saved', out, '(from output_urls)'); } // image_edit answers with hosted URLs
for (const k of Object.keys(j)) if (typeof j[k] === 'string' && j[k].length > 400) j[k] = `<${j[k].length} chars>`; delete j.base64_images; console.log(r.status, JSON.stringify(j).slice(0, 400));
