import fs from 'node:fs'; import { PNG } from 'pngjs';
const rd = (f) => PNG.sync.read(fs.readFileSync(f));
const crop = (s, x0, y0, w, h) => { const o = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * s.width + x0 + x) * 4, j = (y * w + x) * 4; for (let k = 0; k < 4; k++) o.data[j + k] = s.data[i + k]; } return o; };
const box = (s, w, h) => { const o = new PNG({ width: w, height: h }); const fx = s.width / w, fy = s.height / h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = [0, 0, 0, 0]; let n = 0; for (let yy = Math.floor(y * fy); yy < Math.floor((y + 1) * fy); yy++) for (let xx = Math.floor(x * fx); xx < Math.floor((x + 1) * fx); xx++) { const i = (yy * s.width + xx) * 4; for (let k = 0; k < 4; k++) a[k] += s.data[i + k]; n++; } const j = (y * w + x) * 4; for (let k = 0; k < 4; k++) o.data[j + k] = Math.round(a[k] / n); } return o; };
const D = 'art/gen/candidates/room-boss/';
fs.writeFileSync(D + 'ref-monster-room.png', PNG.sync.write(crop(rd('/tmp/mc/board.png'), 760, 170, 164, 164)));
const v = rd(D + 'osrs-vorkath.png'); fs.writeFileSync(D + 'ref-vorkath-256.png', PNG.sync.write(box(v, 256, Math.round(v.height * 256 / v.width))));
