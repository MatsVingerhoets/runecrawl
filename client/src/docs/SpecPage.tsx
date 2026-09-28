/**
 * Dev-only spec viewer: renders the art specs (art/CONTENT-KIT.md, art/ROOM-KIT.md) as a page so the
 * owner can read them in the browser. Hex codes get a colour swatch; the kit reference sheet sits on top.
 */
import { useMemo } from 'react';
import { marked } from 'marked';
import contentKit from '../../../art/CONTENT-KIT.md?raw';
import roomKit from '../../../art/ROOM-KIT.md?raw';

const SPECS: Record<string, { title: string; md: string; sheet: string }> = {
  '/content-kit': { title: 'Content kit', md: contentKit, sheet: '/art/kit-room-combos-x3.png' },
  '/room-kit': { title: 'Room kit', md: roomKit, sheet: '/art/kit-wear-x3.png' },
};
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
        <a href="/preview">Preview board</a>
      </nav>
      <article dangerouslySetInnerHTML={{ __html: html }} />
      <figure>
        <h2>Reference sheet</h2>
        <img src={spec.sheet} alt={`${spec.title} reference sheet`} />
        <figcaption>The approved kit rendered at 3× ({spec.sheet}) — the source of truth every content sprite is compared with.</figcaption>
      </figure>
    </main>
  );
}
