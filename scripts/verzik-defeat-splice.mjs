// verzik-boss-room (owner 2026-11-14 on the 46 % defeat take: "the bat defeat is broken, it does not turn into a bat at the end just a
// gray blob"): the 46 % take (PROMPTS 282) shrinks her well (frames 1–8) but ends in a blob; the approved 52 % take e (PROMPTS 253)
// has the real bat. Spliced: frames 1–8 of the 46 % take, then frames 9–16 of take e (she is already tiny there: wings out, the
// bat, it flaps up and leaves). Take e's first three frames are lowered (12, 8, 4 px) so she lifts off from where the 46 % body
// was instead of jumping up. RD's own pixels, whole frames; nothing redrawn. Usage: node scripts/verzik-defeat-splice.mjs <46 sheet> <take e sheet> <out>
import fs from 'node:fs';
import { PNG } from 'pngjs';
const [a, b, out] = process.argv.slice(2), A = PNG.sync.read(fs.readFileSync(a)), B = PNG.sync.read(fs.readFileSync(b)), S = 128, o = new PNG({ width: 512, height: 512 });
const DOWN = { 8: 12, 9: 8, 10: 4 };
for (let f = 0; f < 16; f++) { const s = f < 8 ? A : B, cols = s.width / S, dy = DOWN[f] ?? 0;
  for (let y = 0; y < S - dy; y++) for (let x = 0; x < S; x++) { const i = (((Math.floor(f / cols)) * S + y) * s.width + (f % cols) * S + x) * 4; if (s.data[i + 3] > 40) s.data.copy(o.data, ((Math.floor(f / 4) * S + y + dy) * 512 + (f % 4) * S + x) * 4, i, i + 4); } }
fs.writeFileSync(out, PNG.sync.write(o)); console.log('→', out);
