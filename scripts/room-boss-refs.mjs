import fs from 'node:fs'; import { PNG } from 'pngjs';
const rd = (f) => PNG.sync.read(fs.readFileSync(f));
const crop = (s, x0, y0, w, h) => { const o = new PNG({ width: w, height: h }); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((y0 + y) * s.width + x0 + x) * 4, j = (y * w + x) * 4; for (let k = 0; k < 4; k++) o.data[j + k] = s.data[i + k]; } return o; };
// area-average downscale; colours weighted by alpha, so the render's transparent surround doesn't darken its edges
const box = (s, w, h) => { const o = new PNG({ width: w, height: h }); const fx = s.width / w, fy = s.height / h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = [0, 0, 0, 0]; let n = 0; for (let yy = Math.floor(y * fy); yy < Math.floor((y + 1) * fy); yy++) for (let xx = Math.floor(x * fx); xx < Math.floor((x + 1) * fx); xx++) { const i = (yy * s.width + xx) * 4, al = s.data[i + 3]; for (let k = 0; k < 3; k++) a[k] += s.data[i + k] * al; a[3] += al; n++; } const j = (y * w + x) * 4; for (let k = 0; k < 3; k++) o.data[j + k] = a[3] ? Math.round(a[k] / a[3]) : 0; o.data[j + 3] = Math.round(a[3] / n); } return o; };
const D = 'art/gen/candidates/room-boss/';
fs.writeFileSync(D + 'ref-monster-room.png', PNG.sync.write(crop(rd('/tmp/mc/board.png'), 760, 170, 164, 164)));
const v = rd(D + 'osrs-vorkath.png'); fs.writeFileSync(D + 'ref-vorkath-256.png', PNG.sync.write(box(v, 256, Math.round(v.height * 256 / v.width))));
// The framed input for an image-to-pixel-art take: the whole render scaled to fit the target box with a transparent border (the render's own alpha kept),
// so RD can't choose its own framing (take 1 zoomed in and lost the head).
const frame = (s, W, H, pad) => { const k = Math.min((W - 2 * pad) / s.width, (H - 2 * pad) / s.height); const w = Math.round(s.width * k), h = Math.round(s.height * k); const b = box(s, w, h); const o = new PNG({ width: W, height: H }); const ox = (W - w) >> 1, oy = H - pad - h; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, j = ((oy + y) * W + ox + x) * 4; for (let c = 0; c < 4; c++) o.data[j + c] = b.data[i + c]; } return o; };
fs.writeFileSync(D + 'vorkath-in-128x80.png', PNG.sync.write(frame(v, 128, 80, 4)));
// 2:1 at twice the room size (96 × 48): RD gets twice the detail, its result goes down ½ with k_centroid
fs.writeFileSync(D + 'vorkath-in-192x96.png', PNG.sync.write(frame(v, 192, 96, 6)));
