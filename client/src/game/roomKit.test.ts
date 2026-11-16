import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { ENTRANCE_ROPE, ROPE_AT } from './entranceShaft';
import { DECOR_SLOTS, SPECIAL_DECOR, SPECIAL_FIGURES, DOORWAY_NORTH, BOSS_PILLARS, BOSS_PILLAR, BRAZIER_FRAMES, slabLift, EXIT_DOOR_AT, EXIT_DOOR_LIFT, BOSS_DOOR, EMBLEM_GLOWS, EXIT_DOOR_FRAMES, EXIT_DOOR_MS, EXIT_DOOR_TIMING, exitDoorAt, PORTAL_LIFT, PORTAL_REST, PORTAL_RING, portalPart, BOSS_PORTAL, PORTAL_CENTRE, portalLift, BOSS_CONTACT, BOSS_PLATFORM, BOSS_SIZE, BOSS_WALL_TOP, WALL_HD_H, bossRoomParts, CELL, configParts, CONTENT, CONTENT_AREA, CONTENT_SLOTS, contentParts, CORRIDOR_V, CORRIDOR_WALL, corridorParts, DOOR, DOOR_X, DOOR_Y, FLOOR_RECT, FLOORS, floorVariantFor, GAP, hash, LABEL_BAND, PITCH, resolveContent, roomParts, slotBounds, slotRect, tileRun, WALL, WALL_TOP, type Rect, MIMIC_FRAMES, MIMIC_HD_FRAMES, MIMIC_HD_FPS, BAIT_PAIR_SHIFT, JESTER_FRAMES, JESTER_FPS, SHRINE_FRAMES, SHRINE_FPS, groundShadow, WIDE_OBJECTS, WIDE_MAX_W, ROOM_BOSSES, ROOM_BOSS_MAX, TALL_ROOM_BOSSES, ROOM_BOSS_TALL_H, ROOM_BOSS_WIDE_W, WIDE_ROOM_BOSSES, ROOM_BOSS_GROUP_W, GROUP_ROOM_BOSSES, ROOM_BOSS_ART, roomBossFrames, roomBossBaseFrames, TALL_OBJECTS, TALL_MAX_H, SHADOW_CONTOUR, SHADOW_EDGES, SCONCE, SCONCE_FRAMES, SCONCE_FPS, SCONCE_X, SCONCE_GAPS, SCONCE_GLOW, SCONCE_SHARE, sconceParts, sconceGlow, ROOM_LIGHT, PORTAL_LIGHT_COLOR, ancientPortalFrames, roomLight, lightStep, HEART, LIGHT_STEPS, LIGHT_FADE, WARDEN_HOVER, hoverLift, hoverShadow, WARDEN_DEFEAT, DEFEAT_MS, DEFEAT_DEBRIS, defeatAt, debrisAt, BOSS_HD, VERZIK_DIES, OLM_DIES, diesFrameAt, diesLead, BOSS_ROOM_STYLE, BOSS_ROOM_DEFAULT, bossRoomStyle, COX_DOOR_FRAMES, COX_CRYSTALS, COX_LIGHTS } from './roomKit';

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

  it('keeps the north doorway footprint on the corridor bands; doors draw no gate parts (barriers live in barrier.ts)', () => {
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


describe('contentParts', () => {
  const ART = [ENTRANCE_ROPE, 'content_chest_05', 'content_chest_open_06'];
  it('shows special rooms through the primary content slot', () => {
    expect(contentParts({ kind: 'start' }, ART)).toEqual([{ name: ENTRANCE_ROPE, ...ROPE_AT, layer: 'content', shaft: true }]); // the rope: its own spot (entranceShaft.ts)
    expect(contentParts({ kind: 'chest' }, ART)[0]!.name).toBe('content_chest_05');
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ART)[0]!.name).toBe('content_chest_open_06');
    // room-types-05: a chest the team knows is a mimic breathes (its loop on the same slot); beaten → the open chest; no mimic art → the closed chest
    expect(contentParts({ kind: 'chest', chestMimic: true }, [...ART, 'content_mimic_f00'])[0]).toMatchObject({ name: 'content_mimic_f00', ...slotRect(CONTENT_SLOTS.primary, 32, 32), frames: MIMIC_FRAMES, fps: 16 });
    expect(contentParts({ kind: 'chest', chestMimic: true, chestEmptied: true }, [...ART, 'content_mimic_f00'])[0]!.name).toBe('content_chest_open_06');
    // board-hd-06: the HD mimic's breathing loop comes first (owner 2026-10-23: "yea this is workable"), on the ground with its shadow
    expect(contentParts({ kind: 'chest', chestMimic: true }, [...ART, 'content_mimic_f00', 'content_mimic_06', 'content_mimic_06_f00'])[0]).toMatchObject({ name: 'content_mimic_06_f00', ...slotRect(CONTENT_SLOTS.primary, 31, 29), frames: MIMIC_HD_FRAMES, fps: MIMIC_HD_FPS, shadow: true });
    expect(contentParts({ kind: 'chest', chestMimic: true }, ART)[0]!.name).toBe('content_chest_05');
    // room-types-07 (owner): a caught team sees the bait's mimic beside the room's enemy, or alone in the centre
    const pair = contentParts({ kind: 'task', baitMimic: true, enemy: 'enemy_skeleton_01' }, [...ART, 'content_mimic_f00', 'enemy_skeleton_01']);
    expect(pair.map((p) => [p.name, p.x + p.w / 2, p.y + p.h])).toEqual([['content_mimic_f00', CONTENT_SLOTS.enemy.cx - BAIT_PAIR_SHIFT, CONTENT_SLOTS.enemy.cy], ['enemy_skeleton_01', CONTENT_SLOTS.enemy.cx + BAIT_PAIR_SHIFT, CONTENT_SLOTS.enemy.cy]]);
    expect(contentParts({ kind: 'task', baitMimic: true }, [...ART, 'content_mimic_f00'])[0]).toMatchObject({ name: 'content_mimic_f00', ...slotRect(CONTENT_SLOTS.primary, 32, 32) });
    expect(contentParts({ kind: 'task' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'boss' }, ART)).toEqual([]);
    expect(contentParts({ kind: 'start' }, [])).toEqual([]);
  });
  it('stands the content-kit sprites on the contact point', () => {
    const [p] = contentParts({ kind: 'chest' }, ART);
    expect(p).toMatchObject({ name: 'content_chest_05', w: 26, h: 20, layer: 'content' });
    expect(p!.x + p!.w / 2).toBe(CONTENT_SLOTS.primary.cx);
    expect(p!.y + p!.h).toBe(CONTENT_SLOTS.primary.cy);
    const [ch] = contentParts({ kind: 'chest' }, ART);
    expect(ch).toMatchObject({ name: 'content_chest_05', w: 26, h: 20 });
    expect(ch!.y + ch!.h).toBe(CONTENT_SLOTS.primary.cy);
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ['content_chest_05'])).toEqual([]); // no open variant in the atlas → nothing, never a wrong sprite
    expect(contentParts({ kind: 'chest', chestEmptied: true }, ART)[0]).toMatchObject({ name: 'content_chest_open_06', w: 24, h: 23 }); // ticket 8
  });
  it('draws a task room\'s enemy on the enemy slot, only when its art exists', () => {
    const [e] = contentParts({ kind: 'task', enemy: 'enemy_skeleton_01' }, ['enemy_skeleton_01']);
    expect(e).toMatchObject({ name: 'enemy_skeleton_01', w: 40, h: 48, layer: 'content' });
    expect(e!.x + e!.w / 2).toBe(CONTENT_SLOTS.enemy.cx);
    expect(e!.y + e!.h).toBe(CONTENT_SLOTS.enemy.cy);
    expect(contentParts({ kind: 'task', enemy: 'enemy_rat_01' }, ['enemy_skeleton_01'])).toEqual([]); // no art yet → nothing
    expect(contentParts({ kind: 'chest', enemy: 'enemy_skeleton_01' }, ['enemy_skeleton_01', 'content_chest_05']).map((p) => p.name)).toEqual(['content_chest_05']); // enemies only in task rooms
  });
});

describe('resolveContent / configParts (ticket 10: data-driven room content)', () => {
  const ART = [ENTRANCE_ROPE, 'content_chest_05', 'content_chest_open_06', 'enemy_skeleton_01'];
  it('turns kind + state + available art into a config the renderer can draw from', () => {
    expect(resolveContent({ kind: 'start' }, ART, 'Entrance')).toEqual({ type: 'entrance', sprite: ENTRANCE_ROPE, enemy: undefined, label: 'Entrance', marker: undefined });
    expect(resolveContent({ kind: 'chest', chestEmptied: true }, ART, 'Chest', 'unknown')).toMatchObject({ type: 'chest', sprite: 'content_chest_open_06', label: 'Chest', marker: 'unknown' });
    expect(resolveContent({ kind: 'task', enemy: 'enemy_skeleton_01' }, ART, 'Skeletons')).toMatchObject({ type: 'task', enemy: 'enemy_skeleton_01', sprite: undefined });
    expect(resolveContent({ kind: 'task', enemy: 'enemy_rat_01' }, ART, 'Giant rats')).toMatchObject({ type: 'task', enemy: undefined }); // no art → no sprite, the label still shows
    expect(resolveContent({ kind: 'boss' }, ART, 'Boss')).toMatchObject({ type: 'boss', sprite: undefined });
    expect(resolveContent({ kind: 'task' }, [], '')).toMatchObject({ type: 'empty' });
    // room-types-01: special rooms draw as empty rooms until their art exists, never with an enemy
    for (const kind of ['anvil', 'crypt', 'ancient-portal'] as const) expect(resolveContent({ kind, enemy: 'enemy_skeleton_01' }, ART, 'Smith')).toMatchObject({ type: 'empty', enemy: undefined, sprite: undefined });
    // room-types-17: once its art exists the anvil room draws the anvil in the centre
    expect(resolveContent({ kind: 'anvil' }, [...ART, 'content_anvil_01'], 'Smith')).toMatchObject({ sprite: 'content_anvil_01' });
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
    // the Royal Titans: a shadow under each titan, with floor between them (owner: "2 seperate shadows")
    const titans = { name: 'enemy_titans_f00', x: 0, y: 0, w: 90, h: 72 };
    const pair = groundShadow(titans), left = pair.filter((r) => r.x + r.w / 2 < 45), right = pair.filter((r) => r.x + r.w / 2 >= 45);
    expect(left.length).toBeGreaterThan(0); expect(right.length).toBeGreaterThan(0);
    expect(Math.max(...left.map((r) => r.x + r.w))).toBeLessThan(Math.min(...right.map((r) => r.x)));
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
    const a = configParts({ type: 'chest', sprite: 'content_chest_05', label: 'Chest' });
    const b = configParts({ type: 'chest', sprite: 'content_chest_open_06', label: 'Chest' });
    expect(a[0]!.name).toBe('content_chest_05'); expect(b[0]!.name).toBe('content_chest_open_06');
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
  it('lanes never overlap: marker left, one subject in the centre', () => {
    const lanes = { left: slotBounds(CONTENT_SLOTS.marker), centre: slotBounds(CONTENT_SLOTS.primary), enemy: slotBounds(CONTENT_SLOTS.enemy) };
    expect(disjoint(lanes.left, lanes.centre)).toBe(true);
    expect(disjoint(lanes.left, lanes.enemy)).toBe(true);
    expect(CONTENT_SLOTS.primary.cx).toBe(CELL / 2); // the subject is centred in the room
    expect(CONTENT_SLOTS.enemy.cx).toBe(CELL / 2);
  });
  it('room-types-17: decor slots stay clear of the centre lane, the door pieces and each other', () => {
    const back = Object.values(DECOR_SLOTS).map(slotBounds);
    const doors = [...roomParts({ ...open, floorVariant: '' }).filter((p) => p.layer === 'door'), DOORWAY_NORTH]; // the door pieces, and the north doorway's pillars and lintel
    for (const r of back) {
      expect(disjoint(r, slotBounds(CONTENT_SLOTS.primary))).toBe(true);
      for (const k of doors) expect(disjoint(r, k)).toBe(true);
    }
    expect(disjoint(back[0]!, back[1]!)).toBe(true);
  });
  it('every registered content sprite fits its slot and stands on the contact point', () => {
    for (const [name, size] of Object.entries(CONTENT)) {
      const decor = Object.values(SPECIAL_DECOR).flat().find((d) => d!.name === name);
      const base = decor ? DECOR_SLOTS[decor.slot] : name.startsWith('enemy_') || SPECIAL_FIGURES.has(name) ? CONTENT_SLOTS.enemy : CONTENT_SLOTS.primary;
      const slot = ROOM_BOSSES.has(name) ? { ...base, maxW: GROUP_ROOM_BOSSES.has(name) ? ROOM_BOSS_GROUP_W : WIDE_ROOM_BOSSES.has(name) ? ROOM_BOSS_WIDE_W : ROOM_BOSS_MAX.w, maxH: TALL_ROOM_BOSSES.has(name) ? ROOM_BOSS_TALL_H : ROOM_BOSS_MAX.h } : WIDE_OBJECTS.has(name) ? { ...base, maxW: WIDE_MAX_W } : TALL_OBJECTS.has(name) ? { ...base, maxH: TALL_MAX_H } : base;
      if (ROOM_BOSSES.has(name)) {
        const tall = TALL_ROOM_BOSSES.has(name) ? { ...CONTENT_AREA, y: CONTENT_AREA.y + CONTENT_AREA.h - ROOM_BOSS_TALL_H, h: ROOM_BOSS_TALL_H } : CONTENT_AREA;
        const area = GROUP_ROOM_BOSSES.has(name) ? { ...tall, x: FLOOR_RECT.x + 4, w: ROOM_BOSS_GROUP_W } : WIDE_ROOM_BOSSES.has(name) ? { ...tall, x: FLOOR_RECT.x + 10, w: ROOM_BOSS_WIDE_W } : tall; // wide: on the floor, 10 px clear of the walls; group: 4 px
        expect(inside(slotRect(slot, size.w, size.h), area), name).toBe(true);
      }
      if (TALL_OBJECTS.has(name)) expect(inside(slotRect(slot, size.w, size.h), FLOOR_RECT), name).toBe(true);
      if (WIDE_OBJECTS.has(name)) expect(inside(slotRect(slot, size.w, size.h), CONTENT_AREA), name).toBe(true);
      expect(size.w, name).toBeLessThanOrEqual(slot.maxW);
      expect(size.h, name).toBeLessThanOrEqual(slot.maxH);
      const r = slotRect(slot, size.w, size.h);
      expect(r.y + r.h).toBe(slot.cy);
      expect(inside(r, ROOM_BOSSES.has(name) ? slotRect(slot, slot.maxW, slot.maxH) : slotBounds(slot))).toBe(true);
    }
  });
  it('task-pool-04: a room boss with `shadow: false` gets no floor shadow; the others do', () => {
    const levi = roomBossFrames('leviathan')[0]!, duke = roomBossFrames('duke')[0]!;
    expect(contentParts({ kind: 'task', enemy: levi }, [levi]).find((p) => p.name === levi)?.shadow).toBeUndefined();
    expect(contentParts({ kind: 'task', enemy: duke }, [duke]).find((p) => p.name === duke)?.shadow).toBe(true);
  });
  it('task-pool-04: a room boss with a base prop stands in it — the prop first (under it), looping, against the boss rect', () => {
    const boss = roomBossFrames('zulrah')[0]!, under = roomBossBaseFrames('zulrah');
    const [b, e] = contentParts({ kind: 'task', enemy: boss }, [boss]);
    const art = ROOM_BOSS_ART.zulrah!;
    expect(e).toMatchObject({ name: boss, w: art.w, h: art.h });
    expect(b).toMatchObject({ name: under[0], frames: under, fps: art.base!.fps, x: e!.x + art.base!.x, y: e!.y + e!.h + art.base!.y, w: art.base!.w, h: art.base!.h, layer: 'content' });
    expect(b!.x >= CONTENT_AREA.x && b!.x + b!.w <= CONTENT_AREA.x + CONTENT_AREA.w && b!.y + b!.h <= FLOOR_RECT.y + FLOOR_RECT.h).toBe(true); // on the floor
    expect(e!.y).toBeLessThan(0); // tall: rises over the top wall
    expect(e!.y).toBeGreaterThanOrEqual(CONTENT_AREA.y + CONTENT_AREA.h - ROOM_BOSS_TALL_H);
  });
});

describe('boss room (boss-teleport 3): a 2 × 2 room from the same kit parts', () => {
  const parts = bossRoomParts('floor_base_01');
  it('lines up with the grid: two cells plus the gap between them', () => {
    expect(BOSS_SIZE).toBe(2 * CELL + GAP);
  });
  it('is built from the kit parts plus the boss back wall and its tall corners, with no doors (the only exit is the hidden gate, boss-exit-door)', () => {
    const names = new Set(parts.map((p) => p.name));
    expect([...names].sort()).toEqual(['boss_brazier_03_sm_f0', 'boss_dais_03', 'boss_path_03', 'boss_pillar_03', 'boss_side_left_02', 'boss_side_right_02', 'boss_wall_bottom_02', 'boss_wall_top_03', 'floor_base_01']);
    expect(parts.find((p) => p.name === 'boss_wall_top_03')).toMatchObject({ x: WALL, y: 0, w: BOSS_SIZE - 2 * WALL, h: WALL_HD_H }); // over the floor's top (board-hd-07 junctions)
  });
  it('covers each wall run exactly once, every piece continuing its part from the right source offset (no seams)', () => {
    expect(parts.filter((p) => p.name === 'boss_wall_bottom_02')).toEqual([expect.objectContaining({ x: 0, y: BOSS_SIZE - WALL, w: BOSS_SIZE, h: WALL })]);
    for (const name of ['boss_side_left_02', 'boss_side_right_02']) { // one strip per side, top corner to bottom corner, uncut
      const side = parts.filter((p) => p.name === name).sort((a, b) => a.y - b.y);
      expect(side.map((p) => [p.y, p.h, p.oy])).toEqual([[0, BOSS_WALL_TOP, 0], [BOSS_WALL_TOP, BOSS_SIZE - BOSS_WALL_TOP - WALL, BOSS_WALL_TOP]]);
    }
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
  it('lays the processional path centred on the room, from right under the stairs to the bottom wall, under the walls', () => {
    const path = parts.find((p) => p.name === 'boss_path_03')!, dais = parts.find((p) => p.name === 'boss_dais_03')!;
    expect(path.x + path.w / 2).toBe(BOSS_SIZE / 2);
    expect(path.y).toBe(dais.y + dais.h); // board-hd-07: the stairs run straight into it, no floor between
    expect(path.y + path.h).toBe(BOSS_SIZE - WALL);
    expect(parts.indexOf(path)).toBeLessThan(parts.findIndex((p) => p.layer === 'wall'));
  });
  it('puts the dais centred against the back wall over the path top, with the boss standing on its top platform', () => {
    const dais = parts.find((p) => p.name === 'boss_dais_03')!;
    expect(dais.x + dais.w / 2).toBe(BOSS_SIZE / 2);
    const wall = parts.find((p) => p.name === 'boss_wall_top_03')!;
    expect(dais.y).toBeLessThan(wall.y + wall.h); // its top runs under the wall's base (board-hd-07 wall B)
    expect(parts.indexOf(wall)).toBeGreaterThan(parts.indexOf(dais));
    const top = BOSS_PLATFORM; // the platform inside the two lower treads
    expect(BOSS_CONTACT.x).toBeGreaterThan(top.x);
    expect(BOSS_CONTACT.x).toBeLessThan(top.x + top.w);
    expect(BOSS_CONTACT.y).toBeGreaterThan(top.y);
    expect(BOSS_CONTACT.y).toBeLessThanOrEqual(top.y + top.h);
    // the boss fits: its width hovers over the platform with ≥ 16 px either side, feet ≥ 32 px deep into it
    expect(top.w - 88).toBeGreaterThanOrEqual(32); // the HD Warden (boss_warden_02) is 88 wide
    expect(BOSS_CONTACT.y - top.y).toBeGreaterThanOrEqual(32);
  });
  it('places four pillars symmetrically, clear of the path, the dais and the label band; one broken stump', () => {
    const gap = (a: Rect, b: Rect) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    const path = parts.find((p) => p.name === 'boss_path_03')!, dais = parts.find((p) => p.name === 'boss_dais_03')!;
    const pillars = parts.filter((p) => p.name.startsWith('boss_pillar'));
    expect(pillars).toHaveLength(4);
    expect(pillars.every((p) => p.name === 'boss_pillar_03')).toBe(true); // board-hd-07 concept: the RD block on every spot, no broken stump yet
    for (const spot of BOSS_PILLARS) { // the footprint keeps its clearance; the upright HD pillar rises above it (board-hd-07)
      const foot = { x: spot.x, y: spot.y, w: BOSS_PILLAR, h: BOSS_PILLAR };
      expect(gap(foot, path)).toBeGreaterThanOrEqual(24);
      expect(gap(foot, dais)).toBeGreaterThanOrEqual(12); // board-hd-07 concept: the RD dais runs 13 px lower (its stairs)
    }
    for (const p of pillars) {
      expect(gap(p, dais)).toBeGreaterThanOrEqual(4); // never touches the dais
      expect(p.y + p.h).toBeLessThanOrEqual(BOSS_SIZE - WALL - 2 * 18 - 8); // above the two-line label band
      expect(pillars.some((q) => q.y === p.y && q.x + q.w / 2 === BOSS_SIZE - (p.x + p.w / 2))).toBe(true); // mirror partner
    }
  });
  it('flanks the dais with two braziers, symmetric, clear of the dais and the pillars', () => {
    const gap = (a: Rect, b: Rect) => Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), b.y - (a.y + a.h), a.y - (b.y + b.h));
    const dais = parts.find((p) => p.name === 'boss_dais_03')!;
    const braziers = parts.filter((p) => p.name === 'boss_brazier_03_sm_f0'); // board-hd-07: the RD concept's brazier; board-hd-08: its fire loop (RD, loop C)
    expect(braziers).toHaveLength(2);
    expect(braziers.map((b) => [b.frames, b.fps, b.phase])).toEqual([[BRAZIER_FRAMES, 12, 0], [BRAZIER_FRAMES, 12, 8]]); // out of step
    expect(braziers[0]!.x + braziers[0]!.w / 2 + braziers[1]!.x + braziers[1]!.w / 2).toBe(BOSS_SIZE);
    for (const b of braziers) {
      expect(gap(b, dais)).toBeGreaterThanOrEqual(24);
      for (const p of parts.filter((q) => q.name.startsWith('boss_pillar'))) expect(gap(b, p)).toBeGreaterThanOrEqual(24);
      expect(b.x).toBeGreaterThanOrEqual(WALL + 16);
    }
  });
  it('draws no sun-glow pulse over the HD back wall (board-hd-07: it hid the frieze\'s central figure)', () => {
    expect(parts.some((p) => p.name.startsWith('boss_sunglow'))).toBe(false);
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
    expect(BOSS_DOOR.y + BOSS_DOOR.h).toBe(65); // down to wall B's sill row
    for (const g of EMBLEM_GLOWS) expect(g.rect.x + g.rect.w / 2).toBe(BOSS_SIZE / 2); // each panel pair, mirrored round the axis
    expect(EMBLEM_GLOWS.map((g) => g.lead)).toEqual([300, 150, 0]); // lotus → ankh → eye: the cascade runs toward the gate
    const names = (d: 'sealed' | 'open') => bossRoomParts('floor_base_01', BOSS_SIZE, d).filter((p) => p.name.startsWith('boss_door_02') || p.name.endsWith('_02_lit')).map((p) => p.name);
    expect(names('sealed')).toEqual([]); // board-hd-07: sealed, the gate is the wall itself
    expect(names('open')).toEqual(['boss_door_02_f16', 'boss_lotus_02_lit', 'boss_ankhs_02_lit', 'boss_eyes_02_lit']); // parted, every emblem still lit
  });
});

describe('boss exit door reveal sequence (boss-exit-door-02, owner brief 2026-09-30)', () => {
  const T = EXIT_DOOR_TIMING, AT = EXIT_DOOR_AT;
  it('runs death → pause → orb → jolt → move → settle → open, with the brief\'s durations', () => {
    expect([T.pauseMs >= 300 && T.pauseMs <= 500, T.orbMs >= 300 && T.orbMs <= 500, T.joltMs >= 150 && T.joltMs <= 250, T.moveMs >= 1200 && T.moveMs <= 1800, T.settleMs >= 200 && T.settleMs <= 300]).toEqual([true, true, true, true, true]);
    const seen = Array.from({ length: 600 }, (_, i) => exitDoorAt(i * 10).phase).filter((p, i, a) => p !== a[i - 1]);
    expect(seen).toEqual(['death', 'pause', 'orb', 'jolt', 'move', 'settle', 'open']);
    expect(EXIT_DOOR_MS).toBe(5200);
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
    expect(exitDoorAt(EXIT_DOOR_MS)).toMatchObject({ frame: EXIT_DOOR_FRAMES.length - 1, flare: 1, flash: 0, dust: false, open: true });
    for (let t = AT.jolt; t <= EXIT_DOOR_MS; t += 10) expect(exitDoorAt(t).flare).toBe(1); // once woken, the eyes stay lit
    expect(EXIT_DOOR_FRAMES).toHaveLength(EXIT_DOOR_LIFT + 1);
  });
  it('while opening, the static door part is left out (the renderer plays the frames)', () => {
    expect(bossRoomParts('floor_base_01', BOSS_SIZE, 'opening').some((p) => p.name.startsWith('boss_door_02'))).toBe(false);
  });
});

describe('room light per room type (room-ambient-light)', () => {
  const shrine = configParts(resolveContent({ kind: 'shrine' }, ['content_shrine_01', 'content_shrine_f00'], 'Shrine')).find((p) => p.name === 'content_shrine_f00')!;
  const light = ROOM_LIGHT.content_shrine_f00!;
  it('the Cursed Shrine lights its room, animated or still', () => {
    expect(shrine.light).toBe(true);
    expect(ROOM_LIGHT.content_shrine_01).toBe(light);
  });
  it('is its own mood, not the crypt\'s: a green pool in a green-black dark', () => {
    expect(light).not.toBe(ROOM_LIGHT.content_crypt_01);
    const g = (c: number) => (c >> 8) & 255, r = (c: number) => (c >> 16) & 255, b = (c: number) => c & 255;
    for (const c of [light.pool.color, light.dark]) { expect(g(c)).toBeGreaterThan(r(c)); expect(g(c)).toBeGreaterThan(b(c)); }
  });
  it('breathes in step with the candle flames (a whole number of flame loops per breath)', () => {
    const loop = (SHRINE_FRAMES.length / SHRINE_FPS) * 1000;
    expect(light.pulse!.ms % loop).toBe(0);
    expect(lightStep(light, 0)).toBe(0); // the rest frame reduced motion shows
  });
  it('darkens outward ring by ring and fades down the corridor like the crypt', () => {
    const alphas = [...light.rings.map((x) => x.alpha), light.outer];
    for (let k = 1; k < alphas.length; k++) expect(alphas[k]!).toBeGreaterThan(alphas[k - 1]!);
    const runs = roomLight(light, shrine), at = (x: number, y: number) => runs.find((q) => q.y === y && x >= q.x && x < q.x + q.w)?.alpha ?? 0;
    expect(at(CELL - 1, 80)).toBe(light.outer);
    expect(at(CELL + 4, 80)).toBeGreaterThan(0);
    expect(at(CELL + 4, 80)).toBeLessThan(light.outer);
    expect(at(CELL + LIGHT_FADE, 80)).toBe(0);
  });
});
describe('Blood Altar light (room-ambient-light)', () => {
  const altar = configParts(resolveContent({ kind: 'altar' }, ['content_altar_01'], 'Altar')).find((p) => p.name === 'content_altar_01')!;
  const light = ROOM_LIGHT.content_altar_01!;
  it('the altar lights its room red: pool and dark both red-led', () => {
    expect(altar.light).toBe(true);
    for (const c of [light.pool.color, light.dark]) { expect((c >> 16) & 255).toBeGreaterThan((c >> 8) & 255); expect((c >> 16) & 255).toBeGreaterThan(c & 255); }
  });
  it('beats like a heart: a strong thump, a weaker one, then stillness', () => {
    const ms = light.pulse!.ms, at = (share: number) => lightStep(light, ms * share);
    expect(light.pulse!.beat).toBe('heart');
    expect(at(0)).toBe(0); // the rest frame reduced motion shows
    expect(at(HEART.lub)).toBe(LIGHT_STEPS);
    expect(at(HEART.lub + HEART.gap)).toBe(Math.round(LIGHT_STEPS * HEART.dub));
    expect(at(HEART.lub + HEART.gap / 2)).toBeLessThan(at(HEART.lub + HEART.gap)); // a dip between the two thumps
    for (const share of [0.5, 0.6, 0.7, 0.8, 0.9, 0.99]) expect(at(share)).toBe(0);
    expect(lightStep(light, ms * 3 + ms * HEART.lub)).toBe(LIGHT_STEPS); // repeats every beat
  });
  it('moves in small steps, never a jump (owner: "blocky" = steps too far apart)', () => {
    let prev = lightStep(light, 0), worst = 0;
    for (let t = 16; t <= light.pulse!.ms; t += 16) { const s = lightStep(light, t); worst = Math.max(worst, Math.abs(s - prev)); prev = s; }
    expect(worst).toBeLessThanOrEqual(8); // of 48 steps per frame at 60 fps
  });
});
describe('the other special rooms\' lights (room-ambient-light)', () => {
  const rgb = (c: number) => [(c >> 16) & 255, (c >> 8) & 255, c & 255] as const;
  const lit = (kind: string, name: string) => configParts(resolveContent({ kind } as never, [name], 'Room')).find((p) => p.name === name)!;
  it('every special room sprite lights its room', () => {
    for (const [kind, name] of [['vault', 'content_vault_02'], ['hall', 'content_hall_01'], ['joker', 'content_joker_f00'], ['joker', 'content_joker_01']] as const) expect(lit(kind, name).light, name).toBe(true);
    for (const n of ['content_anvil_01', 'content_anvil_02', 'content_anvil_03', 'content_anvil_04']) expect(ROOM_LIGHT[n], n).toBeUndefined(); // owner: the anvil "does not need ambient light"
    expect(lit('anvil', 'content_anvil_04').light).toBeUndefined();
  });
  it('each has its own colour: gold vault, yellow hall, purple-to-green joker', () => {
    const [vr, vg, vb] = rgb(ROOM_LIGHT.content_vault_02!.pool.color); expect(vr).toBeGreaterThan(vg); expect(vg).toBeGreaterThan(vb * 2);
    const joker = ROOM_LIGHT.content_joker_f00!, [jr, jg, jb] = rgb(joker.pool.color), [tr, tg, tb] = rgb(joker.pulse!.to!);
    expect(Math.min(jr, jb)).toBeGreaterThan(jg); expect(tg).toBeGreaterThan(Math.max(tr, tb));
    expect(new Set(Object.values(ROOM_LIGHT).map((l) => l.pool.color)).size).toBeGreaterThanOrEqual(11);
  });
  it('the Hall of Champions has depth: torchlight falling off band by band from the trophy (owner: one flat pool "feels flat")', () => {
    const hall = ROOM_LIGHT.content_hall_01!, part = lit('hall', 'content_hall_01');
    const runs = roomLight(hall, part), cy = Math.round(part.y + part.h * hall.cy), cx = part.x + part.w / 2;
    const along = Array.from({ length: hall.rx }, (_, k) => runs.find((r) => r.y === cy && cx + k >= r.x && cx + k < r.x + r.w)!);
    expect(along.every((r) => r.color === hall.pool.color)).toBe(true);
    for (let k = 1; k < along.length; k++) expect(along[k]!.alpha).toBeLessThanOrEqual(along[k - 1]!.alpha);
    expect(new Set(along.map((r) => r.alpha)).size).toBe(hall.halo!.bands);
    expect(along[0]!.alpha).toBeGreaterThan(along.at(-1)!.alpha * 3);
  });
  it('the gold gives off light: a halo that falls off from the pile and shimmers in brightness, not in size (owner: "a bright circle that moves")', () => {
    const vault = ROOM_LIGHT.content_vault_02!, part = lit('vault', 'content_vault_02');
    const cy = Math.round(part.y + part.h * vault.cy), cx = part.x + part.w / 2;
    const row = (step: number) => { const runs = roomLight(vault, part, step); return Array.from({ length: vault.rx + 6 }, (_, k) => runs.find((r) => r.y === cy && cx + k >= r.x && cx + k < r.x + r.w)); };
    const rest = row(0), full = row(LIGHT_STEPS), gold = (r: (typeof rest)[number]) => r?.color === vault.pool.color;
    expect(vault.pulse!.grow).toBe(0);
    expect(rest.map(gold)).toEqual(full.map(gold)); // the glow never moves its edge
    const lit0 = rest.filter(gold).map((r) => r!.alpha), lit1 = full.filter(gold).map((r) => r!.alpha);
    expect(new Set(lit0).size).toBe(vault.halo!.bands);
    for (let k = 1; k < lit0.length; k++) expect(lit0[k]!).toBeLessThanOrEqual(lit0[k - 1]!);
    lit0.forEach((a, k) => expect(lit1[k]! - a).toBeCloseTo(vault.pulse!.glow, 2)); // the whole glow brightens together
  });
  it('the flicker and the uneven swell loop without a seam and never jump', () => {
    for (const name of ['content_joker_f00']) {
      const l = ROOM_LIGHT[name]!, ms = l.pulse!.ms;
      expect(lightStep(l, ms)).toBe(lightStep(l, 0));
      expect(lightStep(l, ms * 2 + 500)).toBe(lightStep(l, 500));
      const steps = Array.from({ length: Math.ceil(ms / 16) + 1 }, (_, k) => lightStep(l, k * 16));
      expect(Math.max(...steps.slice(1).map((v, k) => Math.abs(v - steps[k]!)))).toBeLessThanOrEqual(8);
      expect(Math.max(...steps) - Math.min(...steps)).toBeGreaterThan(LIGHT_STEPS / 2); // it really moves
      expect(steps.every((v) => v >= 0 && v <= LIGHT_STEPS)).toBe(true);
    }
  });
  it('the Joker\'s pool goes dark between purple and green instead of blending through grey', () => {
    const joker = ROOM_LIGHT.content_joker_f00!, part = lit('joker', 'content_joker_f00');
    const poolAt = (step: number) => roomLight(joker, part, step).find((r) => r.color !== joker.dark);
    expect(poolAt(0)!.color).toBe(joker.pool.color);
    expect(poolAt(LIGHT_STEPS)!.color).toBe(joker.pulse!.to);
    expect(poolAt(LIGHT_STEPS / 2)).toBeUndefined();
    for (let s = 0; s <= LIGHT_STEPS; s++) { const c = poolAt(s)?.color; if (c !== undefined) expect([joker.pool.color, joker.pulse!.to]).toContain(c); }
  });
  it('an Ancient Portal lights its room in its own colour, per board and per pair', () => {
    const colours = new Set<number>();
    for (const t of ['toa', 'cox', 'tob'] as const) for (const pair of [0, 1]) {
      const l = ROOM_LIGHT[ancientPortalFrames(t, pair)[0]!]!;
      expect(l.pool.color).toBe(PORTAL_LIGHT_COLOR[t][pair]);
      colours.add(l.pool.color);
    }
    expect(colours.size).toBe(6);
  });
  it('a portal radiates: the light falls off from the ring and its crests only travel outward, in a seamless loop', () => {
    const p = portalPart(undefined, undefined, ancientPortalFrames('toa')), l = ROOM_LIGHT[p.name]!, colour = PORTAL_LIGHT_COLOR.toa[0];
    expect(l.pulse!.beat).toBe('radiate');
    const cx = p.x + p.w / 2, cy = Math.round(p.y + p.h * l.cy);
    expect(Math.abs(cy - PORTAL_CENTRE.y)).toBeLessThanOrEqual(1); // centred on the ring
    const row = (step: number) => { const runs = roomLight(l, p, step); return Array.from({ length: l.rx }, (_, k) => runs.find((r) => r.y === cy && cx + k >= r.x && cx + k < r.x + r.w)!); };
    const rest = row(0);
    expect(rest.every((r) => r.color === colour)).toBe(true);
    expect(rest[0]!.alpha).toBeGreaterThan(rest.at(-1)!.alpha * 3); // bright at the ring, faint at the edge
    // the ramp: 0 … LIGHT_STEPS-1, then round again, one step at a time
    const steps = Array.from({ length: 200 }, (_, k) => lightStep(l, (k * l.pulse!.ms) / 200));
    for (let k = 1; k < steps.length; k++) expect(steps[k]! - steps[k - 1]!).toBeGreaterThanOrEqual(0);
    expect(steps[0]).toBe(0);
    expect(Math.max(...steps)).toBe(LIGHT_STEPS - 1);
    expect(lightStep(l, l.pulse!.ms)).toBe(0);
    // seamless: one step past the last frame is the first again
    const edge = (step: number) => row(step).map((r) => r.alpha);
    const a = edge(LIGHT_STEPS - 1), b = edge(0);
    expect(Math.max(...a.map((v, k) => Math.abs(v - b[k]!)))).toBeLessThan(0.03);
    // outward: a quarter loop later the brightening has moved to bands further from the ring
    const gain = (from: number, to: number) => { const x = edge(from), y = edge(to); return x.map((v, k) => y[k]! - v); };
    const g = gain(0, LIGHT_STEPS / 4), brightest = g.indexOf(Math.max(...g)), g2 = gain(LIGHT_STEPS / 4, LIGHT_STEPS / 2), brightest2 = g2.indexOf(Math.max(...g2));
    expect(brightest2).toBeGreaterThan(brightest);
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

describe('Warden hover (board-hd-08)', () => {
  it('floats 0–6 whole px over a 2-s loop, eased at both ends', () => {
    const lifts = Array.from({ length: 121 }, (_, i) => hoverLift((i * WARDEN_HOVER.periodMs) / 120));
    expect(lifts[0]).toBe(0);
    expect(lifts[60]).toBe(6);
    expect(lifts[120]).toBe(0);
    expect(lifts.every((l) => Number.isInteger(l) && l >= 0 && l <= 6)).toBe(true);
    for (let i = 1; i < lifts.length; i++) expect(Math.abs(lifts[i]! - lifts[i - 1]!)).toBeLessThanOrEqual(1); // never skips a px
  });
  it('shrinks and fades its shadow as it rises', () => {
    const low = hoverShadow(0), high = hoverShadow(6);
    expect(high.rx).toBeLessThan(low.rx);
    expect(high.ry).toBeLessThanOrEqual(low.ry);
    expect(high.alpha).toBeLessThan(low.alpha);
    expect(high.alpha).toBeGreaterThan(0);
  });
});

describe('Warden defeat (board-hd-08: core overload)', () => {
  const D = WARDEN_DEFEAT;
  it('fits the door\'s death phase and plays every frame in order', () => {
    expect(DEFEAT_MS).toBe(EXIT_DOOR_TIMING.deathMs);
    let last = 0;
    for (let t = 0; t <= DEFEAT_MS + 500; t += 5) { const f = defeatAt(t, 0).frame; expect(f - last === 0 || f - last === 1).toBe(true); last = f; }
    expect(last).toBe(D.frames.length - 1);
  });
  it('hands over from the hover without a jump and lays the remains on the dais contact', () => {
    for (let lift = 0; lift <= WARDEN_HOVER.lift; lift++) expect(defeatAt(0, lift)).toMatchObject({ frame: 0, x: 0, y: 0 - lift, lift });
    const end = defeatAt(DEFEAT_MS, 4);
    expect(end).toMatchObject({ x: 0, lift: null, glow: 0, floor: 0, flash: null });
    expect(-WARDEN_HOVER.rest - D.bottom + end.y + D.ground).toBe(0); // the ground row on the contact
  });
  it('builds up, flashes once at the burst, then shakes out', () => {
    expect(defeatAt(D.burst - 1, 0).glow).toBeGreaterThan(0.99);
    expect(defeatAt(D.burst, 0).flash).toEqual({ color: 0xffffff, alpha: 0.5 });
    expect(defeatAt(D.burst + D.flashMs, 0).flash).toBeNull();
    for (let t = 0; t <= DEFEAT_MS; t += 7) { const a = defeatAt(t, 0); expect(Math.abs(a.x)).toBeLessThanOrEqual(3); expect(Number.isInteger(a.y)).toBe(true); }
    expect(defeatAt(D.burst + D.shakeMs, 0).x).toBe(0);
  });
  it('debris is deterministic, lands on the floor and stays there', () => {
    expect(DEFEAT_DEBRIS).toHaveLength(22);
    for (const p of DEFEAT_DEBRIS) {
      expect(debrisAt(p, 0, 30)).toMatchObject({ x: 0, y: 0 });
      for (let e = 0; e < 4000; e += 20) expect(debrisAt(p, e, 30).y).toBeLessThanOrEqual(30);
      expect(debrisAt(p, 4000, 30)).toEqual(debrisAt(p, 9000, 30));
      if (p.ember) expect(debrisAt(p, p.life, 30).alpha).toBe(0);
    }
  });
});

describe('boss portal (boss-portal-special): ½-size layers, doubled and floated by the board', () => {
  it('floats like every portal: 0 → 6 → 0 whole screen px over the 32-frame loop', () => {
    const lifts = Array.from({ length: 32 }, (_, f) => portalLift(f));
    expect(lifts[0]).toBe(0);
    expect(lifts[16]).toBe(PORTAL_LIFT);
    expect(lifts.every((l) => Number.isInteger(l) && l >= 0 && l <= PORTAL_LIFT)).toBe(true);
    expect(BOSS_PORTAL.shadow).toHaveLength(PORTAL_LIFT + 1); // a shadow for every lift
  });
  it('keeps its ring on the room centre and its frame inside the room at rest (the beam ends at the top edge)', () => {
    expect(BOSS_PORTAL.ring).toHaveLength(32);
    expect(PORTAL_CENTRE.x - BOSS_PORTAL.rest.x + (40 * BOSS_PORTAL.scale) / 2).toBe(CELL / 2);
    expect(PORTAL_CENTRE.y - BOSS_PORTAL.rest.y).toBeGreaterThanOrEqual(0);
  });
});

describe("a standing end boss's defeat take (Verzik flees as a bat)", () => {
  it('plays every frame once, in order, inside the door sequence\'s death phase and then holds the last frame', () => {
    const n = OLM_DIES.frames.length, seen = new Set<number>();
    let last = 0;
    for (let t = 0; t <= EXIT_DOOR_TIMING.deathMs + 2000; t += 5) { const f = diesFrameAt(t, n); expect(f - last === 0 || f - last === 1).toBe(true); seen.add(f); last = f; }
    expect(seen.size).toBe(n);
    expect(diesFrameAt(0, n)).toBe(0);
    expect(diesFrameAt(EXIT_DOOR_TIMING.deathMs - 1, n)).toBe(n - 1);
    expect(diesFrameAt(Infinity, n)).toBe(n - 1);
  });
  it("Olm's body stays: his take rests on the dais with a shadow under every frame", () => {
    expect(BOSS_HD.cox?.dies).toBe(OLM_DIES);
    expect(OLM_DIES.rests).toBe(true);
    expect(OLM_DIES.shadow).toHaveLength(OLM_DIES.frames.length);
    expect(OLM_DIES.shadow.every((k) => k >= 1)).toBe(true);
  });
  it('plays a long take over its own length and holds the door sequence back by the difference; a normal take holds nothing back', () => {
    const long = { ...VERZIK_DIES, ms: 4000 }, n = 38;
    expect(diesFrameAt(0, n, long.ms)).toBe(0);
    expect(diesFrameAt(EXIT_DOOR_TIMING.deathMs, n, long.ms)).toBeLessThan(n - 1); // still playing when the normal death phase would end
    expect(diesFrameAt(long.ms - 1, n, long.ms)).toBe(n - 1);
    expect(diesLead(long)).toBe(4000 - EXIT_DOOR_TIMING.deathMs);
    expect(VERZIK_DIES.frames).toHaveLength(29); // PROMPTS 286 + 293: she flaps in place and flies off — longer than the death phase
    expect(diesLead(VERZIK_DIES)).toBe(3800 - EXIT_DOOR_TIMING.deathMs);
    expect(diesFrameAt(VERZIK_DIES.ms! - 1, 29, VERZIK_DIES.ms)).toBe(28);
    expect(diesLead(OLM_DIES)).toBe(0);
    expect(diesLead(undefined)).toBe(0);
    expect(exitDoorAt(-diesLead(long))).toMatchObject({ phase: 'death', frame: 0, open: false }); // the door's clock before it starts
  });
  it('has a shadow share per frame that is gone by the end (she flies off)', () => {
    expect(BOSS_HD.tob?.dies).toBe(VERZIK_DIES);
    expect(VERZIK_DIES.shadow).toHaveLength(VERZIK_DIES.frames.length);
    expect(VERZIK_DIES.shadow[0]).toBe(1);
    expect(VERZIK_DIES.shadow.at(-1)).toBe(0);
  });
});

describe("Verzik's own boss room: a gothic hall on the shared floor (verzik-boss-room)", () => {
  const tob = BOSS_ROOM_STYLE.tob!;
  const parts = (d: 'sealed' | 'opening' | 'open') => bossRoomParts('floor_base_01', BOSS_SIZE, d, tob);
  it('draws the hall as the whole room in its own colours — floor, furniture and walls in one image, no kit wall over it', () => {
    expect(bossRoomStyle('tob')).toBe(tob);
    expect(parts('sealed')[0]).toMatchObject({ name: 'boss_tob_hall', x: 0, y: 0, w: BOSS_SIZE, h: BOSS_SIZE, untinted: true });
    const names = parts('sealed').map((p) => p.name);
    for (const n of ['floor_base_01', 'boss_path_03', 'boss_dais_03', 'boss_pillar_03', 'boss_wall_top_03', 'boss_side_left_02', 'boss_side_right_02', 'boss_wall_bottom_02']) expect(names).not.toContain(n);
  });
  it('lets the two candelabra breathe, mirrored at the axis and half a breath apart, in every door state', () => {
    for (const d of ['sealed', 'opening', 'open'] as const) {
      const lights = parts(d).filter((p) => p.name === 'boss_tob_candle_f0');
      expect(lights).toHaveLength(2);
      expect(lights[0]!.x + lights[0]!.w / 2 + lights[1]!.x + lights[1]!.w / 2).toBe(BOSS_SIZE);
      expect(lights[0]!.phase).not.toBe(lights[1]!.phase);
      expect(lights.every((p) => p.untinted && p.frames?.length === 8)).toBe(true);
    }
  });
  it('lights the four niches once she is beaten, mirrored at the axis, and not before', () => {
    expect(parts('sealed').some((p) => p.name === 'boss_tob_glow')).toBe(false);
    const glows = parts('open').filter((p) => p.name === 'boss_tob_glow');
    expect(glows).toHaveLength(4);
    expect(glows.reduce((sum, g) => sum + g.x + g.w / 2, 0)).toBe(2 * BOSS_SIZE);
    expect(glows.every((g) => g.y + g.h / 2 < BOSS_WALL_TOP + 8)).toBe(true); // on the back wall
  });
});

describe("the Great Olm's own boss room: a crystal cave (olm-boss-room)", () => {
  const cox = BOSS_ROOM_STYLE.cox!;
  const parts = (d: 'sealed' | 'opening' | 'open') => bossRoomParts('floor_base_01', BOSS_SIZE, d, cox);
  const names = (d: 'sealed' | 'opening' | 'open') => parts(d).map((p) => p.name);
  it('leaves the Egyptian room and the themes without a style as they were', () => {
    expect(bossRoomStyle('toa')).toBe(BOSS_ROOM_DEFAULT);
    expect(bossRoomParts('floor_base_01')).toEqual(bossRoomParts('floor_base_01', BOSS_SIZE, 'sealed', BOSS_ROOM_DEFAULT));
  });
  it('draws the cave as the whole inside, in its own colours, framed by the kit\'s side and bottom walls', () => {
    const own = parts('sealed');
    expect(own[0]).toMatchObject({ name: 'boss_cox_cave', x: 0, y: 0, w: BOSS_SIZE, h: BOSS_SIZE, untinted: true });
    for (const n of ['floor_base_01', 'boss_path_03', 'boss_dais_03', 'boss_pillar_03', 'boss_wall_top_03', BRAZIER_FRAMES[0]!]) expect(names('sealed')).not.toContain(n);
    for (const n of ['boss_side_left_02', 'boss_side_right_02', 'boss_wall_bottom_02']) expect(own.some((p) => p.name === n && !p.untinted)).toBe(true);
    expect(own.findIndex((p) => p.name === 'boss_side_left_02')).toBeGreaterThan(0); // the walls go over the cave image
  });
  it('seals the cave mouth with the crystal barricade on the room\'s axis, leaves it to the renderer while it shatters, and ends on the empty last frame', () => {
    expect(COX_DOOR_FRAMES).toHaveLength(EXIT_DOOR_FRAMES.length);
    expect(cox.door.rect.x + cox.door.rect.w / 2).toBe(BOSS_SIZE / 2);
    expect(names('sealed')).toContain(COX_DOOR_FRAMES[0]);
    expect(names('opening').some((n) => n.startsWith('boss_cox_crystal_door'))).toBe(false);
    expect(names('open')).toContain(COX_DOOR_FRAMES.at(-1));
  });
  it('lets the two lights breathe half a pulse apart and wakes every crystal, mirrored, only once he is beaten', () => {
    const lights = parts('sealed').filter((p) => p.name === 'boss_cox_glow_f0');
    expect(lights).toHaveLength(COX_LIGHTS.length);
    expect(lights.map((p) => p.phase)).toEqual([0, 4]);
    expect(names('sealed')).not.toContain('boss_cox_glow');
    const lit = parts('open').filter((p) => p.name === 'boss_cox_glow');
    expect(lit).toHaveLength(COX_CRYSTALS.length);
    for (const g of lit) expect(lit.some((o) => o.y === g.y && o.x + o.w / 2 === BOSS_SIZE - (g.x + g.w / 2))).toBe(true);
  });
});

describe('board-ambience-per-theme: the top wall carvings per board', () => {
  it('ToA keeps the Egyptian band; ToB and CoX have their own re-carved one', async () => {
    const { WALL_TOP_ART } = await import('./roomKit');
    expect(WALL_TOP_ART).toEqual({ toa: 'wall_top_01', tob: 'wall_top_tob_01', cox: 'wall_top_cox_01' });
  });
});

describe('board-ambience-per-theme: the wall light per board', () => {
  it('ToA keeps the tinted torch; ToB and CoX have 8 own frames, their own glow colour, and are drawn untinted', async () => {
    const { SCONCE_ART, SCONCE_FRAMES, SCONCE_GLOW } = await import('./roomKit');
    expect(SCONCE_ART.toa).toEqual({ frames: SCONCE_FRAMES, glow: SCONCE_GLOW.color, own: false });
    for (const t of ['tob', 'cox'] as const) { expect(SCONCE_ART[t].frames).toHaveLength(SCONCE_FRAMES.length); expect(SCONCE_ART[t].frames[0]).toBe(`ambience_sconce_${t}_f00`); expect(SCONCE_ART[t].own).toBe(true); expect(SCONCE_ART[t].glow).not.toBe(SCONCE_GLOW.color); }
  });
});

describe('board-ambience-per-theme: ToB corner cobwebs vary per room', () => {
  it('each corner decides for itself: rooms have none to four webs, big and small mixed, always inside the floor corners', async () => {
    const { cobwebParts, COBWEB, COBWEB_ART, FLOOR_RECT: F } = await import('./roomKit');
    const counts = new Map<number, number>(); let big = 0, small = 0;
    for (let i = 0; i < 600; i++) {
      const parts = cobwebParts(`tob:room-${i}`);
      counts.set(parts.length, (counts.get(parts.length) ?? 0) + 1);
      for (const p of parts) {
        expect(COBWEB_ART).toContain(p.name); expect(p.untinted).toBe(true);
        expect([F.x, F.x + F.w - COBWEB.size]).toContain(p.x); expect([F.y, F.y + F.h - COBWEB.size]).toContain(p.y);
        expect(p.name.endsWith(`${p.y === F.y ? 't' : 'b'}${p.x === F.x ? 'l' : 'r'}`)).toBe(true);
        if (p.name.includes('_a_')) big++; else small++;
      }
      expect(cobwebParts(`tob:room-${i}`)).toEqual(parts); // stable per room
    }
    for (const n of [0, 1, 2, 3, 4]) expect(counts.get(n) ?? 0).toBeGreaterThan(0);
    expect(big).toBeGreaterThan(small * 0.8); expect(small).toBeGreaterThan(big * 0.5);
  });
});

describe('board-ambience-per-theme: CoX crystal clusters stand in room corners', () => {
  it('none to two per room, against the walls, the right-hand ones mirrored, clear of the carved top band', async () => {
    const { crystalParts, CRYSTAL, CRYSTAL_ART, FLOOR_RECT: F } = await import('./roomKit');
    const counts = new Map<number, number>();
    for (let i = 0; i < 600; i++) {
      const parts = crystalParts(`cox:room-${i}`);
      counts.set(parts.length, (counts.get(parts.length) ?? 0) + 1);
      expect(parts.length).toBeLessThanOrEqual(CRYSTAL.max);
      for (const p of parts) {
        expect(CRYSTAL_ART).toContain(p.name); expect(p.untinted).toBe(true);
        expect([F.x, F.x + F.w - CRYSTAL.w]).toContain(p.x);
        expect(p.name.endsWith('_r')).toBe(p.x !== F.x);
        expect(p.y).toBeGreaterThanOrEqual(F.y); expect(p.y + p.h).toBeLessThanOrEqual(F.y + F.h);
      }
    }
    for (const n of [0, 1, 2]) expect(counts.get(n) ?? 0).toBeGreaterThan(0);
  });
});

