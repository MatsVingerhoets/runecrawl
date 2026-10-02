// Stand-in item icon (ticket item-modal-05, art/ITEM-MODAL.md §6.1): a tied cloth bundle with a parchment "?" tag, shown in
// the modal (and later the hotbar) for any item whose own icon `item-12` has not drawn yet. Content-kit palette
// (art/CONTENT-KIT.md §3: earth browns, worn gold, bone), lit from the top-left like the bronze key.
//   ui_item_unknown_01  24 × 24 (modal ×5 = 120 px, hotbar 56-px slot)
// Usage: node scripts/item-standin.mjs → art/gen/ + client/public/art/ui/
import fs from 'node:fs';
import { PNG } from 'pngjs';

const K = {
  o: '#2c1f10', // outline
  a: '#7a5a38', b: '#5e4128', c: '#4a3220', // cloth: lit, body, shade
  G: '#b8923c', d: '#7a5c28', // brass cord: lit, dark
  t: '#a08c68', T: '#8c7a5c', // tag: bone, its shade
};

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

const g = BUNDLE.map((r) => [...(r + '........')]);
CORD.forEach(([x, y]) => (g[y][x] = 'd'));
TAG.forEach((r, y) => [...r].forEach((k, x) => { if (k !== '.') g[y + 9][x + 16] = k; }));

const png = new PNG({ width: 24, height: 24 });
g.forEach((row, y) => row.forEach((k, x) => {
  if (k === '.') return;
  const o = (y * 24 + x) * 4;
  [1, 3, 5].forEach((i, c) => (png.data[o + c] = parseInt(K[k].slice(i, i + 2), 16)));
  png.data[o + 3] = 255;
}));
const buf = PNG.sync.write(png);
for (const f of ['art/gen/ui_item_unknown_01.png', 'client/public/art/ui/ui_item_unknown_01.png']) fs.writeFileSync(f, buf);
console.log('wrote ui_item_unknown_01 24 24');
