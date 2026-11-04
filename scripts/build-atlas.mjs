#!/usr/bin/env node
/**
 * Builds the board's 32px tile atlas from generated PNGs.
 *
 *   npm run art:build            # art/gen → client/public/tiles/runecrawl-32.{png,json}
 *
 * Per entry in art/manifest.json:
 *  - loads art/gen/<file>; an export that was upscaled (e.g. 32px art saved at 8×) is detected and
 *    downsampled back to native size (nearest neighbour), with a warning when blocks are not uniform
 *  - `split` cuts a larger texture into 32px variants named by `as`
 *  - `themed` entries additionally get one recoloured copy per theme (`<theme>/<name>`) by mapping
 *    luminance onto the theme's colour ramp; a hand-made variant at art/gen/<theme>/<file> wins
 *  - `fallbackRotate` derives a missing tile by rotating another one 90° (wall_v from wall_h);
 *    `fallbackFrom` + `darken` + `shadowRows` derives it as a darkened copy (wall_face from wall_h)
 *  - `optional` entries are skipped silently when the file is missing; others are reported
 * Output is a Pixi spritesheet (frames + meta) so the client loads it with Assets.load().
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { PNG } from 'pngjs';

const here = dirname(fileURLToPath(import.meta.url));
export const ROOT = resolve(here, '..');

/** @typedef {{ width: number, height: number, data: Buffer }} Img */

export function readPng(path) {
  const png = PNG.sync.read(readFileSync(path));
  return { width: png.width, height: png.height, data: Buffer.from(png.data) };
}

export function writePng(path, img) {
  const png = new PNG({ width: img.width, height: img.height });
  img.data.copy(png.data);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, PNG.sync.write(png));
}

export function blank(width, height) {
  return { width, height, data: Buffer.alloc(width * height * 4) };
}

const px = (img, x, y) => img.data.subarray((y * img.width + x) * 4, (y * img.width + x) * 4 + 4);

/**
 * Downsample an upscaled export to (w,h). Returns { img, factor, uniform } where `uniform` is the
 * share of k×k blocks that are a single colour (1 = a clean nearest-neighbour upscale).
 */
export function toNative(img, w, h) {
  if (img.width === w && img.height === h) return { img, factor: 1, uniform: 1 };
  const kx = img.width / w;
  const ky = img.height / h;
  if (kx !== ky || !Number.isInteger(kx) || kx < 1) throw new Error(`size ${img.width}×${img.height} is not an integer multiple of ${w}×${h}`);
  const k = kx;
  const out = blank(w, h);
  let uniformBlocks = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      // sample the block centre; count the block as uniform when all its pixels match it
      const c = px(img, x * k + (k >> 1), y * k + (k >> 1));
      let same = true;
      for (let by = 0; by < k && same; by++) for (let bx = 0; bx < k; bx++) if (!px(img, x * k + bx, y * k + by).equals(c)) { same = false; break; }
      if (same) uniformBlocks++;
      c.copy(out.data, (y * w + x) * 4);
    }
  }
  return { img: out, factor: k, uniform: uniformBlocks / (w * h) };
}

export function crop(img, x, y, w, h) {
  const out = blank(w, h);
  for (let yy = 0; yy < h; yy++) img.data.copy(out.data, yy * w * 4, ((y + yy) * img.width + x) * 4, ((y + yy) * img.width + x + w) * 4);
  return out;
}

/** Nearest-neighbour upscale by an integer factor. */
export function upscale(img, k) {
  const out = blank(img.width * k, img.height * k);
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) px(img, Math.floor(x / k), Math.floor(y / k)).copy(out.data, (y * out.width + x) * 4);
  return out;
}

/** Multiply RGB by `f`; the bottom `shadowRows` rows get progressively darker (a wall face's foot). */
export function shade(img, f, shadowRows = 0) {
  const out = blank(img.width, img.height);
  img.data.copy(out.data);
  for (let y = 0; y < img.height; y++) {
    const extra = shadowRows && y >= img.height - shadowRows ? 1 - ((y - (img.height - shadowRows) + 1) / (shadowRows + 1)) * 0.6 : 1;
    for (let x = 0; x < img.width; x++) {
      const i = (y * img.width + x) * 4;
      for (let c = 0; c < 3; c++) out.data[i + c] = Math.round(out.data[i + c] * f * extra);
    }
  }
  return out;
}

/** Rotate 90° clockwise. */
export function rotate90(img) {
  const out = blank(img.height, img.width);
  for (let y = 0; y < img.height; y++) for (let x = 0; x < img.width; x++) px(img, x, y).copy(out.data, ((x) * out.width + (img.height - 1 - y)) * 4);
  return out;
}

const hex = (s) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];

/** Map every opaque pixel's luminance onto a colour ramp (dark → light). Alpha is kept. */
export function colorize(img, ramp) {
  const stops = ramp.map(hex);
  const out = blank(img.width, img.height);
  for (let i = 0; i < img.data.length; i += 4) {
    const a = img.data[i + 3];
    if (a === 0) continue;
    const l = (0.2126 * img.data[i] + 0.7152 * img.data[i + 1] + 0.0722 * img.data[i + 2]) / 255;
    const pos = l * (stops.length - 1);
    const i0 = Math.min(stops.length - 2, Math.floor(pos));
    const t = pos - i0;
    for (let c = 0; c < 3; c++) out.data[i + c] = Math.round(stops[i0][c] * (1 - t) + stops[i0 + 1][c] * t);
    out.data[i + 3] = a;
  }
  return out;
}

/**
 * Skyline packer, power-of-two sheet: frames sorted by height, each placed where its bottom lands highest (leftmost on a
 * tie), so short frames fill the space beside and under taller ones. portal-links-01 (2026-11-02): the old shelf packer
 * needed 4351 px for the second portal colour; an 8192-px sheet (and a third sheet) left the board blank in the capture
 * browser, so the board stays one 1024 × 4096 sheet — this packs it into ~4054 px.
 */
export function pack(frames, maxWidth = 1024, padding = 1) {
  const order = [...frames].sort((a, b) => b.img.height - a.img.height || b.img.width - a.img.width);
  /** the top edge of the packed area, as segments left to right (x, y = first free row, w) */
  let sky = [{ x: padding, y: padding, w: maxWidth - padding }];
  const placed = [];
  let height = padding;
  for (const f of order) {
    const fw = f.img.width + padding;
    const fh = f.img.height + padding;
    let best = null;
    for (let i = 0; i < sky.length; i++) {
      const x = sky[i].x;
      if (x + fw > maxWidth) break;
      let y = 0;
      let left = fw;
      for (let j = i; left > 0 && j < sky.length; j++) {
        y = Math.max(y, sky[j].y);
        left -= sky[j].w;
      }
      if (left <= 0 && (!best || y < best.y)) best = { x, y };
    }
    if (!best) throw new Error(`${f.name} (${f.img.width} px) is wider than the ${maxWidth}-px sheet`);
    placed.push({ ...f, x: best.x, y: best.y });
    height = Math.max(height, best.y + fh);
    const next = [];
    for (const s of sky) {
      if (s.x + s.w <= best.x || s.x >= best.x + fw) next.push(s);
      else {
        if (s.x < best.x) next.push({ x: s.x, y: s.y, w: best.x - s.x });
        if (s.x + s.w > best.x + fw) next.push({ x: best.x + fw, y: s.y, w: s.x + s.w - best.x - fw });
      }
    }
    next.push({ x: best.x, y: best.y + fh, w: fw });
    next.sort((a, b) => a.x - b.x);
    sky = [];
    for (const s of next) {
      const last = sky[sky.length - 1];
      if (last && last.y === s.y && last.x + last.w === s.x) last.w += s.w;
      else sky.push({ ...s });
    }
  }
  const size = Math.max(64, 2 ** Math.ceil(Math.log2(height)));
  const width = Math.min(maxWidth, Math.max(64, 2 ** Math.ceil(Math.log2(Math.max(...placed.map((p) => p.x + p.img.width + padding))))));
  const sheet = blank(width, size);
  for (const p of placed) for (let yy = 0; yy < p.img.height; yy++) p.img.data.copy(sheet.data, ((p.y + yy) * width + p.x) * 4, yy * p.img.width * 4, (yy + 1) * p.img.width * 4);
  return { sheet, placed };
}

/**
 * @param {{ genDir: string, manifestPath: string, outDir: string, name?: string, only?: (entryName: string) => boolean, log?: (s: string) => void }} opts
 * @returns {{ frames: string[], missing: string[], warnings: string[] }}
 */
export function buildAtlas(opts) {
  const log = opts.log ?? (() => {});
  const name = opts.name ?? 'runecrawl-32';
  const manifest = JSON.parse(readFileSync(opts.manifestPath, 'utf8'));
  const themes = Object.entries(manifest.themes);
  /** @type {{ name: string, img: Img }[]} */
  const frames = [];
  const missing = [];
  const warnings = [];
  const base = new Map();

  const load = (file, entry) => {
    const path = join(opts.genDir, file);
    if (!existsSync(path)) return null;
    const raw = readPng(path);
    const scale = entry.scale ?? 1; // authored at a smaller size, shown chunkier
    const { img, factor, uniform } = toNative(raw, entry.w / scale, entry.h / scale);
    if (factor > 1) log(`${file}: downsampled ${factor}× (${Math.round(uniform * 100)}% clean blocks)`);
    if (uniform < 0.98) warnings.push(`${file}: only ${Math.round(uniform * 100)}% of ${factor}×${factor} blocks are uniform — was it resampled/smoothed? re-export at native size`);
    return scale > 1 ? upscale(img, scale) : img;
  };

  const emit = (entryName, img, entry, theme) => {
    const prefix = theme ? `${theme}/` : '';
    if (entry.split) {
      let i = 0;
      for (let y = 0; y + entry.split <= img.height; y += entry.split) {
        for (let x = 0; x + entry.split <= img.width; x += entry.split) {
          const n = entry.as?.[i] ?? `${entryName}_${i + 1}`;
          frames.push({ name: prefix + n, img: crop(img, x, y, entry.split, entry.split) });
          i++;
        }
      }
    } else frames.push({ name: prefix + entryName, img });
  };

  for (const entry of manifest.entries) {
    if (opts.only && !opts.only(entry.name)) continue;
    let img = load(entry.file, entry);
    if (!img && entry.fallbackFrom) {
      const src = base.get(entry.fallbackFrom);
      if (src) {
        img = shade(crop(src, 0, 0, Math.min(entry.w, src.width), Math.min(entry.h, src.height)), entry.darken ?? 0.7, entry.shadowRows ?? 0);
        log(`${entry.name}: derived from ${entry.fallbackFrom} (×${entry.darken ?? 0.7})`);
      }
    }
    if (!img && entry.fallbackRotate) {
      const src = base.get(entry.fallbackRotate);
      if (src) {
        img = rotate90(src);
        log(`${entry.name}: derived by rotating ${entry.fallbackRotate}`);
      }
    }
    if (!img) {
      if (!entry.optional) missing.push(entry.name);
      continue;
    }
    base.set(entry.name, img);
    emit(entry.name, img, entry);
    if (entry.themed) {
      for (const [theme, spec] of themes) {
        const custom = load(join(theme, entry.file), entry);
        const ramp = entry.ramp === 'floor' ? (spec.floorRamp ?? spec.ramp) : spec.ramp;
        emit(entry.name, custom ?? colorize(img, ramp), entry, theme);
      }
    }
  }

  const { sheet, placed } = pack(frames);
  const png = PNG.sync.write(sheet);
  // the image name carries a content hash, so a browser holding an older sheet can never pair it with new frame rects
  const version = createHash('sha1').update(png).digest('hex').slice(0, 10);
  const json = {
    frames: Object.fromEntries(
      placed.map((p) => [
        p.name,
        { frame: { x: p.x, y: p.y, w: p.img.width, h: p.img.height }, rotated: false, trimmed: false, spriteSourceSize: { x: 0, y: 0, w: p.img.width, h: p.img.height }, sourceSize: { w: p.img.width, h: p.img.height } },
      ]),
    ),
    meta: { app: 'runecrawl scripts/build-atlas.mjs', image: `${name}.png?v=${version}`, format: 'RGBA8888', size: { w: sheet.width, h: sheet.height }, scale: 1, tile: manifest.tile },
  };
  mkdirSync(opts.outDir, { recursive: true });
  writeFileSync(join(opts.outDir, `${name}.png`), png);
  writeFileSync(join(opts.outDir, `${name}.json`), JSON.stringify(json, null, 1));
  return { frames: placed.map((p) => p.name), missing, warnings };
}

/** Room boss idle frames (and their base props): `enemy_<boss>_fNN`, `enemy_<boss>_base_fNN` — their own sheet, `bosses`. */
export const isRoomBossFrame = (name) => /^enemy_[a-z0-9]+_(base_)?f\d\d$/.test(name);

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = buildAtlas({
    genDir: join(ROOT, 'art/gen'),
    manifestPath: join(ROOT, 'art/manifest.json'),
    outDir: join(ROOT, 'client/public/tiles'),
    only: (n) => !isRoomBossFrame(n),
    log: (s) => console.log('  ' + s),
  });
  console.log(`atlas: ${result.frames.length} frames → client/public/tiles/runecrawl-32.{png,json}`);
  for (const w of result.warnings) console.warn('  warning: ' + w);
  if (result.missing.length) console.log(`  not generated yet (stand-ins stay in use): ${result.missing.join(', ')}`);
  // team characters: their own sheet (64-px frames; the board atlas is at its 4096-px height)
  const heroes = buildAtlas({
    genDir: join(ROOT, 'art/gen'),
    manifestPath: join(ROOT, 'art/heroes-manifest.json'),
    outDir: join(ROOT, 'client/public/tiles'),
    name: 'heroes-64',
    log: (s) => console.log('  ' + s),
  });
  console.log(`heroes: ${heroes.frames.length} frames → client/public/tiles/heroes-64.{png,json}`);
  // room bosses (task-pool-04): their own sheet too — 8 big idle frames each filled the board atlas after six bosses
  const bosses = buildAtlas({
    genDir: join(ROOT, 'art/gen'),
    manifestPath: join(ROOT, 'art/manifest.json'),
    outDir: join(ROOT, 'client/public/tiles'),
    name: 'bosses',
    only: isRoomBossFrame,
    log: (s) => console.log('  ' + s),
  });
  console.log(`bosses: ${bosses.frames.length} frames → client/public/tiles/bosses.{png,json}`);
  for (const w of bosses.warnings) console.warn('  warning: ' + w);
  for (const w of heroes.warnings) console.warn('  warning: ' + w);
  if (heroes.missing.length) console.log(`  heroes missing: ${heroes.missing.join(', ')}`);
}
