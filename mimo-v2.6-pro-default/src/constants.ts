// Shared board geometry and timing constants.

export const COLS = 10;
export const ROWS = 22;
/** Rows above the visible field, used as kick / rotation headroom. */
export const HIDDEN_ROWS = 2;
export const VISIBLE_ROWS = ROWS - HIDDEN_ROWS;
export const CELL = 30;

export const SPAWN_X = 3;
export const SPAWN_Y = HIDDEN_ROWS;

export const NEXT_COUNT = 5;

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_INTERVAL_MS = 50;
export const DAS_MS = 150;
export const ARR_MS = 35;

/**
 * Guideline gravity: the time one row takes on a given level.
 * level 1 -> 1000ms, level 2 -> 793ms, level 3 -> 618ms ...
 */
export function gravityIntervalMs(level: number): number {
  const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
  return Math.max(10, seconds * 1000);
}
