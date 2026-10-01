import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { CREST_RISE, MODAL_COLORS, MODAL_MIN, modalArt } from './modalFrame';

/** 1 art px = 2 screen px, the board's density (owner, 2026-10-01). */
const SCALE = 2;

/**
 * The item-use modal's pixel-art frame (ticket item-modal-01) as a DOM box: the frame is generated for the box's real
 * size (`modalArt`) and painted into a canvas behind the children at ×2, so the stone, page wear and accents never
 * stretch or repeat. The box width snaps to whole art px; its height follows the content and snaps the same way.
 */
export function ModalFrame({ children, className }: { children?: ReactNode; className?: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [art, setArt] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const w = Math.max(MODAL_MIN.w, Math.floor(o.clientWidth / SCALE));
      const h = Math.max(MODAL_MIN.h, Math.ceil(i.scrollHeight / SCALE));
      setArt((a) => (a && a.w === w && a.h === h ? a : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c || !art) return;
    const grid = modalArt(art.w, art.h);
    c.width = art.w;
    c.height = grid.length;
    const ctx = c.getContext('2d')!;
    const img = ctx.createImageData(c.width, c.height);
    grid.forEach((row, y) => row.forEach((k, x) => {
      if (!k) return;
      const hex = MODAL_COLORS[k]!, o = (y * c.width + x) * 4;
      img.data[o] = parseInt(hex.slice(1, 3), 16);
      img.data[o + 1] = parseInt(hex.slice(3, 5), 16);
      img.data[o + 2] = parseInt(hex.slice(5, 7), 16);
      img.data[o + 3] = 255;
    }));
    ctx.putImageData(img, 0, 0);
  }, [art]);

  return (
    <div ref={outer} className={`modal-frame${className ? ` ${className}` : ''}`}>
      <div className="modal-frame-box" style={art ? { width: art.w * SCALE, minHeight: art.h * SCALE } : undefined}>
        <canvas
          ref={canvas}
          className="modal-frame-art"
          aria-hidden="true"
          style={art ? { width: art.w * SCALE, height: (art.h + CREST_RISE) * SCALE, top: -CREST_RISE * SCALE } : { display: 'none' }}
        />
        <div ref={inner} className="modal-frame-content">{children}</div>
      </div>
    </div>
  );
}
