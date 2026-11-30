import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Rarity } from '@runecrawl/shared';
import { ItemShowcase } from './ItemShowcase';
import { BUTTON_MIN, buttonArt, CREST_RISE, DIVIDER_MIN, dividerArt, MODAL_COLORS, MODAL_MIN, modalArt, PANEL_MIN, panelArt, PLAQUE_MIN, plaqueArt, STAGE, stageArt, type ArtGrid, type ButtonLook } from './modalFrame';

/** 1 art px = 2 screen px, the board's density (owner, 2026-10-01). */
const SCALE = 2;

interface PixelBoxProps {
  /** Builds the art for a W × H art-px box; may return extra rows above the box (`rise`). */
  art: (w: number, h: number) => ArtGrid;
  /** Art rows the art reaches above the box (the frame's gem crest). */
  rise?: number;
  min?: { w: number; h: number };
  /** Nudges the box onto whole screen px (a centred box in an odd-width viewport lands on .5 px and blurs the art). */
  snap?: boolean;
  className: string;
  children?: ReactNode;
}

/**
 * A DOM box with generated pixel art behind its children (item-modal-01/02): the art is built for the box's real size
 * and painted into a canvas at ×2, so nothing stretches or repeats. The width fills the parent and snaps down to whole
 * art px; the height follows the content and snaps up the same way.
 */
function PixelBox({ art, rise = 0, min = { w: 1, h: 1 }, snap = false, className, children }: PixelBoxProps) {
  const outer = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const box = useRef<HTMLSpanElement>(null);
  const shift = useRef({ x: 0, y: 0 });

  useLayoutEffect(() => {
    const o = outer.current, i = inner.current;
    if (!o || !i) return;
    const measure = () => {
      const w = Math.max(min.w, Math.floor(o.clientWidth / SCALE));
      const h = Math.max(min.h, Math.ceil(i.scrollHeight / SCALE));
      setSize((a) => (a && a.w === w && a.h === h ? a : { w, h }));
      const b = box.current;
      if (snap && b) {
        const r = b.getBoundingClientRect(), s = shift.current;
        s.x = Math.round(r.left - s.x) - (r.left - s.x);
        s.y = Math.round(r.top - s.y) - (r.top - s.y);
        b.style.transform = s.x || s.y ? `translate(${s.x}px, ${s.y}px)` : '';
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    if (snap) { window.addEventListener('resize', measure); document.addEventListener('animationend', measure); } // the modal's scale-in moves the box
    return () => { ro.disconnect(); window.removeEventListener('resize', measure); document.removeEventListener('animationend', measure); };
  }, [min.w, min.h, snap]);

  useLayoutEffect(() => {
    const c = canvas.current;
    if (!c || !size) return;
    const grid = art(size.w, size.h);
    c.width = grid[0]!.length;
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
  }, [art, size]);

  return (
    // spans (display: block in CSS) so a PixelBox may sit inside a <button>
    <span ref={outer} className={className}>
      <span ref={box} className="pixel-box" style={size ? { width: size.w * SCALE, minHeight: size.h * SCALE } : undefined}>
        <canvas
          ref={canvas}
          className="pixel-box-art"
          aria-hidden="true"
          style={size ? { width: size.w * SCALE, height: (size.h + rise) * SCALE, top: -rise * SCALE } : { display: 'none' }}
        />
        <span ref={inner} className="pixel-box-content">{children}</span>
      </span>
    </span>
  );
}

/** The item-use modal's frame (item-modal-01): stone border, iron plates, gem crest, worn page, brass accents. */
export function ModalFrame({ children }: { children?: ReactNode }) {
  return <PixelBox art={modalArt} rise={CREST_RISE} min={MODAL_MIN} snap className="modal-frame">{children}</PixelBox>;
}

/** The name plaque at the top of the modal (item-modal-02): brass-trimmed light parchment, chamfered corners. */
export function ModalPlaque({ children }: { children?: ReactNode }) {
  return <PixelBox art={plaqueArt} min={PLAQUE_MIN} className="modal-plaque">{children}</PixelBox>;
}

/** The big item sprite on its stage (item-modal-02): halo + corner ticks behind the icon at 144 px (24-px icons ×6, 48-px RD icons ×3), nearest-neighbour, presented by the Item Showcase (item-anim-01). */
export function ModalSprite({ src, item, rarity = 'common' }: { src: string; item: string; rarity?: Rarity }) {
  return (
    <PixelBox art={stageArt} min={STAGE} className="modal-sprite">
      <ItemShowcase src={src} item={item} rarity={rarity} />
    </PixelBox>
  );
}

/** The description panel (item-modal-02): the item's 1–3 sentences, pressed into the page. */
export function ModalPanel({ children }: { children?: ReactNode }) {
  return <PixelBox art={panelArt} min={PANEL_MIN} className="modal-panel">{children}</PixelBox>;
}

/** The divider under the description (item-modal-02): engraved line, small brass diamond in the middle. */
export function ModalDivider() {
  return <PixelBox art={dividerArt} min={DIVIDER_MIN} className="modal-divider" />;
}

interface ModalButtonProps {
  look: Exclude<ButtonLook, 'disabled'>;
  disabled?: boolean;
  onClick?: () => void;
  children: ReactNode;
  /** dev captures: show the pressed / hover face without a pointer */
  forcePressed?: boolean;
  forceHover?: boolean;
  /** `submit` inside a real form (the Keycloak login theme posts to Keycloak) */
  type?: 'button' | 'submit';
}

/**
 * A modal button (item-modal-02): Use item (red, brass trim) or Cancel (dark brown); disabled = flat hatched stone. The
 * face lights up one shade under a mouse (not on touch, where hover would stick), sinks while pressed (pointer or
 * Space / Enter held); focus draws no ring (owner 2026-10-22: "the box should never be visible at all").
 */
export function ModalButton({ look, disabled = false, onClick, children, forcePressed = false, forceHover = false, type = 'button' }: ModalButtonProps) {
  const [down, setDown] = useState(false);
  const [over, setOver] = useState(false);
  const pressed = (down || forcePressed) && !disabled;
  const hover = over || forceHover;
  const art = useMemo(() => buttonArt(disabled ? 'disabled' : look, pressed, hover), [look, disabled, pressed, hover]);
  const up = () => setDown(false);
  return (
    <button
      type={type}
      className={`modal-button modal-button-${disabled ? 'disabled' : look}${pressed ? ' is-pressed' : ''}`}
      disabled={disabled}
      aria-disabled={disabled}
      onClick={onClick}
      onPointerDown={() => setDown(true)}
      onPointerUp={up}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOver(true); }}
      onPointerLeave={() => { up(); setOver(false); }}
      onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') setDown(true); }}
      onKeyUp={up}
      onBlur={up}
    >
      <PixelBox art={art} min={BUTTON_MIN} className="modal-button-art">{children}</PixelBox>
    </button>
  );
}
