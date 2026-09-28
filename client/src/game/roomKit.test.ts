import { describe, expect, it } from 'vitest';
import { CELL, CLEAR_RECT, CONTENT_SLOT, contentParts, CORRIDOR_FLOOR, CORRIDOR_H, CORRIDOR_V, CORRIDOR_WALL, cornerDamage, corridorOverlayParts, corridorParts, corridorWearFor, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT, floorDamage, FLOORS, floorVariantFor, GAP, hash, overlayParts, PITCH, roomParts, WALL, WALL_TOP, wallDamage, WEAR, WEAR_ZONES, wearLevelFor, type Part } from './roomKit';

const closed = { north: false, east: false, south: false, west: false, floorVariant: 'floor_base_01' };
const open = { north: true, east: true, south: true, west: true, floorVariant: 'floor_base_02' };

describe('roomParts', () => {
  it('assembles a closed room from a floor, four walls and four corners, in z-order', () => {
    const parts = roomParts(closed);
    expect(parts.map((p) => p.layer)).toEqual(['floor', 'wall', 'wall', 'wall', 'wall', 'corner', 'corner', 'corner', 'corner']);
    expect(parts[0]).toMatchObject({ name: 'floor_base_01', x: FLOOR_RECT.x, y: FLOOR_RECT.y });
    expect(parts.some((p) => p.layer === 'door')).toBe(false);
  });

  it('adds one door piece per open side, after everything else', () => {
    const doors = roomParts(open).filter((p) => p.layer === 'door');
    expect(doors.map((d) => d.name).sort()).toEqual(['door_bottom_01', 'door_left_01', 'door_right_01', 'door_top_01']);
    const all = roomParts(open);
    expect(all.slice(-4).every((p) => p.layer === 'door')).toBe(true);
    for (const side of ['north', 'east', 'south', 'west'] as const) {
      const one = roomParts({ ...closed, [side]: true }).filter((p) => p.layer === 'door');
      expect(one).toHaveLength(1);
    }
  });

  it('centres the doors on their wall strips and keeps them inside the strip', () => {
    const byName = Object.fromEntries(roomParts(open).map((p) => [p.name, p]));
    expect(byName.door_top_01).toMatchObject({ x: DOOR_X, y: 0, w: DOOR, h: WALL_TOP });
    expect(byName.door_bottom_01).toMatchObject({ x: DOOR_X, y: CELL - WALL, w: DOOR, h: WALL });
    expect(byName.door_left_01).toMatchObject({ x: 0, y: DOOR_Y, w: WALL, h: DOOR });
    expect(byName.door_right_01).toMatchObject({ x: CELL - WALL, y: DOOR_Y, w: WALL, h: DOOR });
    expect(DOOR_X * 2 + DOOR).toBe(CELL); // horizontally centred
    expect(DOOR_Y - WALL_TOP).toBe(CELL - WALL - (DOOR_Y + DOOR)); // vertically centred on the floor
  });

  it('never places a part outside the cell, and the walls frame the floor exactly', () => {
    for (const p of roomParts(open)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(CELL);
      // the 128px floor tile may run under the bottom strip; everything else stays inside
      if (p.layer !== 'floor') expect(p.y + p.h).toBeLessThanOrEqual(CELL);
    }
    expect(FLOOR_RECT).toEqual({ x: WALL, y: WALL_TOP, w: CELL - 2 * WALL, h: CELL - WALL_TOP - WALL });
  });
});

describe('floorVariantFor', () => {
  it('is stable for a room and stays within the available variants', () => {
    const a = floorVariantFor('toa:3,4');
    expect(a).toBe(floorVariantFor('toa:3,4'));
    expect(FLOORS).toContain(a);
    expect(floorVariantFor('x', ['only'])).toBe('only');
    expect(floorVariantFor('x', [])).toBeUndefined();
  });

  it('spreads rooms over the variants', () => {
    const seen = new Set(Array.from({ length: 49 }, (_, i) => floorVariantFor(`toa:${i % 7},${Math.floor(i / 7)}`)));
    expect(seen.size).toBe(FLOORS.length);
    expect(hash('a')).not.toBe(hash('b'));
  });
});

describe('corridorParts', () => {
  it('fills the gap between two cells exactly', () => {
    const h = corridorParts('h')[0]!;
    expect(h).toMatchObject({ name: 'corridor_horizontal_01', x: CELL, w: GAP, layer: 'corridor' });
    expect(h.x + h.w).toBe(PITCH);
    const v = corridorParts('v')[0]!;
    expect(v).toMatchObject({ name: 'corridor_vertical_01', y: CELL, h: GAP });
    expect(v.y + v.h).toBe(PITCH);
  });

  it("lines its floor up with the door pieces' clear passage (inside the 2px jambs)", () => {
    const h = corridorParts('h')[0]!;
    expect(h.y + CORRIDOR_WALL).toBe(DOOR_Y + 2);
    expect(h.y + h.h - CORRIDOR_WALL).toBe(DOOR_Y + DOOR - 2);
    const v = corridorParts('v')[0]!;
    expect(v.x + CORRIDOR_WALL).toBe(DOOR_X + 2);
    expect(v.x + v.w - CORRIDOR_WALL).toBe(DOOR_X + DOOR - 2);
  });
});

describe('corridor transitions', () => {
  it('caps both ends of the corridor, inside its rect, drawn after the base', () => {
    for (const dir of ['h', 'v'] as const) {
      const [base, a, b] = corridorParts(dir);
      expect(base!.layer).toBe('corridor');
      expect(a!.layer).toBe('transition');
      expect(b!.layer).toBe('transition');
      for (const t of [a!, b!]) {
        expect(t.x).toBeGreaterThanOrEqual(base!.x);
        expect(t.y).toBeGreaterThanOrEqual(base!.y);
        expect(t.x + t.w).toBeLessThanOrEqual(base!.x + base!.w);
        expect(t.y + t.h).toBeLessThanOrEqual(base!.y + base!.h);
      }
      if (dir === 'h') {
        expect(a).toMatchObject({ name: 'corridor_transition_left_01', x: CELL, w: WALL });
        expect(b).toMatchObject({ name: 'corridor_transition_right_01', x: PITCH - WALL, w: WALL });
      } else {
        expect(a).toMatchObject({ name: 'corridor_transition_top_01', y: CELL, h: WALL });
        expect(b).toMatchObject({ name: 'corridor_transition_bottom_01', y: PITCH - WALL, h: WALL });
      }
    }
  });
});

describe('overlayParts', () => {
  const ALL = WEAR.map((d) => d.name);
  const keys = Array.from({ length: 800 }, (_, i) => `toa:room-${i}`);
  type R = { x: number; y: number; w: number; h: number };
  const overlaps = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const doors = roomParts({ north: true, east: true, south: true, west: true, floorVariant: 'floor_base_01' }).filter((p) => p.layer === 'door');
  const def = (p: Part) => WEAR.find((d) => d.name === p.name)!;

  it('has a large set of small pieces over five zones, in the three owner groupings, plus a few big ones', () => {
    expect(WEAR.length).toBeGreaterThanOrEqual(50);
    for (const z of WEAR_ZONES) expect(WEAR.filter((d) => d.zone === z && d.size === 'small').length).toBeGreaterThanOrEqual(6);
    expect(WEAR.filter((d) => d.size === 'big').length).toBeGreaterThanOrEqual(5);
    expect(wallDamage.length + floorDamage.length + cornerDamage.length).toBe(WEAR.length);
    for (const d of WEAR) { expect(d.w).toBeLessThanOrEqual(56); expect(d.h).toBeLessThanOrEqual(56); } // ≤ 28 authored px even for the big ones
    expect(new Set(ALL).size).toBe(ALL.length);
  });

  it('assigns stable wear levels in roughly the configured shares', () => {
    const n = { clean: 0, worn: 0, weathered: 0 };
    for (const k of keys) n[wearLevelFor(k)]++;
    expect(n.clean / keys.length).toBeGreaterThan(0.09);
    expect(n.clean / keys.length).toBeLessThan(0.21);
    expect(n.weathered / keys.length).toBeGreaterThan(0.33);
    expect(n.weathered / keys.length).toBeLessThan(0.47);
    expect(wearLevelFor('toa:room-1')).toBe(wearLevelFor('toa:room-1'));
  });

  it('decorates by level: clean rooms bare, worn rooms 2–3 pieces, weathered rooms 3–5 with at most one big piece', () => {
    for (const k of keys) {
      const parts = overlayParts(k, ALL);
      const level = wearLevelFor(k);
      if (level === 'clean') expect(parts).toEqual([]);
      if (level === 'worn') { expect(parts.length).toBeGreaterThanOrEqual(1); expect(parts.length).toBeLessThanOrEqual(3); }
      if (level === 'weathered') { expect(parts.length).toBeGreaterThanOrEqual(3); expect(parts.length).toBeLessThanOrEqual(5); }
      const big = parts.filter((p) => def(p).size === 'big');
      expect(big.length).toBeLessThanOrEqual(1);
      if (big.length) expect(level).toBe('weathered');
      expect(new Set(parts.map((p) => def(p).zone)).size).toBe(parts.length); // one piece per zone
      if (parts.length) expect(def(parts[0]!).kind).toBe('mark'); // wear always starts with a solid piece
    }
    expect(keys.some((k) => overlayParts(k, ALL).some((p) => def(p).size === 'big'))).toBe(true);
  });

  it('never places a piece in the clear centre, a doorway, outside the cell, or over another piece', () => {
    for (const k of keys) {
      const parts = overlayParts(k, ALL);
      for (const p of parts) {
        expect(p.layer).toBe('overlay');
        expect(overlaps(p, CLEAR_RECT)).toBe(false);
        for (const d of doors) expect(overlaps(p, d)).toBe(false);
        expect(p.x).toBeGreaterThanOrEqual(0);
        expect(p.y).toBeGreaterThanOrEqual(0);
        expect(p.x + p.w).toBeLessThanOrEqual(CELL);
        expect(p.y + p.h).toBeLessThanOrEqual(CELL);
      }
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) expect(overlaps(parts[i]!, parts[j]!)).toBe(false);
    }
  });

  it('only uses pieces that exist, uses every piece somewhere, and never repeats a decorated room in a 7×7 grid', () => {
    const few = ['overlay_floor_crack_01'];
    for (const k of keys) for (const p of overlayParts(k, few)) expect(p.name).toBe('overlay_floor_crack_01');
    const used = new Set(keys.flatMap((k) => overlayParts(k, ALL).map((p) => p.name)));
    expect([...used].sort()).toEqual([...ALL].sort());
    expect(overlayParts('x', [])).toEqual([]);
    const grid = Array.from({ length: 49 }, (_, i) => overlayParts(`toa:${i % 7},${Math.floor(i / 7)}`, ALL).map((p) => `${p.name}@${p.x},${p.y}`).join('+')).filter(Boolean);
    expect(new Set(grid).size).toBe(grid.length);
  });
});

describe('corridorOverlayParts', () => {
  const ALL = WEAR.map((d) => d.name);
  const keys = Array.from({ length: 400 }, (_, i) => `toa:room-${i}:east`);
  type R = { x: number; y: number; w: number; h: number };
  const overlaps = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  it('has a pool of small pieces for each direction', () => {
    expect(corridorWearFor('h').length).toBeGreaterThanOrEqual(8);
    expect(corridorWearFor('v').length).toBeGreaterThanOrEqual(8);
    for (const d of corridorWearFor('h')) expect(d.size).toBe('small');
  });

  it('gives half the corridors nothing and the rest one piece, stably', () => {
    const n = keys.filter((k) => corridorOverlayParts(k, 'h', ALL).length).length;
    expect(n).toBeGreaterThan(keys.length * 0.35);
    expect(n).toBeLessThan(keys.length * 0.65);
    for (const k of keys) expect(corridorOverlayParts(k, 'h', ALL).length).toBeLessThanOrEqual(1);
    expect(corridorOverlayParts('k', 'v', ALL)).toEqual(corridorOverlayParts('k', 'v', ALL));
    expect(corridorOverlayParts('k', 'v', [])).toEqual([]);
  });

  it('keeps every piece inside the corridor, off its end blocks and off the floor centre line', () => {
    for (const dir of ['h', 'v'] as const) {
      const c = dir === 'h' ? CORRIDOR_H : CORRIDOR_V;
      const [, a, b] = corridorParts(dir);
      const centre: R = dir === 'h'
        ? { x: c.x, y: c.y + CORRIDOR_WALL + (CORRIDOR_FLOOR - 22) / 2, w: c.w, h: 22 }
        : { x: c.x + CORRIDOR_WALL + (CORRIDOR_FLOOR - 22) / 2, y: c.y, w: 22, h: c.h };
      for (const k of keys) for (const p of corridorOverlayParts(k, dir, ALL)) {
        expect(p.x).toBeGreaterThanOrEqual(c.x);
        expect(p.y).toBeGreaterThanOrEqual(c.y);
        expect(p.x + p.w).toBeLessThanOrEqual(c.x + c.w);
        expect(p.y + p.h).toBeLessThanOrEqual(c.y + c.h);
        expect(overlaps(p, a!)).toBe(false);
        expect(overlaps(p, b!)).toBe(false);
        expect(overlaps(p, centre)).toBe(false);
      }
    }
  });
});

describe('contentParts', () => {
  const ART = ['stairs', 'chest_closed', 'chest_open'];
  it('shows special rooms through the content slot in the clear centre', () => {
    expect(contentParts({ kind: 'start' }, ART)).toEqual([{ name: 'stairs', ...CONTENT_SLOT, layer: 'content' }]);
    expect(contentParts({ kind: 'chest' }, ART)[0]!.name).toBe('chest_closed');
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ART)[0]!.name).toBe('chest_open');
    expect(contentParts({ kind: 'task' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'boss' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'start' }, [])).toEqual([]);
  });
  it('prefers the content-kit entrance over the stairs stand-in and centres it in the slot', () => {
    const [p] = contentParts({ kind: 'start' }, [...ART, 'content_entrance_01']);
    expect(p).toMatchObject({ name: 'content_entrance_01', w: 40, h: 32, layer: 'content' });
    expect(p!.x + p!.w / 2).toBe(CONTENT_SLOT.x + CONTENT_SLOT.w / 2);
    expect(p!.y + p!.h / 2).toBe(CONTENT_SLOT.y + CONTENT_SLOT.h / 2);
    expect(p!.x).toBeGreaterThanOrEqual(CLEAR_RECT.x);
    expect(p!.x + p!.w).toBeLessThanOrEqual(CLEAR_RECT.x + CLEAR_RECT.w);
    const [ch] = contentParts({ kind: 'chest' }, [...ART, 'content_chest_01']);
    expect(ch).toMatchObject({ name: 'content_chest_01', w: 32, h: 24 });
    expect(ch!.y + ch!.h / 2).toBe(CONTENT_SLOT.y + CONTENT_SLOT.h / 2);
    expect(contentParts({ kind: 'chest', chestEmptied: true }, [...ART, 'content_chest_01'])[0]!.name).toBe('chest_open'); // open variant: ticket 8
    const c = CLEAR_RECT;
    expect(CONTENT_SLOT.x).toBeGreaterThanOrEqual(c.x);
    expect(CONTENT_SLOT.y).toBeGreaterThanOrEqual(c.y);
    expect(CONTENT_SLOT.x + CONTENT_SLOT.w).toBeLessThanOrEqual(c.x + c.w);
    expect(CONTENT_SLOT.y + CONTENT_SLOT.h).toBeLessThanOrEqual(c.y + c.h);
  });
});
