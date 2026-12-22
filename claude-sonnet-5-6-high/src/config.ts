/** Playfield size. The rows above the visible area form a hidden buffer. */
export const COLUMNS = 10;
export const VISIBLE_ROWS = 20;
export const HIDDEN_ROWS = 20;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export const PREVIEW_COUNT = 5;
export const LINES_PER_LEVEL = 10;

/** Milliseconds a grounded piece waits before it locks. */
export const LOCK_DELAY = 500;
/** Moves and rotations that may restart the lock delay before the piece must lock. */
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_FACTOR = 20;

/** Delayed auto shift: pause before a held direction starts repeating. */
export const DAS = 167;
/** Auto repeat rate: time between repeated shifts. */
export const ARR = 33;

/** Milliseconds per row at the given level (the speed stops rising at level 20). */
export function gravityInterval(level: number): number {
  const step = Math.min(level, 20) - 1;
  return Math.pow(0.8 - step * 0.007, step) * 1000;
}
