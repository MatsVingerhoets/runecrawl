// task-pool-04 mock kit (owner 2026-11-12: "come back to me with 5-10 different mockups"): shared drawing helpers for the
// multi-boss room idea pages, so every idea is shown the same way — the same three sample rooms, the real empty room render,
// the bosses' real board frames, idles (6 fps) and floor shadows, and the hero where he stands on the board.
//
//   <script src="multi-mock-kit.js"></script>
//   <script>MultiMock.page('Title', 'intro html', [{ title, note, draw(g, room, tick, kit) }, …]);</script>
//
// Coordinates are the board's: one room cell is 160 × 160 px, drawn at SCALE×; `g` is already translated so (0, 0) is the
// cell's top-left and there are 16 px of headroom above it (tall bosses rise over the top wall). The floor a boss may use is
// about x 20–140, y 40–100; the enemy contact line is y = 80, centre x = 80; the hero stands at (80, 136).
// The top wall band is y 0–30 (carved panels at x 22–48 and x 110–138, a plain recess at x 58–102).
(function () {
  const DARK = '#1e1712', SCALE = +(new URLSearchParams(location.search).get('s') ?? 3), FPS = 6; // ?s=2: smaller rooms (headless captures drop canvases on big pages)
  const ROOMS = [
    { id: 'mzv', title: 'Zulrah + Vorkath', keys: ['vorkath', 'zulrah'], names: { vorkath: 'Vorkath', zulrah: 'Zulrah' } },
    { id: 'mhb', title: 'Venom: Hydra + Araxxor', keys: ['araxxor', 'hydra'], names: { araxxor: 'Araxxor', hydra: 'Alchemical Hydra' } },
    { id: 'myg', title: 'God Wars: Graardor + Zilyana + K\'ril', keys: ['graardor', 'zilyana', 'kril'], names: { graardor: 'General Graardor', zilyana: 'Commander Zilyana', kril: "K'ril Tsutsaroth" } },
  ];
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('missing ' + src)); i.src = src; });
  const ready = Promise.all([
    load('/art/raid-room-empty-bg-v1.png'), load('/tiles/bosses.png'), fetch('/tiles/bosses.json').then((r) => r.json()),
    fetch('/art/multi-rooms-v1.json').then((r) => r.json()), load('/tiles/dungeon-ii.png'), fetch('/tiles/dungeon-ii-tiles.txt').then((r) => r.text()),
  ]).then(([bg, atlas, json, rooms, tiles, txt]) => {
    const knight = txt.split('\n').find((l) => l.startsWith('knight_m_idle_anim_f0 ')).split(' ').map(Number);
    const rect = (key, n) => json.frames[`enemy_${key}_f${String(n).padStart(2, '0')}`]?.frame;
    const count = (key) => { let n = 0; while (rect(key, n)) n++; return n; };
    const cache = new Map();
    /** one frame of a boss as its own canvas; opts.dim 0–1 darkens it, opts.tint '#rrggbb' + opts.tintAlpha recolours it (a flat silhouette at 1) */
    const sprite = (key, n, opts = {}) => {
      const id = [key, n, opts.dim ?? 0, opts.tint ?? '', opts.tintAlpha ?? 0].join('|'); let c = cache.get(id); if (c) return c;
      const f = rect(key, n); c = document.createElement('canvas'); c.width = f.w; c.height = f.h; const cg = c.getContext('2d');
      cg.drawImage(atlas, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
      cg.globalCompositeOperation = 'source-atop';
      if (opts.dim) { cg.fillStyle = DARK; cg.globalAlpha = opts.dim; cg.fillRect(0, 0, f.w, f.h); }
      if (opts.tint) { cg.fillStyle = opts.tint; cg.globalAlpha = opts.tintAlpha ?? 1; cg.fillRect(0, 0, f.w, f.h); }
      cache.set(id, c); return c;
    };
    const kit = {
      DARK, SCALE, ROOMS, bg, atlas,
      size: (key) => ({ w: rect(key, 0).w, h: rect(key, 0).h }),
      sprite, count,
      /** the boss's own floor shadow, as the board draws it; (cx, cy) = the boss's bottom-centre */
      shadow(g, key, cx, cy) {
        const sh = rooms.shadows[key]; if (sh === false) return;
        const w = rect(key, 0).w, x0 = cx - Math.floor(w / 2);
        g.fillStyle = 'rgba(0,0,0,0.4)';
        for (const foot of [].concat(sh ?? { x: 0, w })) {
          const rx = foot.w / 2 + 2, ry = foot.ry ?? 3, up = foot.ry ?? 2, mx = x0 + foot.x + foot.w / 2, my = cy - 1 - (foot.lift ?? 0);
          for (let dy = -up; dy <= ry; dy++) { const half = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / (ry + 0.5)) ** 2))); if (half > 0) g.fillRect(Math.round(mx - half), my + dy, 2 * half, 1); }
        }
      },
      /** a boss standing with its bottom-centre on (cx, cy), playing its idle. opts: { dim, tint, tintAlpha, shadow = true, frame (fixed frame number), clip: {x, y, w, h} in cell px (only that part of the cell is drawn) } */
      boss(g, key, tick, cx, cy, opts = {}) {
        const c = sprite(key, opts.frame ?? tick % count(key), opts);
        g.save();
        if (opts.clip) { g.beginPath(); g.rect(opts.clip.x, opts.clip.y, opts.clip.w, opts.clip.h); g.clip(); }
        if (opts.shadow !== false) kit.shadow(g, key, cx, cy);
        g.drawImage(c, cx - Math.floor(c.width / 2), cy - c.height);
        g.restore();
      },
      /** a piece of a boss's frame 0 at native size (e.g. its head for a portrait): source rect (sx, sy, sw, sh) inside the frame → (dx, dy) in the cell */
      crop(g, key, sx, sy, sw, sh, dx, dy, opts = {}) { g.drawImage(sprite(key, opts.frame ?? 0, opts), sx, sy, sw, sh, dx, dy, sw, sh); },
      /** the hero where he stands on the board (a stand-in knight) */
      hero(g) { const [, x, y, w, h] = knight; g.drawImage(tiles, x, y, w, h, 80 - w, 138 - 2 * h, 2 * w, 2 * h); },
      /** a 160 × 176 room canvas (SCALE×) appended to `el`; draw(g, tick) is called 6 times a second on the empty room */
      room(el, draw, scale = SCALE) {
        const cv = document.createElement('canvas'); cv.width = 160 * scale; cv.height = 176 * scale; cv.style.imageRendering = 'pixelated'; cv.style.display = 'block'; el.appendChild(cv);
        const g = cv.getContext('2d'); g.imageSmoothingEnabled = false; let tick = 0;
        const step = () => { g.setTransform(scale, 0, 0, scale, 0, 16 * scale); g.clearRect(0, -16, 160, 176); g.drawImage(bg, 0, 0); try { draw(g, tick); } catch (e) { if (!cv.dataset.err) { cv.dataset.err = String(e); console.error(e); } } tick++; };
        step(); setInterval(step, 1000 / FPS); return cv;
      },
    };
    return kit;
  });
  window.MultiMock = {
    ready, ROOMS,
    /** a whole idea page: one row per sample room, one column per idea. idea = { title, note (html), draw(g, room, tick, kit), hero = true, extra(td, room, kit) — optional extra DOM under the room (e.g. the modal it opens) } */
    page(title, intro, ideas) {
      document.title = title;
      const style = document.createElement('style');
      style.textContent = 'body{background:#151110;color:#d8c8b0;font:14px system-ui,sans-serif;margin:24px}table{border-collapse:separate;border-spacing:18px 12px}th{text-align:left;vertical-align:top;max-width:480px;font-weight:400}th b{font-size:16px;color:#f0dcb4}td{vertical-align:top}td.room{max-width:120px;font-weight:600;padding-top:60px}.err{color:#ff8a6a}';
      document.head.appendChild(style);
      document.body.insertAdjacentHTML('beforeend', `<h2>${title}</h2><p>${intro}</p><table id="mm"><tr><th></th>${ideas.map((i) => `<th><b>${i.title}</b><br>${i.note ?? ''}</th>`).join('')}</tr></table>`);
      return ready.then((kit) => {
        for (const room of ROOMS) {
          const tr = document.createElement('tr'); tr.innerHTML = `<td class="room">${room.title}</td>`; document.getElementById('mm').appendChild(tr);
          for (const idea of ideas) {
            const td = document.createElement('td'); tr.appendChild(td);
            kit.room(td, (g, tick) => { idea.draw(g, room, tick, kit); if (idea.hero !== false) kit.hero(g); });
            if (idea.extra) idea.extra(td, room, kit);
          }
        }
        window.__mockReady = true;
      }).catch((e) => { document.body.insertAdjacentHTML('beforeend', `<p class="err">${e.stack || e}</p>`); window.__mockReady = 'error: ' + e; });
    },
  };
})();
