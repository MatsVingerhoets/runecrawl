/**
 * team-panel-03 (owner 2026-10-04, "lets go with the icons"): Active effects is ONE row of icon chips that never grows
 * the card. `capacity` = how many chips fit the row's width (EFFECT_CHIP px each, EFFECT_GAP between); when the effects
 * do not all fit, the last place becomes a "+N" chip for the rest.
 */
export const EFFECT_CHIP = 60;
export const EFFECT_GAP = 6;
export const chipCapacity = (rowWidth: number): number => Math.max(1, Math.floor((rowWidth + EFFECT_GAP) / (EFFECT_CHIP + EFFECT_GAP)));
export function effectsShown<T>(effects: readonly T[], capacity: number): { shown: T[]; more: number } {
  if (effects.length <= capacity) return { shown: [...effects], more: 0 };
  const room = Math.max(0, capacity - 1);
  return { shown: effects.slice(0, room), more: effects.length - room };
}
