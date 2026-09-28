/**
 * Which enemy a task room shows (content-kit tickets 6–7). The board only knows the task title
 * ("Skeletons: 5 Bones"), so the enemy kind is read off its leading noun; kinds without art in the atlas
 * simply draw nothing (the layout filters by available frames). Sprite name = `enemy_<kind>_01`.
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
