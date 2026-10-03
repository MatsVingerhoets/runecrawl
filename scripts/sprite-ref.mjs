// Sprite pipeline (was the sprites skill, removed 2026-10-03; prompts now come from .claude/skills/sprite-prompt): fetch a boss / monster / item render from the OSRS Wiki as the DESIGN REFERENCE
// for a generated sprite. The wiki is the project's only source for names (STANDARDS.md); its renders are Jagex's
// copyright, so they are kept OUT of git (art/ref/wiki/ is ignored) and are never shipped — they only steer Retro
// Diffusion (`reference_images`) and the eye.
// Usage: node scripts/sprite-ref.mjs "<Page title>" [--file "<File name.png>"] [--out art/ref/wiki/<slug>.png]
//   node scripts/sprite-ref.mjs "Tumeken's Warden"          → the page's lead image
//   node scripts/sprite-ref.mjs Zulrah --file "Zulrah (serpentine).png"   → a specific file from the page
import fs from 'node:fs';
import path from 'node:path';

const UA = 'RuneCrawl sprite reference fetch (dungeon board game; owner contact in repo)';
const args = process.argv.slice(2);
const title = args.find((a) => !a.startsWith('--'));
const opt = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
if (!title) { console.error('usage: node scripts/sprite-ref.mjs "<Page title>" [--file "<File.png>"] [--out <png>]'); process.exit(2); }

const api = 'https://oldschool.runescape.wiki/api.php';
const get = async (url) => { const r = await fetch(url, { headers: { 'user-agent': UA } }); if (!r.ok) throw new Error(`${r.status} ${url}`); return r; };

let fileName = opt('--file');
if (!fileName) {
  const q = new URLSearchParams({ action: 'query', titles: title, prop: 'pageimages', format: 'json', piprop: 'name' });
  const data = await (await get(`${api}?${q}`)).json();
  const page = Object.values(data.query.pages)[0];
  if (!page?.pageimage) throw new Error(`no lead image on the page "${title}" — pass --file`);
  fileName = page.pageimage;
}
const q = new URLSearchParams({ action: 'query', titles: `File:${fileName}`, prop: 'imageinfo', iiprop: 'url|size', format: 'json' });
const info = await (await get(`${api}?${q}`)).json();
const ii = Object.values(info.query.pages)[0]?.imageinfo?.[0];
if (!ii) throw new Error(`file not found: ${fileName}`);
const slug = title.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
const out = opt('--out') ?? `art/ref/wiki/${slug}.png`;
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, Buffer.from(await (await get(ii.url)).arrayBuffer()));
console.log(`wrote ${out} (${ii.width}×${ii.height}) from ${ii.url}`);
console.log('reference only — not committed, not shipped');
