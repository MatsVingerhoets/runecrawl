/**
 * Dev-only spec viewer: renders the art specs (art/CONTENT-KIT.md, art/ROOM-KIT.md) as a page so the
 * owner can read them in the browser. Hex codes get a colour swatch; the kit reference sheet sits on top.
 */
import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import contentKit from '../../../art/CONTENT-KIT.md?raw';
import roomKit from '../../../art/ROOM-KIT.md?raw';
import fogOfWar from '../../../art/FOG-OF-WAR.md?raw';

const SPECS: Record<string, { title: string; md: string; sheet: string; gallery?: boolean }> = {
  '/content-kit': { title: 'Content kit', md: contentKit, sheet: '/art/kit-room-combos-x3.png', gallery: true },
  '/room-kit': { title: 'Room kit', md: roomKit, sheet: '/art/kit-wear-x3.png' },
  '/fog-of-war': { title: 'Fog of war', md: fogOfWar, sheet: '/art/content-scene-x1.png' },
};

interface GalleryItem { name: string; w: number; h: number; screenW: number; screenH: number; note: string }

/** Every content sprite in the manifest, magnified and inside the reference room (written by scripts/content-sheet.mjs). */
function Gallery() {
  const [items, setItems] = useState<GalleryItem[]>([]);
  useEffect(() => { fetch('/art/content/index.json').then((r) => (r.ok ? r.json() : [])).then(setItems).catch(() => setItems([])); }, []);
  return (
    <section className="gallery">
      <h2>Sprites so far</h2>
      {items.length === 0 && <p>No content sprites yet.</p>}
      {items.map((it) => (
        <div key={it.name} className="card">
          <img src={`/art/content/${it.name}-room.png`} alt={`${it.name} in a room`} width={320} height={320} />
          <img src={`/art/content/${it.name}.png`} alt={it.name} width={it.w * 8} height={it.h * 8} />
          <div className="meta">
            <code>{it.name}</code>
            <p>{it.w} × {it.h} authored, {it.screenW} × {it.screenH} on screen</p>
            <p>{it.note}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
export const SPEC_ROUTES = Object.keys(SPECS);

/** `<code>#rrggbb</code>` → the same with a swatch in front, so the palette tables show their colours. */
function swatches(html: string): string {
  return html.replace(/<code>(#[0-9a-f]{6})<\/code>/gi, (_m, hex: string) => `<code><i class="sw" style="background:${hex}"></i>${hex}</code>`);
}

export function SpecPage({ path }: { path: string }) {
  const spec = SPECS[path] ?? SPECS['/content-kit']!;
  const html = useMemo(() => swatches(marked.parse(spec.md, { async: false })), [spec.md]);
  return (
    <main className="spec">
      <nav>
        {SPEC_ROUTES.map((r) => (
          <a key={r} href={r} className={r === path ? 'current' : undefined}>{SPECS[r]!.title}</a>
        ))}
        <a href="/design">Design system</a>
        <a href="/preview">Preview board</a>
      </nav>
      <article dangerouslySetInnerHTML={{ __html: html }} />
      {spec.gallery && <Gallery />}
      <figure>
        <h2>Reference sheet</h2>
        <img src={spec.sheet} alt={`${spec.title} reference sheet`} />
        <figcaption>The approved kit rendered at 3× ({spec.sheet}) — the source of truth every content sprite is compared with.</figcaption>
      </figure>
    </main>
  );
}
