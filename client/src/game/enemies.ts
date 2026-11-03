/**
 * Which enemy a task room shows. task-pool-04: a pool task's boss comes from its `pool` id (`enemySpriteFor`); the old
 * placeholder monsters (content-kit tickets 6–7) are read off the title's leading noun ("Skeletons: 5 Bones"). Kinds
 * without art in the atlas simply draw nothing (the layout filters by available frames).
 */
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

/** task-pool-04: the boss sprite per pool boss (the task's `pool` id before '#', e.g. 'vorkath#2' → 'vorkath'); added one
 * at a time as the owner approves them. Multi-boss rooms (their own ids, e.g. 'mzv#1') wait for their own look. */
const ROOM_BOSS_SPRITES: Readonly<Record<string, string>> = {
  vorkath: 'enemy_vorkath_f00',
};

/** The enemy sprite a task room shows: its pool boss's, else the old placeholder monsters read off the title. */
export function enemySpriteFor(task: { title?: string; pool?: string } | undefined): string | undefined {
  const boss = task?.pool ? ROOM_BOSS_SPRITES[task.pool.split('#')[0]!] : undefined;
  if (boss) return boss;
  const kind = enemyFor(task?.title);
  return kind ? enemySprite(kind) : undefined;
}
