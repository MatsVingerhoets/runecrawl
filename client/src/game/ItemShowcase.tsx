import type { Rarity } from '@runecrawl/shared';
import { useEffect, useRef } from 'react';
import { analyseSprite, SHOWCASE_TIERS, showcaseColors, showcaseFrame, STEP_MS, type Cell } from './itemShowcase';

/** The canvas in sprite cells (3 screen px each, like the 48-px icon at 144 px) and where the sprite sits in it. */
const CELL = 3, W = 56, H = 54, SIZE = 48, OX = (W - SIZE) / 2, OY = (H - SIZE) / 2;

/**
 * The modal's big item sprite with the Item Showcase around it (itemShowcase.ts): the icon is never redrawn, it only
 * bobs in whole sprite pixels (owner, like the board portal); a glow canvas sits under it and a sparkle canvas over it.
 * `prefers-reduced-motion` gets the glow only, standing still.
 */
export function ItemShowcase({ src, item, rarity }: { src: string; item: string; rarity: Rarity }) {
  const back = useRef<HTMLCanvasElement>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const icon = useRef<HTMLImageElement>(null);

  useEffect(() => {
    let raf = 0, stopped = false;
    const img = new Image();
    img.onload = () => {
      if (stopped || !back.current || !front.current) return;
      const probe = document.createElement('canvas');
      probe.width = probe.height = SIZE;
      const p = probe.getContext('2d')!;
      p.imageSmoothingEnabled = false;
      p.drawImage(img, 0, 0, SIZE, SIZE);
      const sprite = analyseSprite(p.getImageData(0, 0, SIZE, SIZE).data, SIZE);
      const colors = showcaseColors(item, sprite, rarity);
      const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const tier = still ? { ...SHOWCASE_TIERS[rarity], sparkles: 0, sweep: 0, glints: 0, motes: 0 } : SHOWCASE_TIERS[rarity];
      const seed = [...item].reduce((h, c) => h * 31 + c.charCodeAt(0), 7);
      // one ImageData per frame (a fillRect per cell was slow in the headless capture); cells blend over the ones
      // before them (rays → light → aura → motes), like layers
      const paint = (c: HTMLCanvasElement, cells: Cell[]) => {
        const ctx = c.getContext('2d')!, data = ctx.createImageData(W, H), d = data.data;
        for (const { x, y, rgb, a } of cells) {
          const i = (y * W + x) * 4, da = d[i + 3]! / 255, oa = a + da * (1 - a);
          if (oa <= 0) continue;
          for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round((rgb[ch]! * a + d[i + ch]! * da * (1 - a)) / oa);
          d[i + 3] = Math.round(oa * 255);
        }
        ctx.putImageData(data, 0, 0);
      };
      let last = -1;
      const frame = (now: number) => {
        const step = Math.floor(now / STEP_MS);
        if (step !== last) {
          last = step;
          const f = showcaseFrame(now, tier, sprite, colors, W, H, OX, OY, seed);
          paint(back.current!, f.back);
          if (icon.current) icon.current.style.top = `${(OY - f.lift) * CELL}px`; // the bob: whole sprite pixels
          paint(front.current!, f.front);
        }
        if (!still && !stopped) raf = requestAnimationFrame(frame);
      };
      frame(0);
      if (!still) raf = requestAnimationFrame(frame);
    };
    img.src = src;
    return () => { stopped = true; cancelAnimationFrame(raf); };
  }, [src, item, rarity]);

  const box = { width: W * CELL, height: H * CELL };
  return (
    <span className="item-showcase" style={box}>
      <canvas ref={back} width={W} height={H} aria-hidden="true" style={box} />
      <img ref={icon} src={src} alt="" style={{ left: OX * CELL, top: OY * CELL }} />
      <canvas ref={front} width={W} height={H} aria-hidden="true" style={box} />
    </span>
  );
}
