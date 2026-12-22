// Guideline timing, gravity and scoring.

export const LOCK_DELAY_MS = 500;
/** Moves or rotations that may restart the lock delay before a piece must lock. */
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_FACTOR = 20;
export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;
export const LINES_PER_LEVEL = 10;
export const PREVIEW_COUNT = 5;

const MAX_GRAVITY_LEVEL = 20;

/** Milliseconds a piece takes to fall one row. */
export function gravityInterval(level: number): number {
  const steps = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return (0.8 - steps * 0.007) ** steps * 1000;
}

export type TSpin = 'none' | 'mini' | 'full';

// Indexed by number of lines cleared; all values are multiplied by the level.
const CLEAR_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_PERFECT_QUAD_POINTS = 3200;
const BACK_TO_BACK_MULTIPLIER = 1.5;
const COMBO_POINTS = 50;

/** Scoring state carried from one lock to the next. */
export interface Chain {
  /** Consecutive line-clearing locks, minus one; -1 when none is running. */
  combo: number;
  /** Set while the latest line clear was a quad or a T-spin. */
  backToBack: boolean;
}

export const NEW_CHAIN: Readonly<Chain> = { combo: -1, backToBack: false };

export interface Lock {
  lines: number;
  tSpin: TSpin;
  perfectClear: boolean;
  level: number;
}

export interface Award extends Lock {
  points: number;
  combo: number;
  /** Whether the back-to-back bonus applied to this lock. */
  backToBack: boolean;
}

export function scoreLock(lock: Lock, chain: Chain): { award: Award; chain: Chain } {
  const { lines, tSpin, perfectClear, level } = lock;
  const difficult = lines === 4 || (lines > 0 && tSpin !== 'none');
  const backToBack = difficult && chain.backToBack;
  const combo = lines > 0 ? chain.combo + 1 : -1;

  let points = CLEAR_POINTS[tSpin][lines] * (backToBack ? BACK_TO_BACK_MULTIPLIER : 1);
  if (combo > 0) points += COMBO_POINTS * combo;
  if (perfectClear) {
    points += backToBack && lines === 4 ? BACK_TO_BACK_PERFECT_QUAD_POINTS : PERFECT_CLEAR_POINTS[lines];
  }

  return {
    award: { ...lock, points: points * level, combo, backToBack },
    // A lock that clears nothing leaves the back-to-back chain alone.
    chain: { combo, backToBack: lines > 0 ? difficult : chain.backToBack },
  };
}
