// King Roald (team-characters-roster; owner 2026-10-19: "there is a white stray pixel on top of his crown"): the two
// pale pixels RD put on the crown's middle point (34,12 and 35,13) go; the point ends in its own black outline.
// Usage: node scripts/hero-roald-crown-tip.mjs <still64 in> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [src, out] = process.argv.slice(2);
const a = PNG.sync.read(fs.readFileSync(src));
for (const [x, y] of [[34, 12], [35, 13]]) a.data[(y * a.width + x) * 4 + 3] = 0;
fs.writeFileSync(out, PNG.sync.write(a));
