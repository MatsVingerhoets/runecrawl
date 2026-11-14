// verzik-boss-room (owner 2026-11-14 on the dramatic take: "the bat is not really formed completely, i would like for it to be a bit
// longer so you can see the bat fly in place and fly away. there is no limit in time"): Verzik's defeat as two RD takes in a row.
//   A (PROMPTS 286): she throws her arms out, purple light bursts out of her, her legs fold into bat wings — frames 1–12.
//   B (PROMPTS 287, drawn from A's frame 13): the winged Verzik beats her wings, darkens and shrinks into a bat, the bat spreads its
//     wings, hovers flapping, flies up and away.
// The sequence is whole RD frames in this order; the hover is B's own three wing-beat frames (11, 12, 13 → 12 → 11 …) repeated, so the
// bat is seen flying in place before it leaves. The last frame is empty (B's final frame keeps a sliver at the top edge). No pixel drawn.
// Usage: node scripts/verzik-defeat-long.mjs <take A sheet> <take B sheet> <out sheet>   → 8 columns of 128 × 128; prints the frame count
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [a, b, out] = process.argv.slice(2), A = PNG.sync.read(fs.readFileSync(a)), B = PNG.sync.read(fs.readFileSync(b)), S = 128;
const HOVER = [10, 11, 12, 11], seq = [...Array.from({ length: 12 }, (_, i) => ['A', i]), ...[0, 1, 2, 3, 4, 5, 7, 9].map((i) => ['B', i]), ...[...HOVER, ...HOVER, ...HOVER, 10, 11, 12].map((i) => ['B', i]), ['B', 13], ['B', 14], ['-', 0]];
const cols = 8, o = new PNG({ width: cols * S, height: Math.ceil(seq.length / cols) * S });
seq.forEach(([src, f], n) => { if (src === '-') return; const s = src === 'A' ? A : B, c = s.width / S; PNG.bitblt(s, o, (f % c) * S, Math.floor(f / c) * S, S, S, (n % cols) * S, Math.floor(n / cols) * S); });
fs.writeFileSync(out, PNG.sync.write(o)); console.log(seq.length, 'frames →', out, '\n' + seq.map(([s, f]) => s + (f + 1)).join(' '));
