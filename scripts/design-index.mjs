// Design-system page (/design, client/src/docs/DesignPage.tsx): every sprite this project has made, as one index. Reads
// art/manifest.json (board kit, content, boss room, portal, overlays) plus the UI sprites in art/gen (ui_*: item icons
// with their _m / _s sizes, slot, modal chrome, markers) and writes client/public/art/design/index.json: sections →
// families (a sprite and its frames / states / parts) → sprites WITH their PNG inlined as a data URI (one request for
// 250+ sprites — a page of 250 <img src> fetches ran the headless browser out of resources), plus the palettes
// (scripts/kit-palette.mjs). Runs as part of `npm run art:build`. The page scales with CSS (image-rendering: pixelated).
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { ITEM_ROWS, PALETTE_HEX } from './kit-palette.mjs';

const OUT = 'client/public/art/design';
fs.mkdirSync(OUT, { recursive: true });
const manifest = JSON.parse(fs.readFileSync('art/manifest.json', 'utf8'));

const SECTIONS = [
  { id: 'items', title: 'Item icons', blurb: 'Inventory icons, 24 px authored (48 on screen), with the 20 px and 16 px hotbar sizes. Coloured from the item\'s own material (CONTENT-KIT §3d).', test: (n) => /^ui_item_/.test(n) },
  { id: 'ui', title: 'UI chrome', blurb: 'Hotbar slots, the item-modal frame pieces and world markers.', test: (n) => /^ui_/.test(n) },
  { id: 'room', title: 'Room kit', blurb: 'Floors, wall strips, corners, door pieces, gates and corridors (ROOM-KIT.md). 32 px tiles, authored at 16 px.', test: (n) => /^(floor|wall|corner|door|gate|corridor)_/.test(n) },
  { id: 'content', title: 'Room content', blurb: 'What stands inside a room: entrance, chests, key, enemies, plate chrome (CONTENT-KIT.md).', test: (n) => /^(content|enemy|reward|win)_/.test(n) },
  { id: 'boss', title: 'Boss room', blurb: 'The boss room kit and the Warden with its idle frames, death and parts (BOSS-ROOM.md).', test: (n) => /^boss_/.test(n) },
  { id: 'portal', title: 'Portal', blurb: 'The teleport portal animation (PORTAL.md).', test: (n) => /^portal_/.test(n) },
  { id: 'overlays', title: 'Wear overlays', blurb: 'Cracks, chips, sand and stains layered over the room kit (ROOM-KIT.md); registry client/src/game/wearOverlays.json.', test: (n) => /^overlay_/.test(n), collapsed: true },
];
const sectionOf = (name) => SECTIONS.find((s) => s.test(name))?.id ?? 'other';
/** A sprite's family: its name without frame / state / part / size suffixes, so the Warden and its 12 idle frames share one card. */
const familyOf = (name) => name
  .replace(/_(m|s)$/, '')
  .replace(/_(idle_)?f\d+$/, '')
  .replace(/_s\d{2}$/, '')
  .replace(/_p_\w+$/, '')
  .replace(/_(open|sealed|flare|dead)$/, '');

const sprites = [];
const seen = new Set();
const add = (name, file, note, screen) => {
  if (seen.has(name) || !fs.existsSync(file)) return;
  seen.add(name);
  const buf = fs.readFileSync(file);
  const png = PNG.sync.read(buf);
  sprites.push({ name, family: familyOf(name), section: sectionOf(name), w: png.width, h: png.height, screenW: screen?.w ?? png.width, screenH: screen?.h ?? png.height, note, data: `data:image/png;base64,${buf.toString('base64')}` });
};
for (const e of manifest.entries) add(e.name, `art/gen/${e.file}`, e.$comment ?? '', { w: e.w, h: e.h });
for (const f of fs.readdirSync('art/gen').filter((f) => /^ui_.*\.png$/.test(f)).sort()) {
  const name = f.replace(/\.png$/, '');
  const base = /^ui_item_/.test(name) ? 'item icon (sprites skill, scripts/icon-kit.mjs)' : /^ui_slot/.test(name) ? 'hotbar slot (scripts/hotbar-kit.mjs)' : /^ui_modal/.test(name) ? 'item-modal chrome (scripts/modal-kit.mjs, ITEM-MODAL.md)' : 'UI sprite';
  add(name, `art/gen/${f}`, base);
}

// families: one card per family, hero = the plain base sprite when it exists, else the first member
const families = [];
for (const s of sprites) {
  let fam = families.find((f) => f.id === s.family && f.section === s.section);
  if (!fam) { fam = { id: s.family, section: s.section, hero: null, members: [] }; families.push(fam); }
  fam.members.push(s.name);
  if (s.name === s.family || (!fam.hero && !/_(m|s)$/.test(s.name))) fam.hero = s.name;
}
for (const f of families) { f.hero ??= f.members[0]; if (f.members.length === 1) f.id = f.members[0]; } // a lone "_open" or "_dead" is its own card, not a family

const palettes = [
  { id: 'kit', title: 'Content-kit palette (board)', rows: [{ label: 'kit browns + 3 accents', hex: PALETTE_HEX }] },
  { id: 'items', title: 'Item palette (inventory icons, CONTENT-KIT §3d)', rows: Object.entries(ITEM_ROWS).map(([label, hex]) => ({ label, hex })) },
];
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify({ sections: SECTIONS.map(({ id, title, blurb, collapsed }) => ({ id, title, blurb, collapsed: !!collapsed })), families, sprites, palettes }) + '\n');
console.log(`design index: ${sprites.length} sprites in ${families.length} families → ${OUT}/index.json`);
