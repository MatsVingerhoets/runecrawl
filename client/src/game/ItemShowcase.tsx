import type { Rarity } from '@runecrawl/shared';
import { useEffect, useRef } from 'react';
import { analyseSprite, SHOWCASE_TIERS, showcaseColors, showcaseFrame, STEP_MS, SUB, type Cell, type ShowcaseLook } from './itemShowcase';

/** The canvas in sprite cells (3 screen px each, like the 48-px icon at 144 px) and where the sprite sits in it. */
const CELL = 3, W = 56, H = 54, SIZE = 48, OX = (W - SIZE) / 2, OY = (H - SIZE) / 2;

/**
 * The modal's big item sprite with the Item Showcase around it (itemShowcase.ts): the icon itself never moves; a glow
 * and a mote canvas sit under it and a sparkle canvas over it. `prefers-reduced-motion` gets the glow only, standing still.
 * `look` overrides the rarity's look (dev experiments only).
 */
export function ItemShowcase({ src, item, rarity, look }: { src: string; item: string; rarity: Rarity; look?: ShowcaseLook }) {
  const lookKey = JSON.stringify(look ?? {});
  const glow = useRef<HTMLCanvasElement>(null);
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let raf = 0, stopped = false;
    const img = new Image();
    img.onload = () => {
      if (stopped || !glow.current || !back.current || !front.current) return;
      const probe = document.createElement('canvas');
      probe.width = probe.height = SIZE;
      const p = probe.getContext('2d')!;
      p.imageSmoothingEnabled = false;
      p.drawImage(img, 0, 0, SIZE, SIZE);
      const sprite = analyseSprite(p.getImageData(0, 0, SIZE, SIZE).data, SIZE);
      const over = JSON.parse(lookKey) as ShowcaseLook;
      const colors = { ...showcaseColors(item, sprite, rarity), ...(over.aura ? { aura: over.aura } : {}) };
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const base = { ...SHOWCASE_TIERS[rarity], ...over.tier };
      const tier = still ? { ...base, sparkles: 0, glints: 0, motes: 0 } : base;
      const seed = [...item].reduce((h, c) => h * 31 + c.charCodeAt(0), 7);
      // one ImageData per frame (a fillRect per cell was slow in the headless capture). Later cells are composited OVER
      // earlier ones: overwriting let a fading mote replace the aura/disc cell under it with a near-transparent one,
      // punching light holes (crosses, streaks) into the aura (owner). The glow canvas is in whole cells; the mote
      // canvases are SUB × finer (one canvas pixel per screen pixel) so motes rise a pixel at a time, each cell still
      // painting a full cell-sized block unless it gives its own size in screen pixels (sparks)
      const paint = (c: HTMLCanvasElement, cells: Cell[], sub: number) => {
        const ctx = c.getContext('2d')!, img = ctx.createImageData(c.width, c.height), d = img.data, cw = c.width, ch = c.height;
        for (const { x, y, rgb, a, w: bw = sub, h: bh = sub } of cells) {
          const fx = Math.round(x * sub), fy = Math.round(y * sub);
          for (let py = Math.max(0, fy); py < Math.min(ch, fy + bh); py++) for (let px = Math.max(0, fx); px < Math.min(cw, fx + bw); px++) {
            const i = (py * cw + px) * 4, da = d[i + 3]! / 255, out = a + da * (1 - a);
            if (out <= 0) continue;
            for (let k = 0; k < 3; k++) d[i + k] = (rgb[k]! * a + d[i + k]! * da * (1 - a)) / out;
            d[i + 3] = out * 255;
          }
        }
        ctx.putImageData(img, 0, 0);
      };
      let last = -1;
      const frame = (now: number) => {
        const step = Math.floor(now / STEP_MS);
        if (step !== last) {
          last = step;
          const f = showcaseFrame(now, tier, sprite, colors, W, H, OX, OY, seed);
          paint(glow.current!, f.glow, 1);
          paint(back.current!, f.back, SUB);
          paint(front.current!, f.front, SUB);
        }
        if (!still && !stopped) raf = requestAnimationFrame(frame);
      };
      frame(0);
      if (!still) raf = requestAnimationFrame(frame);
    };
    img.src = src;
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }, [src, item, rarity, lookKey]);

  const box = { width: W * CELL, height: H * CELL };
  return (
    <span className="item-showcase" style={box}>
      <canvas ref={glow} width={W} height={H} aria-hidden="true" style={box} />
      <canvas ref={back} width={W * SUB} height={H * SUB} aria-hidden="true" style={box} />
      <img src={src} alt="" style={{ left: OX * CELL, top: OY * CELL }} />
      <canvas ref={front} width={W * SUB} height={H * SUB} aria-hidden="true" style={box} />
    </span>
  );
}
