/**
 * Dev-only design-system page (/design, owner 2026-10-03: "a design system page where I can see all the sprites made in
 * a grid-like fashion"). Reads client/public/art/design/index.json (written by scripts/design-index.mjs during
 * `npm run art:build`): every sprite from art/manifest.json plus the UI sprites, grouped into sections and families, and
 * the two palettes; each sprite's PNG is inlined in the index as a data URI so the page is one request, not 250. Items
 * are listed from the registry so an item without its own icon shows the stand-in and says so.
 */
import { useEffect, useMemo, useState } from 'react';
import { ITEMS, KEY_METALS } from '@runecrawl/shared';
import { hasOwnIcon, itemIcon } from '../game/itemIcon';

interface Sprite { name: string; family: string; section: string; w: number; h: number; screenW: number; screenH: number; note: string; data: string }
interface Family { id: string; section: string; hero: string; members: string[] }
interface Section { id: string; title: string; blurb: string; collapsed: boolean }
interface Palette { id: string; title: string; rows: { label: string; hex: string[] }[] }
interface Index { sections: Section[]; families: Family[]; sprites: Sprite[]; palettes: Palette[] }

/** Display scale: fill about 128 px without going past 4× (icons 24 → 96, tiles 32 → 128, the Warden 40×48 → 2×). */
const zoomFor = (s: Sprite) => Math.max(1, Math.min(4, Math.floor(128 / Math.max(s.w, s.h))));

function SpriteImg({ s, zoom, title }: { s: Sprite; zoom: number; title?: string }) {
  return <img src={s.data} alt={s.name} title={title ?? s.name} width={s.w * zoom} height={s.h * zoom} loading="lazy" />;
}

/** One family card: the hero sprite large, the frames / states / parts as a strip underneath. */
function FamilyCard({ fam, byName }: { fam: Family; byName: Map<string, Sprite> }) {
  const hero = byName.get(fam.hero)!;
  const rest = fam.members.filter((m) => m !== fam.hero).map((m) => byName.get(m)!);
  return (
    <div className="design-card">
      <div className="design-stage"><SpriteImg s={hero} zoom={zoomFor(hero)} /></div>
      <code className="design-name">{fam.id}</code>
      <p className="design-size">{hero.w} × {hero.h} px{hero.screenW !== hero.w ? ` → ${hero.screenW} × ${hero.screenH} on screen` : ''}{rest.length ? ` · ${rest.length} more` : ''}</p>
      {rest.length > 0 && (
        <div className="design-strip">
          {rest.map((s) => <SpriteImg key={s.name} s={s} zoom={Math.max(1, Math.min(2, Math.floor(40 / Math.max(s.w, s.h))))} title={s.name.slice(fam.id.length + 1) || s.name} />)}
        </div>
      )}
      {hero.note && <p className="design-note">{hero.note}</p>}
    </div>
  );
}

/** The item grid: every registry item in a hotbar slot at hotbar scale, its two smaller sizes beside it. */
function ItemGrid({ byName }: { byName: Map<string, Sprite> }) {
  // the icon's PNG comes from the index when it is there (one request for the whole page), else from /art/ui
  const icon = (id: string, size: '' | '_m' | '_s') => { const url = itemIcon(id, size); return byName.get(url.slice('/art/ui/'.length, -'.png'.length))?.data ?? url; };
  const ids = [...KEY_METALS.map((m) => `key:${m}`), ...Object.keys(ITEMS)];
  return (
    <div className="design-grid design-grid-items">
      {ids.map((id) => {
        const def = ITEMS[id];
        const name = def?.name ?? `${id.slice(4, 5).toUpperCase()}${id.slice(5)} Key`;
        const own = hasOwnIcon(id);
        return (
          <div key={id} className={`design-card design-item${own ? '' : ' is-standin'}`}>
            <div className="design-slot-row">
              <span className="design-slot"><img src={icon(id, '')} alt="" width={48} height={48} /></span>
              <span className="design-slot design-slot-m"><img src={icon(id, '_m')} alt="" width={40} height={40} /></span>
              <span className="design-slot design-slot-s"><img src={icon(id, '_s')} alt="" width={32} height={32} /></span>
            </div>
            <strong className="design-item-name">{name}</strong>
            <p className="design-size">{def?.rarity ?? 'common'}{own ? '' : ' · stand-in, not drawn yet'}</p>
          </div>
        );
      })}
    </div>
  );
}

function PaletteBlock({ p }: { p: Palette }) {
  return (
    <div className="design-palette">
      <h3>{p.title}</h3>
      {p.rows.map((r) => (
        <div key={r.label} className="design-palette-row">
          <span className="design-palette-label">{r.label}</span>
          {r.hex.map((h) => <i key={h} className="design-swatch" style={{ background: h }} title={h} />)}
        </div>
      ))}
    </div>
  );
}

export function DesignPage() {
  const [index, setIndex] = useState<Index | null>(null);
  useEffect(() => { fetch('/art/design/index.json').then((r) => (r.ok ? r.json() : null)).then(setIndex).catch(() => setIndex(null)); }, []);
  const byName = useMemo(() => new Map((index?.sprites ?? []).map((s) => [s.name, s])), [index]);
  return (
    <main className="spec design">
      <nav>
        <a href="/design" className="current">Design system</a>
        <a href="/content-kit">Content kit</a>
        <a href="/room-kit">Room kit</a>
        <a href="/fog-of-war">Fog of war</a>
        <a href="/preview">Preview board</a>
      </nav>
      <article>
        <h1>RuneCrawl design system</h1>
        <p className="design-lead">Every sprite made for the game, at pixel scale. Sections follow the art specs; a family card shows a sprite with its frames, states and parts. Rebuilt by <code>npm run art:build</code>.</p>
      </article>
      {index === null ? <p className="design-empty">Loading the sprite index…</p> : (
        <>
          <section className="design-section" id="palettes">
            <h2>Palettes</h2>
            <div className="design-palettes">{index.palettes.map((p) => <PaletteBlock key={p.id} p={p} />)}</div>
          </section>
          {index.sections.map((sec) => {
            const fams = index.families.filter((f) => f.section === sec.id);
            if (sec.id === 'items') {
              return (
                <section key={sec.id} className="design-section" id={sec.id}>
                  <h2>{sec.title} <small>{Object.keys(ITEMS).length + KEY_METALS.length} items</small></h2>
                  <p className="design-blurb">{sec.blurb}</p>
                  <ItemGrid byName={byName} />
                </section>
              );
            }
            const body = (
              <>
                <p className="design-blurb">{sec.blurb}</p>
                <div className={`design-grid${sec.id === 'overlays' ? ' design-grid-small' : ''}`}>
                  {fams.map((f) => <FamilyCard key={f.id} fam={f} byName={byName} />)}
                </div>
              </>
            );
            return sec.collapsed ? (
              <details key={sec.id} className="design-section" id={sec.id}>
                <summary><h2>{sec.title} <small>{fams.length} sprites</small></h2></summary>
                {body}
              </details>
            ) : (
              <section key={sec.id} className="design-section" id={sec.id}>
                <h2>{sec.title} <small>{fams.length} families</small></h2>
                {body}
              </section>
            );
          })}
        </>
      )}
    </main>
  );
}
