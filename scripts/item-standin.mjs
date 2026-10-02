// Stand-in item icon (ticket item-modal-05, art/ITEM-MODAL.md §6.1): a tied cloth bundle with a bone "?" tag, shown in
// the modal and the hotbar for any item whose own icon `item-12` has not drawn yet (client/src/game/itemIcon.ts).
// Content-kit palette (art/CONTENT-KIT.md §3: earth browns, worn gold, bone), lit from the top-left like the bronze key.
// Three sizes like the key (hotbar-kit.mjs), each redrawn by hand, never resampled:
//   ui_item_unknown_01     24 × 24 (modal ×5 = 120 px, 56-px hotbar slot → 48 px)
//   ui_item_unknown_01_m   20 × 20 (48-px slot → 40 px, below 560 px wide)
//   ui_item_unknown_01_s   16 × 16 (40-px slot → 32 px, phones)
// Usage: node scripts/item-standin.mjs → art/gen/ + client/public/art/ui/ (check: node scripts/content-check.mjs --bone)
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = {
  o: '#2c1f10', // outline
  a: '#7a5a38', b: '#5e4128', c: '#4a3220', // cloth: lit, body, shade
  G: '#b8923c', d: '#7a5c28', // brass cord: lit, dark
  t: '#a08c68', T: '#8c7a5c', // tag: bone, its shade
};

// ---- 24 × 24: the approved original (owner, 2026-10-02) -------------------------------------------------------------
const BUNDLE = [
  '................',
  '....oo...oo.....',
  '...oaao.oabo....',
  '...oabbobbco....',
  '....obbbbco.....',
  '.....obbco......',
  '....oGGGddo.....',
  '....odddddo.....',
  '...oaabbbbbo....',
  '..oaaacbbcbbo...',
  '.oaaaabcbbcbbo..',
  '.oaaabbbbbbcbco.',
  'oaaabbbbbbbbbbco',
  'oaabbbbbbbbbbbco',
  'oabbbbbbbbbbbcco',
  'obbbbbbbbbbbbcco',
  'obbbbbbbbbbbccco',
  'obbbbbbbbbbcccco',
  '.obbbbbbbbcccco.',
  '.obbbbbbbccccco.',
  '..obbbbccccccoo.',
  '...ooccccccoo...',
  '.....oooooo.....',
  '................',
];
const TAG = [
  '.oooooo.',
  'otttttTo',
  'ottootTo',
  'otottoTo',
  'ottttoTo',
  'otttotTo',
  'otttttTo',
  'otttotTo',
  'otttttTo',
  'oTTTTTTo',
  '.oooooo.',
];
const CORD = [[11, 6], [12, 6], [13, 7], [14, 7], [15, 8], [16, 8], [17, 8], [18, 8]];

// ---- 20 × 20 (`_m`): the same bundle 14 wide, a 7 × 10 tag with a 3-px "?" ------------------------------------------
const BUNDLE_M = [
  '..............',
  '...oo...oo....',
  '..oaao.oabo...',
  '..oabbobbco...',
  '...obbbbco....',
  '....oGGddo....',
  '....odddo.....',
  '...oaabbbbo...',
  '..oaaacbbcbo..',
  '.oaaaabbbcbbo.',
  'oaaabbbbbbbbco',
  'oaabbbbbbbbbco',
  'oabbbbbbbbbcco',
  'obbbbbbbbbbcco',
  'obbbbbbbbbccco',
  '.obbbbbbbccco.',
  '.obbbbbcccco..',
  '..obbcccccoo..',
  '...oooooo.....',
  '..............',
];
const TAG_M = [
  '.ooooo.',
  'ottttTo',
  'otoooTo',
  'otttoTo',
  'ottotTo',
  'ottttTo',
  'ottotTo',
  'ottttTo',
  'oTTTTTo',
  '.ooooo.',
];
const CORD_M = [[10, 5], [11, 5], [12, 6], [13, 6], [14, 7], [15, 7]];

// ---- 16 × 16 (`_s`): a 10-wide bundle, a 7 × 9 tag (the "?" keeps its 3 px so it still reads at 32 px) -------------
const BUNDLE_S = [
  '..........',
  '..oo..oo..',
  '.oaaooabo.',
  '..obbbbco.',
  '...oGddo..',
  '..oaabbbo.',
  '.oaaabbcbo',
  'oaaabbbbco',
  'oaabbbbbco',
  'oabbbbbcco',
  'obbbbbbcco',
  'obbbbbccco',
  '.obbbcccco',
  '..obcccco.',
  '...ooooo..',
  '..........',
];
const TAG_S = [
  '.ooooo.',
  'ottttTo',
  'otoooTo',
  'otttoTo',
  'ottotTo',
  'ottttTo',
  'ottotTo',
  'oTTTTTo',
  '.ooooo.',
];
const CORD_S = [[8, 4], [9, 4], [10, 5], [11, 5], [12, 5]];

function write(name, size, bundle, cord, tag, tagX, tagY) {
  const g = Array.from({ length: size }, () => Array(size).fill('.'));
  bundle.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') g[y][x] = k; }));
  cord.forEach(([x, y]) => (g[y][x] = 'd'));
  tag.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') g[y + tagY][x + tagX] = k; }));
  const png = new PNG({ width: size, height: size });
  g.forEach((row, y) => row.forEach((k, x) => {
    if (k === '.') return;
    const o = (y * size + x) * 4;
    [1, 3, 5].forEach((i, c) => (png.data[o + c] = parseInt(K[k].slice(i, i + 2), 16)));
    png.data[o + 3] = 255;
  }));
  const buf = PNG.sync.write(png);
  fs.mkdirSync('client/public/art/ui', { recursive: true });
  for (const f of [`art/gen/${name}.png`, `client/public/art/ui/${name}.png`]) fs.writeFileSync(f, buf);
  console.log('wrote', name, size, size);
}

write('ui_item_unknown_01', 24, BUNDLE, CORD, TAG, 16, 9);
write('ui_item_unknown_01_m', 20, BUNDLE_M, CORD_M, TAG_M, 13, 8);
write('ui_item_unknown_01_s', 16, BUNDLE_S, CORD_S, TAG_S, 9, 6);
