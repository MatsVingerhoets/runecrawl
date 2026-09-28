import { describe, expect, it } from 'vitest';
import { CELL, CLEAR_RECT, CORRIDOR_WALL, cornerDamage, corridorParts, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT, floorDamage, FLOORS, floorVariantFor, GAP, hash, overlayParts, PITCH, roomParts, WALL, WALL_TOP, wallDamage, WEAR, type Part } from './roomKit';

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
  const keys = Array.from({ length: 600 }, (_, i) => `toa:room-${i}`);
  type R = { x: number; y: number; w: number; h: number };
  const overlaps = (a: R, b: R) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const doors = roomParts({ north: true, east: true, south: true, west: true, floorVariant: 'floor_base_01' }).filter((p) => p.layer === 'door');
  const category = (p: Part) => WEAR.find((d) => d.name === p.name)!.category;

  it('has a large, small-piece set in three categories', () => {
    expect(WEAR.length).toBeGreaterThanOrEqual(25);
    expect(wallDamage.length).toBeGreaterThanOrEqual(15);
    expect(floorDamage.length).toBeGreaterThanOrEqual(8);
    expect(cornerDamage.length).toBeGreaterThanOrEqual(5);
    for (const d of WEAR) { expect(d.w).toBeLessThanOrEqual(48); expect(d.h).toBeLessThanOrEqual(48); } // ≤ 24 authored px
    expect(new Set(ALL).size).toBe(ALL.length);
  });

  it('is stable and leaves about a quarter of the rooms bare', () => {
    const bare = keys.filter((k) => overlayParts(k, ALL).length === 0).length;
    expect(bare).toBeGreaterThan(keys.length * 0.2);
    expect(bare).toBeLessThan(keys.length * 0.5); // 25% forced bare + rooms where all three categories rolled clean
    expect(overlayParts('toa:room-1', ALL)).toEqual(overlayParts('toa:room-1', ALL));
  });

  it('places at most one overlay per category, never in the clear centre, a doorway, outside the cell, or over another overlay', () => {
    for (const k of keys) {
      const parts = overlayParts(k, ALL);
      expect(parts.length).toBeLessThanOrEqual(3);
      expect(new Set(parts.map(category)).size).toBe(parts.length);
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

  it('only uses overlays that exist, uses every one of them somewhere, and rarely repeats a combination', () => {
    const few = ['overlay_floor_crack_01'];
    for (const k of keys) for (const p of overlayParts(k, few)) expect(p.name).toBe('overlay_floor_crack_01');
    const used = new Set(keys.flatMap((k) => overlayParts(k, ALL).map((p) => p.name)));
    expect([...used].sort()).toEqual([...ALL].sort());
    expect(overlayParts('x', [])).toEqual([]);
    const grid = Array.from({ length: 49 }, (_, i) => overlayParts(`toa:${i % 7},${Math.floor(i / 7)}`, ALL).map((p) => `${p.name}@${p.x},${p.y}`).join('+')).filter(Boolean);
    expect(new Set(grid).size).toBe(grid.length); // no two decorated rooms of a 7×7 grid look the same
  });
});
