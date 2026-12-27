/**
 * Tetris Guideline timing and scoring rules.
 */

/** Seconds a grounded piece waits before locking. */
export const LOCK_DELAY = 0.5;
/** How many moves or rotations may restart the lock delay of one piece. */
export const MAX_LOCK_RESETS = 15;
/** Soft drop falls this many times faster than gravity. */
export const SOFT_DROP_FACTOR = 20;
/** Seconds of 3-2-1 countdown before a game starts. */
export const COUNTDOWN = 3;
/** Seconds a line clear stays on screen before the next piece appears. */
export const CLEAR_DELAY = 0.3;
/** Lines needed per level (the Guideline's fixed goal). */
export const LINES_PER_LEVEL = 10;
/** Marathon ends here; the game keeps playing at this speed afterwards. */
export const MAX_LEVEL = 15;

/** The level reached after clearing a number of lines. */
export function levelFor(lines: number): number {
  return Math.min(MAX_LEVEL, 1 + Math.floor(lines / LINES_PER_LEVEL));
}

/** Seconds a piece takes to fall one row at a level (the Tetris Worlds curve, mandated by the Guideline). */
export function gravityInterval(level: number): number {
  return Math.pow(0.8 - (level - 1) * 0.007, level - 1);
}

/** Whether the last move of a T piece was a T-spin. */
export type Spin = "none" | "mini" | "full";

/** Base points per lock, indexed by the number of lines cleared, before the level multiplier. */
const LOCK_SCORES: Readonly<Record<Spin, readonly number[]>> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400, 0, 0],
  full: [400, 800, 1200, 1600, 0],
};

/**
 * Points for locking a piece that cleared `lines` rows with a T-spin status
 * of `spin`. `combo` counts consecutive clears before this one and
 * `backToBack` tells whether the previous clear was a Tetris or T-spin.
 */
export function scoreLock(lines: number, spin: Spin, combo: number, backToBack: boolean, level: number): number {
  let points = LOCK_SCORES[spin][lines] * level;
  const difficult = lines === 4 || spin !== "none";
  if (lines > 0 && difficult && backToBack) points *= 1.5;
  if (lines > 0) points += 50 * combo * level;
  return points;
}

/** Whether a clear of `lines` rows with a `spin` T-spin keeps a back-to-back chain going. */
export function isDifficult(lines: number, spin: Spin): boolean {
  return lines > 0 && (lines === 4 || spin !== "none");
}
