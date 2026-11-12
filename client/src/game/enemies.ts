/**
 * Which enemy a task room shows. task-pool-04: a pool task's boss comes from its `pool` id (`enemySpriteFor`); the old
 * placeholder monsters (content-kit tickets 6–7) are read off the title's leading noun ("Skeletons: 5 Bones"). Kinds
 * without art in the atlas simply draw nothing (the layout filters by available frames).
 */
import { MULTI_ENEMY, ROOM_BOSS_ART, ROOM_BOSS_POOL_ART, roomBossFrames } from './roomKit';
import { MULTI_ROOM_LAYOUT, MULTI_ROOM_SINGLE } from './multiRooms';

export type EnemyKind = 'skeleton' | 'rat' | 'zombie' | 'ghoul' | 'slime' | 'hill_giant' | 'moss_giant';

const KINDS: readonly [RegExp, EnemyKind][] = [
  [/^skeletons?\b/i, 'skeleton'],
  [/^giant rats?\b/i, 'rat'],
  [/^zombies?\b/i, 'zombie'],
  [/^ghouls?\b/i, 'ghoul'],
  [/^cave slimes?\b/i, 'slime'],
  [/^hill giants?\b/i, 'hill_giant'],
  [/^moss giants?\b/i, 'moss_giant'],
];

/** The enemy kind for a task title, if the title names one of the tomb's encounters. */
export function enemyFor(title: string | undefined): EnemyKind | undefined {
  if (!title) return undefined;
  return KINDS.find(([re]) => re.test(title.trim()))?.[1];
}
export const enemySprite = (kind: EnemyKind) => `enemy_${kind}_01`;


/** The enemy sprite a task room shows: its pool boss's, else the old placeholder monsters read off the title. */
export function enemySpriteFor(task: { title?: string; pool?: string } | undefined): string | undefined {
  // task-pool-04: the pool boss (the `pool` id before '#', e.g. 'vorkath#2' → 'vorkath') when its art is approved
  // (roomKit ROOM_BOSS_ART); a multi-boss room (its own id, e.g. 'mzv#1') shows all its bosses (`multi_mzv`, option D,
  // owner 2026-11-12), or its one boss with art
  const pool = task?.pool?.split('#')[0];
  if (pool && MULTI_ROOM_LAYOUT[pool]) return MULTI_ENEMY + pool;
  const key = pool && (MULTI_ROOM_SINGLE[pool] ?? ROOM_BOSS_POOL_ART[pool] ?? pool); // clue rooms show Uri, raid rooms their chest
  if (key && ROOM_BOSS_ART[key]) return roomBossFrames(key)[0];
  const kind = enemyFor(task?.title);
  return kind ? enemySprite(kind) : undefined;
}
