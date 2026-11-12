import { describe, expect, it } from 'vitest';
import { enemySpriteFor } from './enemies';
import { CONTENT, MULTI_TURN, configParts, multiTurnAt, resolveContent, roomBossFrames } from './roomKit';
import { MULTI_ROOM_BOSSES } from './multiRooms';

describe('enemySpriteFor (task-pool-04)', () => {
  it("a pool task shows its boss, by the pool id's boss key", () => {
    expect(enemySpriteFor({ title: "Vorkath: 4 Vorkath's heads", pool: 'vorkath#1' })).toBe('enemy_vorkath_f00');
    expect(enemySpriteFor({ title: 'Vorkath: a Dragonbone necklace, or 5 Vorkath\'s heads', pool: 'vorkath#2' })).toBe(roomBossFrames('vorkath')[0]);
    expect(CONTENT[enemySpriteFor({ pool: 'vorkath#1' })!]).toBeTruthy();
    expect(enemySpriteFor({ title: 'Zulrah: 3 Zulrah uniques', pool: 'zulrah#1' })).toBe('enemy_zulrah_f00');
    expect(enemySpriteFor({ title: 'General Graardor: 3 Bandos uniques', pool: 'graardor#1' })).toBe('enemy_graardor_f00');
    expect(enemySpriteFor({ pool: 'kreearra#1' })).toBe('enemy_kreearra_f00');
    expect(enemySpriteFor({ pool: 'kq#1' })).toBe('enemy_kq_f00');
    expect(enemySpriteFor({ pool: 'kril#2' })).toBe('enemy_kril_f00');
    expect(enemySpriteFor({ title: 'Commander Zilyana: 3 Saradomin uniques', pool: 'zilyana#1' })).toBe('enemy_zilyana_f00');
    expect(enemySpriteFor({ title: 'Vardorvis: 1 Blood quartz', pool: 'vardorvis#1' })).toBe('enemy_vardorvis_f00');
    expect(enemySpriteFor({ pool: 'cerberus#1' })).toBe('enemy_cerberus_f00');
    expect(enemySpriteFor({ pool: 'hydra#1' })).toBe('enemy_hydra_f00');
    expect(enemySpriteFor({ pool: 'kbd#1' })).toBe('enemy_kbd_f00');
    expect(enemySpriteFor({ pool: 'muspah#1' })).toBe('enemy_muspah_f00');
    expect(enemySpriteFor({ pool: 'duke#1' })).toBe('enemy_duke_f00');
    expect(enemySpriteFor({ pool: 'leviathan#1' })).toBe('enemy_leviathan_f00');
    expect(enemySpriteFor({ pool: 'whisperer#1' })).toBe('enemy_whisperer_f00');
    expect(enemySpriteFor({ pool: 'barrows#1' })).toBe('enemy_barrows_f00');
    expect(enemySpriteFor({ pool: 'araxxor#1' })).toBe('enemy_araxxor_f00');
    expect(enemySpriteFor({ pool: 'kraken#1' })).toBe('enemy_kraken_f00');
    expect(enemySpriteFor({ pool: 'thermy#1' })).toBe('enemy_thermy_f00');
    expect(enemySpriteFor({ pool: 'sire#1' })).toBe('enemy_sire_f00');
    expect(enemySpriteFor({ pool: 'gg#1' })).toBe('enemy_gg_f00');
    expect(enemySpriteFor({ pool: 'dks#1' })).toBe('enemy_dks_f00');
    expect(enemySpriteFor({ pool: 'bears#1' })).toBe('enemy_bears_f00');
    expect(enemySpriteFor({ pool: 'skeletons#1' })).toBe('enemy_skeletons_f00');
    expect(enemySpriteFor({ pool: 'spiders#1' })).toBe('enemy_spiders_f00');
    expect(enemySpriteFor({ pool: 'scorpia#1' })).toBe('enemy_scorpia_f00');
    expect(enemySpriteFor({ pool: 'crazyarch#1' })).toBe('enemy_crazyarch_f00');
    expect(enemySpriteFor({ pool: 'titans#1' })).toBe('enemy_titans_f00');
    expect(enemySpriteFor({ pool: 'doom#1' })).toBe('enemy_doom_f00');
    expect(enemySpriteFor({ pool: 'cg#1' })).toBe('enemy_cg_f00');
    expect(enemySpriteFor({ pool: 'gauntlet#1' })).toBe('enemy_gauntlet_f00');
    expect(enemySpriteFor({ pool: 'lunar#1' })).toBe('enemy_lunar_f00');
    expect(enemySpriteFor({ pool: 'hueycoatl#1' })).toBe('enemy_hueycoatl_f00');
    expect(enemySpriteFor({ pool: 'sarachnis#1' })).toBe('enemy_sarachnis_f00');
    expect(enemySpriteFor({ pool: 'amoxliatl#1' })).toBe('enemy_amoxliatl_f00');
    expect(enemySpriteFor({ pool: 'madangel#1' })).toBe('enemy_madangel_f00');
    expect(enemySpriteFor({ pool: 'shellbane#1' })).toBe('enemy_shellbane_f00');
    expect(enemySpriteFor({ pool: 'brutus#1' })).toBe('enemy_brutus_f00');
    expect(enemySpriteFor({ pool: 'maggot#1' })).toBe('enemy_maggot_f00');
    for (const k of ['grail', 'elves', 'bloodshard', 'revenants']) expect(enemySpriteFor({ pool: `${k}#1` })).toBe(`enemy_${k}_f00`);
  for (const k of ['clueb', 'cluee', 'cluem', 'clueh']) expect(enemySpriteFor({ pool: `${k}#1` })).toBe('enemy_uri_f00');
  expect(enemySpriteFor({ pool: 'toa#2' })).toBe('enemy_chesttoa_f00');
  expect(enemySpriteFor({ pool: 'rkebos#1' })).toBe('enemy_chestcox_f00');
  expect(enemySpriteFor({ pool: 'rmory#1' })).toBe('enemy_chesttob_f00');
  expect(enemySpriteFor({ pool: 'gorilla#2' })).toBe('enemy_gorilla_f00');
  expect(enemySpriteFor({ pool: 'slayer#1' })).toBe('enemy_slayer_f00'); // Konar quo Maten
  for (const k of ['tormented', 'dt2', 'gwd', 'wards']) expect(enemySpriteFor({ pool: `${k}#1` })).toBe(`enemy_${k}_f00`); // Tormented Demon, Mysterious Figure, Frozen Door, Blighted Volcano
  expect(enemySpriteFor({ pool: 'varlamore#1' })).toBe('enemy_varlamore_f00'); // Renu
  for (const pool of ['rtc#1', 'rcb#1', 'rtb#1', 'raids#1']) expect(enemySpriteFor({ pool })).toBe('enemy_chesttfa_f00'); // multi-raid rooms: one shared chest
  });
  it('bosses without art yet and multi-boss rooms show none; the old placeholder monsters still read the title', () => {
    expect(enemySpriteFor({ title: 'Nex: 3 Nex uniques', pool: 'nex#1' })).toBeUndefined();
    expect(enemySpriteFor({ title: "Zulrah + Vorkath: a Zulrah unique and 2 Vorkath's heads", pool: 'mzv#1' })).toBe('multi_mzv'); // its bosses take turns in the room
    expect(enemySpriteFor({ title: 'Chaos', pool: 'mcf#1' })).toBe('multi_mcf'); // Chaos Elemental + Chaos Fanatic (owner 2026-11-12)
    expect(enemySpriteFor({ title: 'Skeletons: 5 Bones' })).toBe('enemy_skeleton_01');
    expect(enemySpriteFor(undefined)).toBeUndefined();
  });
});

describe('multi-boss rooms (task-pool-04: the bosses take turns)', () => {
  it('every boss of every multi room has art', () => {
    for (const [id, keys] of Object.entries(MULTI_ROOM_BOSSES)) {
      expect(keys.length, id).toBeGreaterThan(1);
      for (const key of keys) expect(CONTENT[roomBossFrames(key)[0]!], id + ' ' + key).toBeDefined();
    }
    expect(MULTI_ROOM_BOSSES.myg).toHaveLength(3); // the God Wars room turns through all three
  });
  it('puts every boss on the enemy spot, numbered for its turn', () => {
    const names = MULTI_ROOM_BOSSES.mdg!.map((key) => roomBossFrames(key)[0]!);
    const parts = configParts(resolveContent({ kind: 'task', enemy: 'multi_mdg' }, names)).filter((p) => names.includes(p.name));
    expect(parts.map((p) => p.name)).toEqual(names);
    expect(parts.map((p) => p.turn)).toEqual([{ i: 0, n: 2 }, { i: 1, n: 2 }]);
    const single = configParts(resolveContent({ kind: 'task', enemy: names[0] }, names)).find((p) => p.name === names[0])!;
    expect([parts[0]!.x, parts[0]!.y]).toEqual([single.x, single.y]); // exactly where a single room's boss stands
    expect(single.turn).toBeUndefined();
    expect(resolveContent({ kind: 'task', enemy: 'multi_mdg' }, names.slice(1)).enemy).toBeUndefined(); // a boss's art missing: no group
  });
  it('shows one boss while it holds and changes over through the dark shape', () => {
    const { holdMs, changeMs } = MULTI_TURN, cycle = holdMs + changeMs;
    expect([0, 1, 2].map((i) => multiTurnAt(1000, i, 3))).toEqual([{ alpha: 1, dark: 0 }, { alpha: 0, dark: 0 }, { alpha: 0, dark: 0 }]);
    const mid = [0, 1, 2].map((i) => multiTurnAt(holdMs + changeMs / 2, i, 3));
    expect(mid[0]!.dark).toBe(1); expect(mid[0]!.alpha + mid[1]!.alpha).toBeCloseTo(1); expect(mid[2]!.alpha).toBe(0);
    expect(multiTurnAt(cycle + 10, 1, 3)).toEqual({ alpha: 1, dark: 0 }); // the next one stands there
    expect(multiTurnAt(cycle * 3 + 10, 0, 3)).toEqual({ alpha: 1, dark: 0 }); // and round again
    expect(multiTurnAt(cycle * 2 + holdMs + changeMs / 2, 0, 3).alpha).toBeCloseTo(0.5); // the last hands back to the first
  });
});
