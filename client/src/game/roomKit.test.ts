import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { type ChunkMotion, DECOR_SLOTS, SPECIAL_DECOR, SPECIAL_FIGURES, DOORWAY_NORTH, WEAR_KEEP_OUT, wearKeepOut, type Doors, BOSS_PILLARS, BOSS_BRAZIER, BOSS_BRAZIERS, chunkAt, type CrumblePiece, BOSS_ART, crumbleMs, crumblePlan, pieceAt, DEATH, DEATH_AT, deathLit, slabLift, EXIT_DOOR_AT, EXIT_DOOR_LIFT, BOSS_DOOR, EXIT_DOOR_FRAMES, EXIT_DOOR_MS, EXIT_DOOR_TIMING, exitDoorAt, bossWearParts, PORTAL_LIFT, PORTAL_REST, PORTAL_RING, portalPart, BOSS_CONTACT, BOSS_PLATFORM, BOSS_SIZE, BOSS_SPRITE, BOSS_WALL_TOP, bossRoomParts, CELL, CLEAR_RECT, configParts, CONTENT, CONTENT_AREA, CONTENT_SLOTS, contentParts, CORRIDOR_FLOOR, CORRIDOR_H, CORRIDOR_V, CORRIDOR_WALL, cornerDamage, corridorOverlayParts, corridorParts, corridorWearFor, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT, floorDamage, FLOORS, floorVariantFor, GAP, hash, LABEL_BAND, overlayParts, PITCH, resolveContent, roomParts, slotBounds, slotRect, tileRun, WALL, WALL_TOP, wallDamage, WEAR, WEAR_ZONES, wearLevelFor, type Part, type Rect, MIMIC_FRAMES, MIMIC_HD_FRAMES, MIMIC_HD_FPS, BAIT_PAIR_SHIFT, JESTER_FRAMES, JESTER_FPS, SHRINE_FRAMES, SHRINE_FPS, groundShadow, WIDE_OBJECTS, WIDE_MAX_W, TALL_OBJECTS, TALL_MAX_H, SHADOW_CONTOUR, SHADOW_EDGES, SCONCE, SCONCE_FRAMES, SCONCE_FPS, SCONCE_X, SCONCE_GAPS, SCONCE_GLOW, SCONCE_SHARE, sconceParts, sconceGlow, ROOM_LIGHT, roomLight, lightStep, LIGHT_STEPS, LIGHT_FADE } from './roomKit';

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

  it('keeps the north doorway footprint on the corridor bands (wear keep-out); doors draw no gate parts (barriers live in barrier.ts)', () => {
    expect(DOORWAY_NORTH).toEqual({ x: CORRIDOR_V.x, y: 0, w: CORRIDOR_V.w, h: WALL_TOP });
    expect(roomParts(open).filter((p) => p.name.startsWith('gate_') || p.name.endsWith('_north_01') || p.name === 'wall_top_door_01')).toEqual([]);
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

  it('keeps wear off the door pieces a room really has (the side doorways with their housings)', () => {
    expect(WEAR_KEEP_OUT).toHaveLength(5); // four door strips + the north doorway's footprint
    expect(WEAR_KEEP_OUT).toContainEqual({ ...DOORWAY_NORTH });
    for (const d of doors) expect(WEAR_KEEP_OUT).toContainEqual({ x: d.x, y: d.y, w: d.w, h: d.h });
    expect(wearKeepOut({ north: true, east: false, south: false, west: true })).toHaveLength(3); // two strips + the north doorway
    expect(wearKeepOut({ north: false, east: false, south: false, west: false })).toEqual([]);
  });
  // the 16 door combinations, cycled over the keys: side-wall wear only fits beside a doorless side wall
  const doorsOf = (i: number): Doors => ({ north: !!(i & 1), east: !!(i & 2), south: !!(i & 4), west: !!(i & 8) });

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
      const parts = overlayParts(k, ALL, doorsOf(keys.indexOf(k)));
      for (const p of parts) {
        expect(p.layer).toBe('overlay');
        expect(overlaps(p, CLEAR_RECT)).toBe(false);
        for (const d of wearKeepOut(doorsOf(keys.indexOf(k)))) expect(overlaps(p, d)).toBe(false);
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
    const used = new Set(keys.flatMap((k, i) => overlayParts(k, ALL, doorsOf(i)).map((p) => p.name)));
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
  const ART = ['content_entrance_01', 'content_chest_01', 'content_chest_open_01'];
  it('shows special rooms through the primary content slot', () => {
    expect(contentParts({ kind: 'start' }, ART)).toEqual([{ name: 'content_entrance_01', ...slotRect(CONTENT_SLOTS.primary, 40, 32), layer: 'content' }]);
    expect(contentParts({ kind: 'chest' }, ART)[0]!.name).toBe('content_chest_01');
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ART)[0]!.name).toBe('content_chest_open_01');
    // room-types-05: a chest the team knows is a mimic breathes (its loop on the same slot); beaten → the open chest; no mimic art → the closed chest
    expect(contentParts({ kind: 'chest', chestMimic: true }, [...ART, 'content_mimic_f00'])[0]).toMatchObject({ name: 'content_mimic_f00', ...slotRect(CONTENT_SLOTS.primary, 32, 32), frames: MIMIC_FRAMES, fps: 16 });
    expect(contentParts({ kind: 'chest', chestMimic: true, chestEmptied: true }, [...ART, 'content_mimic_f00'])[0]!.name).toBe('content_chest_open_01');
    // board-hd-06: the HD mimic's breathing loop comes first (owner 2026-10-23: "yea this is workable"), on the ground with its shadow
    expect(contentParts({ kind: 'chest', chestMimic: true }, [...ART, 'content_mimic_f00', 'content_mimic_06', 'content_mimic_06_f00'])[0]).toMatchObject({ name: 'content_mimic_06_f00', ...slotRect(CONTENT_SLOTS.primary, 31, 29), frames: MIMIC_HD_FRAMES, fps: MIMIC_HD_FPS, shadow: true });
    expect(contentParts({ kind: 'chest', chestMimic: true }, ART)[0]!.name).toBe('content_chest_01');
    // room-types-07 (owner): a caught team sees the bait's mimic beside the room's enemy, or alone in the centre
    const pair = contentParts({ kind: 'task', baitMimic: true, enemy: 'enemy_skeleton_01' }, [...ART, 'content_mimic_f00', 'enemy_skeleton_01']);
    expect(pair.map((p) => [p.name, p.x + p.w / 2, p.y + p.h])).toEqual([['content_mimic_f00', CONTENT_SLOTS.enemy.cx - BAIT_PAIR_SHIFT, CONTENT_SLOTS.enemy.cy], ['enemy_skeleton_01', CONTENT_SLOTS.enemy.cx + BAIT_PAIR_SHIFT, CONTENT_SLOTS.enemy.cy]]);
    expect(contentParts({ kind: 'task', baitMimic: true }, [...ART, 'content_mimic_f00'])[0]).toMatchObject({ name: 'content_mimic_f00', ...slotRect(CONTENT_SLOTS.primary, 32, 32) });
    expect(contentParts({ kind: 'task' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'boss' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'start' }, [])).toEqual([]);
  });
  it('stands the content-kit sprites on the contact point', () => {
    const [p] = contentParts({ kind: 'start' }, ART);
    expect(p).toMatchObject({ name: 'content_entrance_01', w: 40, h: 32, layer: 'content' });
    expect(p!.x + p!.w / 2).toBe(CONTENT_SLOTS.primary.cx);
    expect(p!.y + p!.h).toBe(CONTENT_SLOTS.primary.cy);
    const [ch] = contentParts({ kind: 'chest' }, ART);
    expect(ch).toMatchObject({ name: 'content_chest_01', w: 32, h: 24 });
    expect(ch!.y + ch!.h).toBe(CONTENT_SLOTS.primary.cy);
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ['content_chest_01'])).toEqual([]); // no open variant in the atlas → nothing, never a wrong sprite
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ART)[0]).toMatchObject({ name: 'content_chest_open_01', w: 32, h: 32 }); // ticket 8
  });
  it('shows a reward in the right lane, on the reward contact point, beside the subject', () => {
    const parts = contentParts({ kind: 'chest', reward: 'key' }, [...ART, 'content_key_01']);
    expect(parts.map((p) => p.name)).toEqual(['content_chest_01', 'content_key_01']);
    const key = parts[1]!;
    expect(key).toMatchObject({ w: 20, h: 14, layer: 'content' });
    expect(key.x + key.w / 2).toBe(CONTENT_SLOTS.reward.cx);
    expect(key.y + key.h).toBe(CONTENT_SLOTS.reward.cy);
    expect(key.x).toBeGreaterThanOrEqual(parts[0]!.x + parts[0]!.w); // never overlaps the subject
    expect(contentParts({ kind: 'task', reward: 'key' }, ['content_key_01']).map((p) => p.name)).toEqual(['content_key_01']);
    expect(contentParts({ kind: 'task', reward: 'key' }, [])).toEqual([]);
  });
  it('draws a task room\'s enemy on the enemy slot, only when its art exists', () => {
    const [e] = contentParts({ kind: 'task', enemy: 'enemy_skeleton_01' }, ['enemy_skeleton_01']);
    expect(e).toMatchObject({ name: 'enemy_skeleton_01', w: 40, h: 48, layer: 'content' });
    expect(e!.x + e!.w / 2).toBe(CONTENT_SLOTS.enemy.cx);
    expect(e!.y + e!.h).toBe(CONTENT_SLOTS.enemy.cy);
    expect(contentParts({ kind: 'task', enemy: 'enemy_rat_01' }, ['enemy_skeleton_01'])).toEqual([]); // no art yet → nothing
    expect(contentParts({ kind: 'chest', enemy: 'enemy_skeleton_01' }, ['enemy_skeleton_01', 'content_chest_01']).map((p) => p.name)).toEqual(['content_chest_01']); // enemies only in task rooms
  });
});

describe('resolveContent / configParts (ticket 10: data-driven room content)', () => {
  const ART = ['content_entrance_01', 'content_chest_01', 'content_chest_open_01', 'content_key_01', 'enemy_skeleton_01'];
  it('turns kind + state + available art into a config the renderer can draw from', () => {
    expect(resolveContent({ kind: 'start' }, ART, 'Entrance')).toEqual({ type: 'entrance', sprite: 'content_entrance_01', enemy: undefined, reward: undefined, label: 'Entrance', marker: undefined });
    expect(resolveContent({ kind: 'chest', chestEmptied: true, reward: 'key' }, ART, 'Chest', 'unknown')).toMatchObject({ type: 'chest', sprite: 'content_chest_open_01', reward: 'content_key_01', label: 'Chest', marker: 'unknown' });
    expect(resolveContent({ kind: 'task', enemy: 'enemy_skeleton_01' }, ART, 'Skeletons')).toMatchObject({ type: 'task', enemy: 'enemy_skeleton_01', sprite: undefined });
    expect(resolveContent({ kind: 'task', enemy: 'enemy_rat_01' }, ART, 'Giant rats')).toMatchObject({ type: 'task', enemy: undefined }); // no art → no sprite, the label still shows
    expect(resolveContent({ kind: 'boss' }, ART, 'Boss')).toMatchObject({ type: 'boss', sprite: undefined });
    expect(resolveContent({ kind: 'task' }, [], '')).toMatchObject({ type: 'empty' });
    // room-types-01: special rooms draw as empty rooms until their art exists, never with an enemy
    for (const kind of ['anvil', 'crypt', 'ancient-portal'] as const) expect(resolveContent({ kind, enemy: 'enemy_skeleton_01' }, ART, 'Smith')).toMatchObject({ type: 'empty', enemy: undefined, sprite: undefined });
    // room-types-17: once its art exists the anvil room draws the anvil in the centre
    expect(resolveContent({ kind: 'anvil' }, [...ART, 'content_anvil_01'], 'Smith')).toMatchObject({ sprite: 'content_anvil_01', reward: undefined });
    expect(configParts(resolveContent({ kind: 'anvil' }, [...ART, 'content_anvil_01', 'content_anvil_02', 'content_anvil_03', 'content_anvil_04'], 'Smith'))).toEqual([expect.objectContaining({ name: 'content_anvil_04', shadow: true })]); // the short-plinth anvil wins
    // just the anvil (owner 2026-10-17: the tool rack and forge cooler "really does not fit")
    expect(resolveContent({ kind: 'anvil' }, [...ART, 'content_anvil_01'], 'Smith').decor).toBeUndefined();
    // the Joker's Room shows a standing jester on the enemy slot, not an object on the primary slot
    const joker = configParts(resolveContent({ kind: 'joker' }, [...ART, 'content_joker_01'], 'Joker'));
    expect(joker).toEqual([expect.objectContaining({ name: 'content_joker_01', ...slotRect(CONTENT_SLOTS.enemy, 36, 43) })]);
    // the Cursed Shrine: an object on the primary slot
    expect(configParts(resolveContent({ kind: 'shrine' }, [...ART, 'content_shrine_01'], 'Shrine'))).toEqual([expect.objectContaining({ name: 'content_shrine_01', shadow: true, ...slotRect(CONTENT_SLOTS.primary, 38, 36) })]);
    // its floor shadow: crisp 1-px rows, wider than the shrine, reaching 3 rows below its bottom edge, symmetric
    const shrine = slotRect(CONTENT_SLOTS.primary, 38, 36);
    const rows = groundShadow(shrine);
    expect(Math.max(...rows.map((r) => r.w))).toBeGreaterThan(38);
    expect(Math.max(...rows.map((r) => r.y))).toBe(shrine.y + shrine.h - 1 + 3);
    for (const r of rows) { expect(r.h).toBe(1); expect(r.x + r.w / 2).toBeCloseTo(shrine.x + shrine.w / 2, 0); }
    // the anvil's shadow sits under its feet (columns 15–42), not under the horn that hangs in the air
    const anvil = { name: 'content_anvil_04', ...slotRect(CONTENT_SLOTS.primary, 50, 22) };
    const under = groundShadow(anvil);
    for (const r of under) expect(r.x + r.w / 2).toBeCloseTo(anvil.x + 15 + 28 / 2, 0);
    expect(Math.min(...under.map((r) => r.x))).toBeGreaterThanOrEqual(anvil.x + 15 - 2);
    expect(Math.max(...under.map((r) => r.x + r.w))).toBeLessThanOrEqual(anvil.x + 15 + 28 + 2);
    // the shrine's candle flames loop once its frames exist, with the same shadow and slot as the still
    expect(configParts(resolveContent({ kind: 'shrine' }, [...ART, 'content_shrine_01', 'content_shrine_f00'], 'Shrine'))).toEqual([expect.objectContaining({ name: 'content_shrine_f00', frames: SHRINE_FRAMES, fps: SHRINE_FPS, shadow: true, ...slotRect(CONTENT_SLOTS.primary, 38, 36) })]);
    // the Blood Altar: an object on the primary slot with the board shadow
    expect(configParts(resolveContent({ kind: 'altar' }, [...ART, 'content_altar_01'], 'Altar'))).toEqual([expect.objectContaining({ name: 'content_altar_01', shadow: true, ...slotRect(CONTENT_SLOTS.primary, 40, 34) })]);
    // the Vault's hoard and the Hall's trophy: objects on the primary slot with the board shadow
    expect(configParts(resolveContent({ kind: 'vault' }, [...ART, 'content_vault_02'], 'Vault'))).toEqual([expect.objectContaining({ name: 'content_vault_02', shadow: true, ...slotRect(CONTENT_SLOTS.primary, 42, 33) })]);
    expect(configParts(resolveContent({ kind: 'hall' }, [...ART, 'content_hall_01'], 'Hall'))).toEqual([expect.objectContaining({ name: 'content_hall_01', shadow: true, ...slotRect(CONTENT_SLOTS.primary, 42, 43) })]);
    // the Vault's hoard: a contact shadow under every edge that rests on the floor, so no stack floats above its shadow…
    const hoard = { name: 'content_vault_02', ...slotRect(CONTENT_SLOTS.primary, 42, 33) };
    const contact = groundShadow(hoard);
    SHADOW_EDGES.content_vault_02!.forEach((edges, x) => edges.forEach((y) => expect(contact.some((r) => r.x === hoard.x + x && r.y === hoard.y + y + 1), `column ${x} row ${y}`).toBe(true)));
    // …and the stored edges are the art's own (opaque, transparent below, at or under the floor row)
    for (const [name, { from }] of Object.entries(SHADOW_CONTOUR)) {
      const png = PNG.sync.read(readFileSync(`art/gen/${name}.png`));
      const op = (x: number, y: number) => y < png.height && png.data[(y * png.width + x) * 4 + 3]! >= 128;
      const cols = Array.from({ length: png.width }, (_, x) => Array.from({ length: png.height }, (_, y) => y).filter((y) => y >= from && op(x, y) && !op(x, y + 1)));
      expect(SHADOW_EDGES[name], name).toEqual(cols);
    }
    // …animated once its RD idle frames exist (owner: "make him animate a bit")
    const idle = configParts(resolveContent({ kind: 'joker' }, [...ART, 'content_joker_01', 'content_joker_f00'], 'Joker'));
    expect(idle).toEqual([expect.objectContaining({ name: 'content_joker_f00', frames: JESTER_FRAMES, fps: JESTER_FPS, ...slotRect(CONTENT_SLOTS.enemy, 36, 43) })]);
  });
  it('swapping a sprite name changes only that part; unknown names draw nothing', () => {
    const a = configParts({ type: 'chest', sprite: 'content_chest_01', label: 'Chest' });
    const b = configParts({ type: 'chest', sprite: 'content_chest_open_01', label: 'Chest' });
    expect(a[0]!.name).toBe('content_chest_01'); expect(b[0]!.name).toBe('content_chest_open_01');
    expect(a[0]!.y + a[0]!.h).toBe(b[0]!.y + b[0]!.h); // both stand on the same contact point
    expect(configParts({ type: 'chest', sprite: 'not_in_registry', label: '' })).toEqual([]);
  });
});

describe('content placement rules (ticket 4)', () => {
  const inside = (a: Rect, b: Rect) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
  const disjoint = (a: Rect, b: Rect) => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
  const doors: Rect[] = [
    { x: DOOR_X, y: 0, w: DOOR, h: WALL_TOP }, { x: DOOR_X, y: CELL - WALL, w: DOOR, h: WALL },
    { x: 0, y: DOOR_Y, w: WALL, h: DOOR }, { x: CELL - WALL, y: DOOR_Y, w: WALL, h: DOOR },
  ];
  const wallInset = { x: FLOOR_RECT.x + 8, y: FLOOR_RECT.y + 8, w: FLOOR_RECT.w - 16, h: FLOOR_RECT.h - 16 };
  const slots = Object.entries(CONTENT_SLOTS);

  it('sizes are fractions of the floor and never let a sprite dominate the room', () => {
    expect(CONTENT_SLOTS.primary).toMatchObject({ maxW: 48, maxH: 40 }); // 3/8 × 1/3 of 128 × 120
    expect(CONTENT_SLOTS.enemy).toMatchObject({ maxW: 40, maxH: 48 });
    expect(CONTENT_SLOTS.reward).toMatchObject({ maxW: 20, maxH: 20 });
    expect(CONTENT_SLOTS.marker).toMatchObject({ maxW: 16, maxH: 16 });
    for (const [, slot] of slots) {
      expect(slot.maxW).toBeLessThanOrEqual(FLOOR_RECT.w * 0.4);
      expect(slot.maxH).toBeLessThanOrEqual(FLOOR_RECT.h * 0.4);
    }
  });
  it('keeps every slot inside the content area, off the walls, doors and label band', () => {
    expect(inside(CONTENT_AREA, wallInset)).toBe(true);
    expect(CONTENT_AREA.y + CONTENT_AREA.h).toBeLessThanOrEqual(LABEL_BAND.y);
    for (const [, slot] of slots) {
      const b = slotBounds(slot);
      expect(inside(b, CONTENT_AREA)).toBe(true);
      for (const d of doors) expect(disjoint(b, d)).toBe(true);
      expect(disjoint(b, LABEL_BAND)).toBe(true);
    }
  });
  it('lanes never overlap: marker left, one subject in the centre, reward right', () => {
    const lanes = { left: slotBounds(CONTENT_SLOTS.marker), centre: slotBounds(CONTENT_SLOTS.primary), enemy: slotBounds(CONTENT_SLOTS.enemy), right: slotBounds(CONTENT_SLOTS.reward) };
    expect(disjoint(lanes.left, lanes.centre)).toBe(true);
    expect(disjoint(lanes.left, lanes.enemy)).toBe(true);
    expect(disjoint(lanes.centre, lanes.right)).toBe(true);
    expect(disjoint(lanes.enemy, lanes.right)).toBe(true);
    expect(CONTENT_SLOTS.primary.cx).toBe(CELL / 2); // the subject is centred in the room
    expect(CONTENT_SLOTS.enemy.cx).toBe(CELL / 2);
  });
  it('room-types-17: decor slots stay clear of the centre lane, the door pieces and each other', () => {
    const back = Object.values(DECOR_SLOTS).map(slotBounds);
    for (const r of back) {
      expect(disjoint(r, slotBounds(CONTENT_SLOTS.primary))).toBe(true);
      for (const k of WEAR_KEEP_OUT) expect(disjoint(r, k)).toBe(true);
    }
    expect(disjoint(back[0]!, back[1]!)).toBe(true);
  });
  it('every registered content sprite fits its slot and stands on the contact point', () => {
    for (const [name, size] of Object.entries(CONTENT)) {
      const decor = Object.values(SPECIAL_DECOR).flat().find((d) => d!.name === name);
      const base = decor ? DECOR_SLOTS[decor.slot] : name.startsWith('content_key') ? CONTENT_SLOTS.reward : name.startsWith('enemy_') || SPECIAL_FIGURES.has(name) ? CONTENT_SLOTS.enemy : CONTENT_SLOTS.primary;
      const slot = WIDE_OBJECTS.has(name) ? { ...base, maxW: WIDE_MAX_W } : TALL_OBJECTS.has(name) ? { ...base, maxH: TALL_MAX_H } : base;
      if (TALL_OBJECTS.has(name)) expect(inside(slotRect(slot, size.w, size.h), FLOOR_RECT), name).toBe(true);
      if (WIDE_OBJECTS.has(name)) expect(inside(slotRect(slot, size.w, size.h), CONTENT_AREA), name).toBe(true);
      expect(size.w, name).toBeLessThanOrEqual(slot.maxW);
      expect(size.h, name).toBeLessThanOrEqual(slot.maxH);
      const r = slotRect(slot, size.w, size.h);
      expect(r.y + r.h).toBe(slot.cy);
      expect(inside(r, slotBounds(slot))).toBe(true);
    }
  });
});

describe('boss room (boss-teleport 3): a 2 × 2 room from the same kit parts', () => {
  const parts = bossRoomParts('floor_base_01');
  it('lines up with the grid: two cells plus the gap between them', () => {
    expect(BOSS_SIZE).toBe(2 * CELL + GAP);
  });
  it('is built from the kit parts plus the boss back wall and its tall corners, with no doors (the only exit is the hidden gate, boss-exit-door)', () => {
    const names = new Set(parts.map((p) => p.name));
    expect([...names].sort()).toEqual(['boss_brazier_01', 'boss_corner_tl_01', 'boss_corner_tr_01', 'boss_dais_01', 'boss_door_01_sealed', 'boss_path_01', 'boss_pillar_01', 'boss_pillar_broken_01', 'boss_sunglow_01_f1', 'boss_wall_top_01', 'corner_bl_01', 'corner_br_01', 'floor_base_01', 'wall_bottom_01', 'wall_left_01', 'wall_right_01']);
    expect(parts.find((p) => p.name === 'boss_wall_top_01')).toMatchObject({ x: WALL, y: 0, w: BOSS_SIZE - 2 * WALL, h: BOSS_WALL_TOP });
  });
  it('covers each wall run exactly once, every piece continuing its part from the right source offset (no seams)', () => {
    for (const name of ['wall_bottom_01']) {
      const run = parts.filter((p) => p.name === name).sort((a, b) => a.x - b.x);
      expect(run[0]!.x).toBe(WALL);
      for (let i = 1; i < run.length; i++) expect(run[i]!.x).toBe(run[i - 1]!.x + run[i - 1]!.w);
      expect(run.at(-1)!.x + run.at(-1)!.w).toBe(BOSS_SIZE - WALL);
      for (const p of run) expect(p.ox).toBe((p.x - WALL) % 128);
    }
    const left = parts.filter((p) => p.name === 'wall_left_01');
    expect(left.reduce((n, p) => n + p.h, 0)).toBe(BOSS_SIZE - BOSS_WALL_TOP - WALL);
    for (const p of left) expect(p.oy).toBe((p.y - BOSS_WALL_TOP) % FLOOR_RECT.h);
  });
  it('tiles the floor over the whole inside without gaps or overlaps, never past the room', () => {
    const floor = parts.filter((p) => p.layer === 'floor');
    const area = floor.reduce((n, p) => n + p.w * p.h, 0);
    expect(area).toBe((BOSS_SIZE - 2 * WALL) * (BOSS_SIZE - BOSS_WALL_TOP - WALL + 8));
    for (const p of parts) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.x + p.w).toBeLessThanOrEqual(BOSS_SIZE);
      expect(p.y + p.h).toBeLessThanOrEqual(BOSS_SIZE);
    }
  });
  it('lays the processional path centred on the room, from the back wall to the bottom wall, under the walls', () => {
    const path = parts.find((p) => p.name === 'boss_path_01')!;
    expect(path.x + path.w / 2).toBe(BOSS_SIZE / 2);
    expect(path.y).toBe(BOSS_WALL_TOP);
    expect(path.y + path.h).toBe(BOSS_SIZE - WALL);
    expect(parts.indexOf(path)).toBeLessThan(parts.findIndex((p) => p.layer === 'wall'));
  });
  it('puts the dais centred against the back wall over the path top, with the boss standing on its top platform', () => {
    const dais = parts.find((p) => p.name === 'boss_dais_01')!;
    expect(dais.x + dais.w / 2).toBe(BOSS_SIZE / 2);
    expect(dais.y).toBe(BOSS_WALL_TOP);
    expect(parts.indexOf(dais)).toBeGreaterThan(parts.findIndex((p) => p.name === 'boss_path_01'));
    const top = BOSS_PLATFORM; // the platform inside the two lower treads
    expect(BOSS_CONTACT.x).toBeGreaterThan(top.x);
    expect(BOSS_CONTACT.x).toBeLessThan(top.x + top.w);
    expect(BOSS_CONTACT.y).toBeGreaterThan(top.y);
    expect(BOSS_CONTACT.y).toBeLessThanOrEqual(top.y + top.h);
    // the boss fits: its width stands on the platform with ≥ 16 px either side, feet ≥ 32 px deep into it
    expect(top.w - BOSS_SPRITE.w).toBeGreaterThanOrEqual(32);
    expect(BOSS_CONTACT.y - top.y).toBeGreaterThanOrEqual(32);
  });
  it('places four pillars symmetrically, clear of the path, the dais and the label band; one broken stump', () => {
    const gap = (a: Rect, b: Rect) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    const path = parts.find((p) => p.name === 'boss_path_01')!, dais = parts.find((p) => p.name === 'boss_dais_01')!;
    const pillars = parts.filter((p) => p.name.startsWith('boss_pillar'));
    expect(pillars).toHaveLength(4);
    expect(pillars.filter((p) => p.name === 'boss_pillar_broken_01')).toHaveLength(1);
    for (const p of pillars) {
      expect(gap(p, path)).toBeGreaterThanOrEqual(24);
      expect(gap(p, dais)).toBeGreaterThanOrEqual(24);
      expect(p.y + p.h).toBeLessThanOrEqual(BOSS_SIZE - WALL - 2 * 18 - 8); // above the two-line label band
      expect(pillars.some((q) => q.y === p.y && q.x + q.w / 2 === BOSS_SIZE - (p.x + p.w / 2))).toBe(true); // mirror partner
    }
  });
  it('flanks the dais with two braziers, symmetric, clear of the dais and the pillars', () => {
    const gap = (a: Rect, b: Rect) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    const dais = parts.find((p) => p.name === 'boss_dais_01')!;
    const braziers = parts.filter((p) => p.name === 'boss_brazier_01');
    expect(braziers).toHaveLength(2);
    for (const b of braziers) expect(b.frames).toHaveLength(4);
    expect(braziers[0]!.phase).not.toBe(braziers[1]!.phase); // never in step
    expect(braziers[0]!.x + braziers[0]!.w / 2 + braziers[1]!.x + braziers[1]!.w / 2).toBe(BOSS_SIZE);
    for (const b of braziers) {
      expect(gap(b, dais)).toBeGreaterThanOrEqual(24);
      for (const p of parts.filter((q) => q.name.startsWith('boss_pillar'))) expect(gap(b, p)).toBeGreaterThanOrEqual(24);
      expect(b.x).toBeGreaterThanOrEqual(WALL + 16);
    }
  });
  it('wears the boss room only on its outer walls / floor edges, never on the back wall, the features or the label', () => {
    const names = WEAR.map((d) => d.name);
    const features = parts.filter((p) => p.name.startsWith('boss_') && p.name !== 'boss_wall_top_01' && !p.name.startsWith('boss_corner'));
    const hits = (a: Rect, b: Rect) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
    let total = 0;
    for (const key of ['toa:boss', 'cox:boss', 'tob:boss', 'x:boss', 'y:boss']) {
      const wear = bossWearParts(key, names);
      total += wear.length;
      for (const w of wear) {
        expect(w.x).toBeGreaterThanOrEqual(0);
        expect(w.x + w.w).toBeLessThanOrEqual(BOSS_SIZE);
        expect(w.y).toBeGreaterThanOrEqual(BOSS_WALL_TOP);
        expect(w.y + w.h).toBeLessThanOrEqual(BOSS_SIZE);
        for (const f of features) expect(hits(w, f)).toBe(false);
        for (const v of wear) if (v !== w) expect(hits(w, v)).toBe(false);
      }
    }
    expect(total).toBeGreaterThan(5); // it does get worn
  });
  it('pulses a glow over the sun disk: centred on the axis, over the back wall, a ping-pong loop', () => {
    const glow = parts.find((p) => p.name.startsWith('boss_sunglow'))!;
    expect(glow.x + glow.w / 2).toBe(BOSS_SIZE / 2);
    expect(glow.y + glow.h).toBeLessThanOrEqual(BOSS_WALL_TOP);
    expect(parts.indexOf(glow)).toBeGreaterThan(parts.findIndex((p) => p.name === 'boss_wall_top_01'));
    const f = glow.frames!, n = f.length;
    for (let i = 1; i < n; i++) expect(f[i]).toBe(f[(n - i) % n]); // up and back down again: a ping-pong loop without a jump
    expect(glow.frames![0]).toBe('boss_sunglow_01_f1');
    expect(glow.frames).toContain('boss_sunglow_01_f5');
  });
  it('tileRun continues a seamless part across pieces', () => {
    expect(tileRun(16, 336, 128)).toEqual([{ pos: 16, src: 0, len: 128 }, { pos: 144, src: 0, len: 128 }, { pos: 272, src: 0, len: 80 }]);
    expect(tileRun(0, 10, 4).map((r) => r.src)).toEqual([0, 0, 0]);
    expect(tileRun(16, 336, 128, 24)).toEqual([{ pos: 16, src: 24, len: 104 }, { pos: 120, src: 0, len: 128 }, { pos: 248, src: 0, len: 104 }]);
  });
  it('centres the floor tile on the room axis, so its seams are symmetric about the path', () => {
    const seams = [...new Set(parts.filter((p) => p.layer === 'floor' && p.ox === 0 && p.x > WALL).map((p) => p.x))];
    expect(seams.map((x) => BOSS_SIZE / 2 - x).sort((a, b) => a - b)).toEqual([-64, 64]);
  });
});

describe('portal (portal kit 1): in the middle of the room, clear of the label band', () => {
  const p = portalPart();
  const ring = { x: p.x + PORTAL_REST.x, y: p.y + PORTAL_REST.y }; // the ring's centre at rest
  it('is centred on the room and its ring rests above the floor centre, in the upper half (owner, 2026-10-01: content up, heroes down)', () => {
    expect(ring.x).toBe(CELL / 2);
    expect(p.x + p.w / 2).toBe(CELL / 2);
    expect(ring.y).toBeLessThan(FLOOR_RECT.y + FLOOR_RECT.h / 2);
    expect(ring.y).toBeGreaterThanOrEqual(FLOOR_RECT.y + FLOOR_RECT.h / 2 - 28);
  });
  it('keeps the floating ring inside the floor and above the label band; the whole sprite inside the floor; 32 frames at 16 fps', () => {
    expect(ring.y - PORTAL_RING / 2 - PORTAL_LIFT).toBeGreaterThanOrEqual(FLOOR_RECT.y); // at its highest
    expect(ring.y + PORTAL_RING / 2).toBeLessThanOrEqual(LABEL_BAND.y); // at rest (lowest)
    expect(p.y).toBeGreaterThanOrEqual(FLOOR_RECT.y);
    expect(p.y + p.h).toBeLessThanOrEqual(FLOOR_RECT.y + FLOOR_RECT.h);
    expect(p.frames).toHaveLength(32);
    expect(p.fps).toBe(16);
  });
});

describe('boss exit door (boss-exit-door): the hidden gate under the sun disk', () => {
  it('is centred on the room axis inside the back wall, and follows the door state', () => {
    expect(BOSS_DOOR.x + BOSS_DOOR.w / 2).toBe(BOSS_SIZE / 2);
    expect(BOSS_DOOR.y + BOSS_DOOR.h).toBe(BOSS_WALL_TOP); // down to the wall's base line
    const name = (d: 'sealed' | 'open') => bossRoomParts('floor_base_01', BOSS_SIZE, d).find((p) => p.name.startsWith('boss_door_01'))!.name;
    expect(name('sealed')).toBe('boss_door_01_sealed');
    expect(name('open')).toBe('boss_door_01_open');
  });
});

describe('boss exit door reveal sequence (boss-exit-door-02, owner brief 2026-09-30)', () => {
  const T = EXIT_DOOR_TIMING, AT = EXIT_DOOR_AT;
  it('runs death → pause → orb → jolt → move → settle → open, with the brief\'s durations', () => {
    expect([T.pauseMs >= 300 && T.pauseMs <= 500, T.orbMs >= 300 && T.orbMs <= 500, T.joltMs >= 150 && T.joltMs <= 250, T.moveMs >= 1200 && T.moveMs <= 1800, T.settleMs >= 200 && T.settleMs <= 300]).toEqual([true, true, true, true, true]);
    const seen = Array.from({ length: 500 }, (_, i) => exitDoorAt(i * 10).phase).filter((p, i, a) => p !== a[i - 1]);
    expect(seen).toEqual(['death', 'pause', 'orb', 'jolt', 'move', 'settle', 'open']);
    expect(EXIT_DOOR_MS).toBe(4900);
  });
  it('stays sealed and still until the move; the orb is dark until it wakes, flickers, then flares', () => {
    for (let t = 0; t < AT.move; t += 10) expect(exitDoorAt(t).frame).toBe(0);
    for (let t = 0; t < AT.orb; t += 10) expect(exitDoorAt(t)).toMatchObject({ flare: 0, offset: { x: 0, y: 0 } });
    const orb = Array.from({ length: 45 }, (_, i) => exitDoorAt(AT.orb + i * 10).flare);
    expect(orb.some((f, i) => i > 0 && f < orb[i - 1]! - 0.3)).toBe(true); // a flicker: it dips while waking
    expect(exitDoorAt(AT.jolt + 10).flare).toBe(1);
    expect(exitDoorAt(AT.jolt + 10).flash).toBeGreaterThan(0.5);
  });
  it('jolts 2 px when the mechanism starts, rumbles ±1 px while moving, thuds 1 px down as it settles', () => {
    const jolt = Array.from({ length: 20 }, (_, i) => exitDoorAt(AT.jolt + i * 10).offset.x);
    expect(Math.max(...jolt.map(Math.abs))).toBe(2);
    for (let t = AT.move; t < AT.settle; t += 10) expect(Math.abs(exitDoorAt(t).offset.x)).toBeLessThanOrEqual(1);
    expect(exitDoorAt(AT.settle + 10).offset).toEqual({ x: 0, y: 1 });
    expect(exitDoorAt(EXIT_DOOR_MS).offset).toEqual({ x: 0, y: 0 });
  });
  it('the slab rises through every 1-px frame, heavy: slow start, steady middle, easing into place', () => {
    const frames = Array.from({ length: 400 }, (_, i) => exitDoorAt(AT.move + (i / 399) * T.moveMs).frame);
    expect(new Set(frames)).toEqual(new Set(EXIT_DOOR_FRAMES.map((_, i) => i))); // no frame skipped
    expect(frames.every((f, i) => i === 0 || f >= frames[i - 1]!)).toBe(true); // never moves back
    const speed = (m: number) => (slabLift(m + 0.01) - slabLift(m)) / 0.01;
    expect(speed(0.02)).toBeLessThan(speed(0.5) * 0.3); // gathers speed
    expect(speed(0.4)).toBeCloseTo(speed(0.7), 5); // steady middle
    expect(speed(0.97)).toBeLessThan(speed(0.5) * 0.3); // eases into the open position
    expect(slabLift(1)).toBe(1);
    expect(exitDoorAt(EXIT_DOOR_MS)).toMatchObject({ frame: EXIT_DOOR_FRAMES.length - 1, flare: 0, flash: 0, dust: false, open: true });
    expect(EXIT_DOOR_FRAMES).toHaveLength(EXIT_DOOR_LIFT + 1);
  });
  it('while opening, the static door part is left out (the renderer plays the frames)', () => {
    expect(bossRoomParts('floor_base_01', BOSS_SIZE, 'opening').some((p) => p.name.startsWith('boss_door_01'))).toBe(false);
  });
});

describe('the Warden\'s death: a heavy collapse, then a crumble (boss-death-02, owner brief 2026-09-30)', () => {
  const art = BOSS_ART.toa!;
  const plan = crumblePlan(art);
  const moving = plan.filter((p) => p.release !== Infinity);
  it('phases within the brief: stagger 100–200, collapse 300–500, break 250–400, crumble done by 1.8 s', () => {
    expect(DEATH.staggerMs).toBeGreaterThanOrEqual(100); expect(DEATH.staggerMs).toBeLessThanOrEqual(200);
    expect(DEATH.collapseMs).toBeGreaterThanOrEqual(300); expect(DEATH.collapseMs).toBeLessThanOrEqual(500);
    expect(DEATH.breakMs).toBeGreaterThanOrEqual(250); expect(DEATH.breakMs).toBeLessThanOrEqual(400);
    expect(crumbleMs(plan)).toBeGreaterThan(1000);
    expect(crumbleMs(plan)).toBeLessThanOrEqual(Math.min(1800, EXIT_DOOR_TIMING.deathMs)); // over before the door's pause
  });
  it('stays one recognizable body until the crumble: every section moves rigidly, no block leaves early', () => {
    for (const p of plan) expect(p.release).toBeGreaterThanOrEqual(DEATH_AT.crumble);
    for (let t = 0; t < DEATH_AT.crumble; t += 25) {
      const bySection = new Map<string, string>();
      for (const p of plan) {
        const q = pieceAt(p, t), o = `${q.x - p.x0},${q.y - p.y0}`;
        expect(q.alpha).toBe(1);
        expect(bySection.get(p.section) ?? o).toBe(o); // the whole section shares one offset
        bySection.set(p.section, o);
      }
    }
  });
  it('visibly collapses before crumbling: the head sinks into the shoulders, the feet stay put, the light goes out', () => {
    expect([deathLit(0), deathLit(80), deathLit(120), deathLit(DEATH_AT.collapse), deathLit(1e9)]).toEqual([true, false, true, false, false]);
    const head = plan.find((p) => p.section === 'head')!, feet = plan.find((p) => p.section === 'feet')!;
    expect(pieceAt(head, DEATH_AT.break).y - head.y0).toBeGreaterThanOrEqual(20);
    expect(pieceAt(head, DEATH_AT.collapse + DEATH.collapseMs / 2).y - head.y0).toBeLessThanOrEqual(6); // accelerating: heavy (a quarter of the sink at half time)
    expect(pieceAt(feet, 1e9)).toMatchObject({ x: feet.x0, y: feet.y0, alpha: 1 });
  });
  it('then breaks into a few large chunks (2–5 moving + the standing base), each moving as one piece', () => {
    const chunks = new Set(moving.map((p) => p.chunk));
    expect(chunks.size).toBeGreaterThanOrEqual(2);
    expect(chunks.size).toBeLessThanOrEqual(5);
    for (const c of chunks) {
      const mine = moving.filter((p) => p.chunk === c);
      expect(mine.length).toBeGreaterThanOrEqual(8); // large, not debris
      expect(new Set(mine.map((p) => p.release)).size).toBe(1); // breaks loose at once
    }
  });
  const restBox = (ps: readonly CrumblePiece[], t: number) => {
    const B = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of ps) {
      const r = pieceAt(p, t), c = Math.round(Math.cos(r.rot)), sn = Math.round(Math.sin(r.rot));
      for (const [a, b] of [[0, 0], [8, 0], [0, 8], [8, 8]] as const) {
        const x = r.x + a * c - b * sn, y = r.y + a * sn + b * c;
        B[0] = Math.min(B[0]!, x); B[1] = Math.max(B[1]!, x); B[2] = Math.min(B[2]!, y); B[3] = Math.max(B[3]!, y);
      }
    }
    return { x0: B[0]!, x1: B[1]!, y0: B[2]!, y1: B[3]!, cx: (B[0]! + B[1]!) / 2 };
  };
  it('3–5 large chunks visibly break away: ≥ 2 travel 20–40 % of the boss width, one a bit farther, in different directions', () => {
    const W = 84, names = [...new Set(moving.map((p) => p.chunk))];
    const dx = Object.fromEntries(names.map((c) => { const ps = moving.filter((p) => p.chunk === c); return [c, restBox(ps, 1e9).cx - restBox(ps, 0).cx]; }));
    const far = Object.values(dx).filter((d) => Math.abs(d) >= 0.2 * W);
    expect(far.length).toBeGreaterThanOrEqual(3); expect(far.length).toBeLessThanOrEqual(5);
    expect(Object.values(dx).filter((d) => Math.abs(d) >= 0.2 * W && Math.abs(d) <= 0.4 * W).length).toBeGreaterThanOrEqual(2);
    expect(Math.max(...Object.values(dx).map(Math.abs))).toBeLessThanOrEqual(0.55 * W); // not flung
    expect(far.some((d) => d < 0) && far.some((d) => d > 0)).toBe(true);
    expect(Math.abs(Math.abs(dx.armL!) - Math.abs(dx.armR!))).toBeGreaterThanOrEqual(4); // not mirrored
    expect(Math.abs(dx.torso!)).toBeLessThanOrEqual(8); // the core stays: the pile
  });
  it('they rotate while moving, hit the floor, slide / tumble and stop — never through the floor, at pixel-exact rest', () => {
    for (const c of new Set(moving.map((p) => p.chunk))) {
      const m = moving.find((p) => p.chunk === c)!.motion!;
      if (c !== 'torso') expect(Math.abs(chunkAt(m, m.end).rot)).toBeGreaterThanOrEqual(Math.PI / 2 - 1e-9); // turned at least a quarter
      for (let t = m.land; t <= m.end; t += 5) {
        const q = chunkAt(m, t), half = (Math.abs(Math.cos(q.rot)) * m.h + Math.abs(Math.sin(q.rot)) * m.w) / 2;
        expect(q.y + half).toBeLessThanOrEqual(m.floorY + Math.max(0, m.slide.y) + 0.01);
      }
      expect(chunkAt(m, m.end)).toEqual(chunkAt(m, 1e9));
      expect(m.end - m.land).toBeGreaterThanOrEqual(150); // a visible slide, not a snap
      expect(m.end - m.release).toBeLessThan(900);
    }
    for (const p of plan) {
      const r = pieceAt(p, 1e9);
      expect(Math.abs(Math.sin(2 * r.rot))).toBeLessThan(1e-9);
      expect(r.x % 2 + r.y % 2).toBe(0);
    }
  });
  it('settling: two chunks twist as they scrape, one digs in and stops dead while another glides on', () => {
    const m = (c: string) => moving.find((p) => p.chunk === c)!.motion!;
    for (const c of ['armL', 'head']) { // it turns past its square while it scrapes, then comes back as it stops
      const k = m(c), square = (tt: number) => chunkAt({ ...k, twist: 0 }, tt).rot;
      expect(Math.abs(m(c).twist)).toBeGreaterThan(0.1);
      expect(Math.max(...Array.from({ length: 20 }, (_, i) => { const tt = k.land + ((i + 1) / 21) * (k.end - k.land); return Math.abs(chunkAt(k, tt).rot - square(tt)); }))).toBeGreaterThan(0.08);
      expect(chunkAt(k, k.end).rot).toBeCloseTo(square(k.end), 9);
    }
    const speedAtStop = (k: ChunkMotion) => Math.abs(chunkAt(k, k.end - 1).x - chunkAt(k, k.end - 11).x) / 10;
    expect(m('armR').dig).toBe(true);
    expect(speedAtStop(m('armR'))).toBeGreaterThan(3 * speedAtStop(m('armL'))); // still moving when it stops: abrupt
    expect(m('armR').end - m('armR').land).toBeLessThan(m('armL').end - m('armL').land); // …and sooner
  });
  it('the remains lie on the room floor round the dais, clear of the braziers and pillars; deterministic', () => {
    const all = restBox(plan, 1e9);
    expect(all.x0).toBeGreaterThanOrEqual(BOSS_BRAZIERS[0]!.x + BOSS_BRAZIER);
    expect(all.x1).toBeLessThanOrEqual(BOSS_BRAZIERS[1]!.x);
    expect(all.y1).toBeLessThanOrEqual(Math.min(...BOSS_PILLARS.map((p) => p.y)));
    expect(crumblePlan(art)).toEqual(plan);
  });
});

describe('room light (crypt-06)', () => {
  const coffin = configParts(resolveContent({ kind: 'crypt' }, ['content_crypt_01'], '')).find((p) => p.name === 'content_crypt_01')!;
  const runs = roomLight(ROOM_LIGHT.content_crypt_01!, coffin);
  const alphaAt = (x: number, y: number) => runs.find((r) => r.y === y && x >= r.x && x < r.x + r.w);
  it('the crypt coffin lights its room', () => expect(coffin.light).toBe(true));
  it('covers every pixel at most once, the cell plus half a corridor round it', () => {
    const seen = new Set<string>();
    for (const r of runs) for (let x = r.x; x < r.x + r.w; x++) { expect(seen.has(`${x},${r.y}`)).toBe(false); seen.add(`${x},${r.y}`); }
    expect(runs.every((r) => r.x >= -LIGHT_FADE && r.x + r.w <= CELL + LIGHT_FADE && r.y >= -LIGHT_FADE && r.y < CELL + LIGHT_FADE)).toBe(true);
  });
  it('fades out step by step past the walls instead of stopping dead (owner: "starts abruptly")', () => {
    const light = ROOM_LIGHT.content_crypt_01!, y = 80;
    const along = Array.from({ length: LIGHT_FADE + 2 }, (_, k) => alphaAt(CELL - 1 + k, y)?.alpha ?? 0);
    expect(along[0]).toBe(light.outer);
    for (let k = 1; k < along.length; k++) expect(along[k]!).toBeLessThanOrEqual(along[k - 1]!);
    expect(along[LIGHT_FADE + 1]).toBe(0); // nothing past half the corridor: the neighbour's half stays untouched
    expect(Math.max(...along.slice(1).map((a, k) => along[k]! - a))).toBeLessThan(0.1); // no step bigger than ~0.07
  });
  it('fades only along the corridors of its doors, never on the board round the room (it read as a drop shadow)', () => {
    expect(alphaAt(-5, 5)).toBeUndefined(); // beside the west wall, above the corridor
    expect(alphaAt(-5, -5)).toBeUndefined(); // the corner
    expect(alphaAt(-5, 80)!.alpha).toBeGreaterThan(0); // in the west corridor
    const shut = roomLight(ROOM_LIGHT.content_crypt_01!, coffin, 0, { north: false, east: false, south: false, west: true });
    expect(shut.some((r) => r.x >= CELL)).toBe(false); // no east door: nothing past the east wall
  });
  it('a pale pool on the coffin, darkest at the walls', () => {
    const c = alphaAt(coffin.x + coffin.w / 2, Math.round(coffin.y + coffin.h * 0.6))!;
    expect(c.color).toBe(ROOM_LIGHT.content_crypt_01!.pool.color);
    expect(alphaAt(2, 2)!.alpha).toBe(ROOM_LIGHT.content_crypt_01!.outer);
  });
  it('breathes: at rest at t 0, fully grown half a breath later, a wider and brighter pool', () => {
    const light = ROOM_LIGHT.content_crypt_01!;
    expect(lightStep(light, 0)).toBe(0);
    expect(lightStep(light, light.pulse!.ms / 2)).toBe(LIGHT_STEPS);
    const pool = (rs: typeof runs) => rs.filter((r) => r.color === light.pool.color);
    const area = (rs: typeof runs) => pool(rs).reduce((n, r) => n + r.w, 0);
    const full = roomLight(light, coffin, LIGHT_STEPS);
    expect(area(full)).toBeGreaterThan(area(runs) * 1.25);
    expect(pool(full)[0]!.alpha).toBeGreaterThan(pool(runs)[0]!.alpha);
  });
});

describe('wall sconces (board-hd-05 ambience A)', () => {
  const keys = Array.from({ length: 300 }, (_, i) => `toa:room-${i}`);
  const noNorth = { north: false, east: true, south: true, west: true };
  it('a pair in the top band of about one room in three, each centred in a brick gap, flames out of step, never without the art', () => {
    const lit = keys.filter((k) => sconceParts(k, SCONCE_FRAMES, noNorth).length);
    expect(lit.length / keys.length).toBeGreaterThan(0.8 / SCONCE_SHARE);
    expect(lit.length / keys.length).toBeLessThan(1.2 / SCONCE_SHARE);
    const [l, r] = sconceParts(lit[0]!, SCONCE_FRAMES, noNorth);
    [l, r].forEach((p, i) => { const [a, b] = SCONCE_GAPS[i]!; expect(Math.abs(p!.x + SCONCE.w / 2 - (a + b + 1) / 2)).toBeLessThanOrEqual(1); });
    expect(l).toMatchObject({ y: 0, frames: SCONCE_FRAMES, fps: SCONCE_FPS, phase: 0 });
    expect(r!.phase).not.toBe(l!.phase);
    expect(l!.y + l!.h).toBeLessThanOrEqual(WALL_TOP); // inside the top wall band
    expect(sconceParts(lit[0]!, SCONCE_FRAMES.slice(1), noNorth)).toEqual([]);
  });
  it('never in a room with a north doorway (it takes most of both gaps)', () => {
    expect(SCONCE_X.some((x) => x + SCONCE.w > DOOR_X && x < DOOR_X + DOOR)).toBe(true);
    expect(keys.filter((k) => sconceParts(k, SCONCE_FRAMES).length)).toEqual([]);
  });
  it('glows in warm stepped rings round its flame, brightest in the middle, inside the cell', () => {
    const runs = sconceGlow({ x: SCONCE_X[0], y: 0, ...SCONCE });
    const at = (x: number, y: number) => runs.find((r) => r.y === y && x >= r.x && x < r.x + r.w)?.alpha ?? 0;
    expect(at(SCONCE_X[0] + 4, 5)).toBeGreaterThan(at(SCONCE_X[0] + 4, 18));
    expect(at(SCONCE_X[0] + 4, 18)).toBeGreaterThan(0);
    expect(runs.every((r) => r.x >= 0 && r.y >= 0 && r.x + r.w <= CELL)).toBe(true);
    expect(new Set(runs.map((r) => r.alpha)).size).toBe(SCONCE_GLOW.rings.length);
  });
});
