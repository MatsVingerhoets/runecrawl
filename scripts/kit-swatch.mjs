// Sprite skill: the content-kit palette as a swatch PNG for Retro Diffusion's `input_palette` (one 4×4 block per colour,
// plus any --extra material tones; --items = the ITEM palette for inventory-icon concepts, CONTENT-KIT §3d).
// Usage: node scripts/kit-swatch.mjs [--items] [--extra "#8e6e2c,#a53f2a"] → art/gen/kit_swatch.png
import fs from 'node:fs';
import { PNG } from 'pngjs';
import { ITEM_PALETTE, PALETTE } from './kit-palette.mjs';
const args = process.argv.slice(2);
const i = args.indexOf('--extra');
const extra = i >= 0 ? args[i + 1].split(',').filter(Boolean).map((h) => [1, 3, 5].map((k) => parseInt(h.trim().slice(k, k + 2), 16))) : [];
const colours = [...(args.includes('--items') ? ITEM_PALETTE : PALETTE), ...extra];
const png = new PNG({ width: colours.length * 4, height: 4 });
colours.forEach(([r, g, b], c) => { for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const o = (y * png.width + c * 4 + x) * 4; png.data[o] = r; png.data[o + 1] = g; png.data[o + 2] = b; png.data[o + 3] = 255; } });
fs.writeFileSync('art/gen/kit_swatch.png', PNG.sync.write(png));
console.log(`wrote art/gen/kit_swatch.png (${colours.length} colours)`);
