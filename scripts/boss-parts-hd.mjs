// board-hd-07: the HD boss room floor pieces from RD (PROMPTS rows 85–86 and 89–90, owner OK'd the prompts):
// dais and the two pillars (48 × 64 on a removed white background, in the old kit's palette) as drawn; the path repeats RD's 64-row slice from one slab joint to the next but one
// (rows 28–91: a sun slab and a plain slab) down the 304-px room — RD Pro draws at most 256 tall. No pixel changed.
// node scripts/boss-parts-hd.mjs → art/gen/boss_{dais,path,pillar,pillar_broken}_02.png
import fs from 'node:fs'; import { PNG } from 'pngjs';
const C = 'art/gen/candidates/';
for (const [src, name] of [['boss-dais-take1-0', 'boss_dais_02'], ['boss-pillar-take2-0', 'boss_pillar_02'], ['boss-pillar-broken-take2-0', 'boss_pillar_broken_02']]) {
  fs.copyFileSync(`${C}${src}.png`, `art/gen/${name}.png`); console.log(name);
}
const path = PNG.sync.read(fs.readFileSync(`${C}boss-path-take1-0.png`)), FROM = 28, PERIOD = 64, H = 304;
const out = new PNG({ width: path.width, height: H });
for (let y = 0; y < H; y++) path.data.copy(out.data, y * path.width * 4, (FROM + (y % PERIOD)) * path.width * 4, (FROM + (y % PERIOD) + 1) * path.width * 4);
fs.writeFileSync('art/gen/boss_path_02.png', PNG.sync.write(out)); console.log('boss_path_02', out.width, H);
