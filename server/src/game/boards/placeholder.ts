import { DEFAULT_RULES, TASK_POOL } from '@runecrawl/shared';
import { gridBoard, type GridRules, type GridSpec } from './grid.js';

/**
 * Placeholder board: three rectangular grid labyrinths of ≈ 75 rooms — 9×9, 7×10 (tall) and 12×6 (a long gallery; board-size-15x, owner 2026-10-29:
 * 1.5× for the smaller 7–10 h rooms, ≈ 162 Monster Rooms), each starting in another corner
 * (owner, 2026-09-30: rectangles fit better than the L / U shapes; board-layouts-01), raid-gated in the order ToA → CoX → ToB (themes toa/cox/tob).
 * Tasks: the owner-approved pool (task-pool-02, `TASK_POOL` from scripts/task-pool-export.mjs) — Monster Rooms drawn over
 * the whole board, each raid's boss room its own.
 */
const specs: GridSpec[] = [
  {
    id: 'sewers',
    name: 'The Sunken Tombs',
    theme: 'toa',
    cols: 9,
    rows: 9,
    seed: 2407,
    loops: 10,
    tasks: [], // task-pool-02: drawn from the pool for the whole board (`gridBoard`)
    chests: [['null-shard'], ['shield'], ['smoke-bomb']],
    boss: { name: 'Tombs of Amascut', task: TASK_POOL.boss.toa },
  },
  {
    id: 'catacombs',
    name: 'The Mossy Chambers',
    theme: 'cox',
    cols: 7,
    rows: 10,
    start: { x: 0, y: 9 }, // bottom-left
    seed: 3508,
    loops: 9,
    tasks: [], // task-pool-02: drawn from the pool for the whole board (`gridBoard`)
    chests: [['null-shard', 'footprints'], ['clairvoyance'], ['shield']],
    boss: { name: 'Chambers of Xeric', task: TASK_POOL.boss.cox },
  },
  {
    id: 'volcano',
    name: 'The Blood Crypts',
    theme: 'tob',
    cols: 12,
    rows: 6,
    start: { x: 11, y: 0 }, // top-right (next to the old right-edge boss exit until boss-teleport-02 replaces it with the teleport)
    seed: 4609,
    loops: 7,
    tasks: [], // task-pool-02: drawn from the pool for the whole board (`gridBoard`)
    chests: [['cloak'], ['thiefs-hand'], ['null-shard']],
    boss: { name: 'Theatre of Blood', task: TASK_POOL.boss.tob },
  },
];

export const PLACEHOLDER_ID = 'placeholder-v2';

/** The labyrinths' seeds (scripts/board-seed-scan.ts shifts them to find a board the tests' assumptions hold on). */
export const placeholderSeeds = (): number[] => specs.map((s) => s.seed);

/** The placeholder board under an event's rules (room-types-02: the room-type distribution comes from them). */
export const buildPlaceholder = (rules: GridRules, seedOffset = 0) =>
  gridBoard(PLACEHOLDER_ID, 'Placeholder dungeon', seedOffset ? specs.map((s) => ({ ...s, seed: s.seed + seedOffset })) : specs, rules, TASK_POOL.monster);

/** The placeholder board under the default rules (every event without room / crypt overrides plays this one). */
export const placeholderBoard = buildPlaceholder(DEFAULT_RULES);
