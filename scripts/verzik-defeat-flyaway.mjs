// verzik-boss-room (owner 2026-11-14: "use that version and ask rd to finish it … fly away for real"): PROMPTS 286's take up to
// its winged frame 14, then RD's fly-away take (192-px frames, drawn from that frame placed at (32, 64)) from its frame 2 on.
// Whole RD frames, nothing redrawn. Usage: node scripts/verzik-defeat-flyaway.mjs <out-sheet.png> → 192-px frames, 6 per row.
import fs from 'node:fs'; import { PNG } from 'pngjs';
const D = 'art/gen/candidates/room-boss/', a = PNG.sync.read(fs.readFileSync(D + 'verzik46-death-take2-clean.png')), b = PNG.sync.read(fs.readFileSync(D + 'verzik46-flyaway-take1-0.png'));
const HEAD = 14, TAIL = +(process.env.TAIL_FROM || 2), S = 192, COLS = 6, n = HEAD + 16 - TAIL + 1;
const o = new PNG({ width: S * COLS, height: S * Math.ceil(n / COLS) });
const put = (src, sx, sy, w, f, dx, dy) => { const ox = (f % COLS) * S + dx, oy = Math.floor(f / COLS) * S + dy; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const i = ((sy + y) * src.width + sx + x) * 4; if (src.data[i + 3] < 128) continue; const j = ((oy + y) * o.width + ox + x) * 4; src.data.copy(o.data, j, i, i + 3); o.data[j + 3] = 255; } };
for (let f = 0; f < HEAD; f++) put(a, (f % 4) * 128, Math.floor(f / 4) * 128, 128, f, 32, 64);
for (let k = TAIL - 1; k < 16; k++) put(b, (k % 4) * S, Math.floor(k / 4) * S, S, HEAD + k - (TAIL - 1), 0, 0);
fs.writeFileSync(process.argv[2], PNG.sync.write(o)); console.log(n, 'frames');
