import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { blank, buildAtlas, colorize, readPng, rotate90, toNative, writePng } from './build-atlas.mjs';

type Img = { width: number; height: number; data: Buffer };

/** Solid-colour image with one distinct pixel so rotation/downsampling can be checked. */
function make(w: number, h: number, rgba: [number, number, number, number], mark?: [number, number]): Img {
  const img = blank(w, h) as Img;
  for (let i = 0; i < w * h; i++) img.data.set(rgba, i * 4);
  if (mark) img.data.set([255, 0, 0, 255], (mark[1] * w + mark[0]) * 4);
  return img;
}

/** Nearest-neighbour upscale, as a pixel-art tool exports at "8×". */
function upscale(img: Img, k: number): Img {
  const out = blank(img.width * k, img.height * k) as Img;
  for (let y = 0; y < out.height; y++) for (let x = 0; x < out.width; x++) out.data.set(img.data.subarray((Math.floor(y / k) * img.width + Math.floor(x / k)) * 4, (Math.floor(y / k) * img.width + Math.floor(x / k)) * 4 + 4), (y * out.width + x) * 4);
  return out;
}

describe('build-atlas', () => {
  it('downsamples clean upscaled exports and flags smoothed ones', () => {
    const native = make(32, 32, [100, 100, 100, 255], [3, 5]);
    const clean = toNative(upscale(native, 8), 32, 32);
    expect(clean.factor).toBe(8);
    expect(clean.uniform).toBe(1);
    expect(clean.img.data.equals(native.data)).toBe(true);
    const smoothed = upscale(native, 4);
    smoothed.data[0] = 7; // one block no longer uniform
    expect(toNative(smoothed, 32, 32).uniform).toBeLessThan(1);
    expect(() => toNative(make(48, 32, [0, 0, 0, 255]), 32, 32)).toThrow(/integer multiple/);
  });

  it('rotates 90° clockwise and colorizes by luminance keeping alpha', () => {
    const r = rotate90(make(4, 2, [0, 0, 0, 255], [0, 0])) as Img;
    expect([r.width, r.height]).toEqual([2, 4]);
    expect(Array.from(r.data.subarray((0 * 2 + 1) * 4, (0 * 2 + 1) * 4 + 4))).toEqual([255, 0, 0, 255]); // top-left → top-right
    const c = colorize(make(1, 2, [255, 255, 255, 0]), ['#000000', '#ffffff']) as Img;
    expect(c.data[3]).toBe(0); // transparent stays transparent
    const mid = colorize(make(1, 1, [128, 128, 128, 255]), ['#000000', '#ffffff']) as Img;
    expect(mid.data[0]).toBeGreaterThan(120);
    expect(mid.data[0]).toBeLessThan(136);
  });

  it('builds a Pixi spritesheet with split, themed and rotated-fallback frames', () => {
    const dir = mkdtempSync(join(tmpdir(), 'atlas-'));
    const gen = join(dir, 'gen');
    mkdirSync(join(gen, 'tob'), { recursive: true });
    writePng(join(gen, 'floor.png'), upscale(make(64, 64, [120, 120, 120, 255]), 4));
    writePng(join(gen, 'wall_h.png'), make(32, 32, [90, 90, 90, 255], [0, 0]));
    writePng(join(gen, 'tob', 'wall_h.png'), make(32, 32, [1, 2, 3, 255]));
    writePng(join(gen, 'door.png'), make(32, 32, [50, 50, 50, 255]));
    writeFileSync(
      join(dir, 'manifest.json'),
      JSON.stringify({
        tile: 32,
        themes: { toa: { ramp: ['#000000', '#ffffff'] }, tob: { ramp: ['#000000', '#ff0000'] } },
        entries: [
          { name: 'floor', file: 'floor.png', w: 64, h: 64, themed: true, split: 32, as: ['floor_1', 'floor_2', 'floor_3', 'floor_4'] },
          { name: 'wall_h', file: 'wall_h.png', w: 32, h: 32, themed: true },
          { name: 'wall_v', file: 'wall_v.png', w: 32, h: 32, themed: true, fallbackRotate: 'wall_h' },
          { name: 'door', file: 'door.png', w: 32, h: 32 },
          { name: 'chest', file: 'chest.png', w: 32, h: 32 },
          { name: 'extra', file: 'extra.png', w: 32, h: 32, optional: true },
        ],
      }),
    );
    const out = join(dir, 'out');
    const result = buildAtlas({ genDir: gen, manifestPath: join(dir, 'manifest.json'), outDir: out, name: 'test' });
    expect(result.missing).toEqual(['chest']);
    expect(result.warnings).toEqual([]);
    for (const n of ['floor_1', 'floor_4', 'toa/floor_2', 'tob/floor_3', 'wall_h', 'toa/wall_h', 'tob/wall_h', 'wall_v', 'tob/wall_v', 'door']) expect(result.frames).toContain(n);
    expect(result.frames).not.toContain('extra');
    const json = JSON.parse(readFileSync(join(out, 'test.json'), 'utf8'));
    expect(json.meta.image).toMatch(/^test\.png\?v=[0-9a-f]{10}$/); // content-hashed so a cached sheet never pairs with new rects
    expect(json.frames['wall_v'].frame).toMatchObject({ w: 32, h: 32 });
    const sheet = readPng(join(out, 'test.png')) as Img;
    expect([sheet.width, sheet.height]).toEqual([json.meta.size.w, json.meta.size.h]);
    // the hand-made tob/wall_h wins over the recolour
    const f = json.frames['tob/wall_h'].frame;
    expect(Array.from(sheet.data.subarray((f.y * sheet.width + f.x) * 4, (f.y * sheet.width + f.x) * 4 + 3))).toEqual([1, 2, 3]);
    // frames never overlap
    const rects = Object.values(json.frames as Record<string, { frame: { x: number; y: number; w: number; h: number } }>).map((v) => v.frame);
    for (const a of rects) for (const b of rects) if (a !== b) expect(a.x >= b.x + b.w || b.x >= a.x + a.w || a.y >= b.y + b.h || b.y >= a.y + a.h).toBe(true);
  });
});
