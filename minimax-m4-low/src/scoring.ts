import { MAX_GRAVITY_LEVEL } from './constants.js';

export type TSpin = 'none' | 'mini' | 'full';

export interface ClearInfo {
  /** Rows cleared by the lock (0-4). */
  lines: number;
  tSpin: TSpin;
  level: number;
  /** Consecutive clears; 0 for the first clear of a chain, -1 when there is no chain. */
  combo: number;
  /** Whether the previous difficult clear earned the back-to-back bonus. */
  backToBack: boolean;
  /** True when the playfield is completely empty after the clear. */
  allClear: boolean;
}

export interface ClearScore {
  points: number;
  /** New back-to-back state after this clear. */
  backToBack: boolean;
}

/** Base points per line count, before level and bonus multipliers. */
const NORMAL = [0, 100, 300, 500, 800];
const T_SPIN_MINI = [100, 200, 400, 400, 400];
const T_SPIN = [400, 800, 1200, 1600, 1600];
const ALL_CLEAR = [0, 800, 1200, 1800, 2000];

/**
 * Milliseconds per row of gravity for a level, from the Guideline formula
 * `(0.8 - ((level - 1) * 0.007)) ^ (level - 1)` seconds.
 */
export function gravityIntervalMs(level: number): number {
  const effective = Math.min(Math.max(level, 1), MAX_GRAVITY_LEVEL);
  const seconds = Math.pow(0.8 - (effective - 1) * 0.007, effective - 1);
  return Math.max(seconds * 1000, 1);
}

/** Points awarded for a lock that cleared lines. */
export function scoreForClear(info: ClearInfo): ClearScore {
  const { lines, tSpin, level, combo, allClear } = info;
  const table = tSpin === 'full' ? T_SPIN : tSpin === 'mini' ? T_SPIN_MINI : NORMAL;
  let points = table[lines] * level;

  // Tetris and T-spin line clears are "difficult" and chain for a x1.5 bonus.
  const difficult = lines > 0 && (lines === 4 || tSpin !== 'none');
  const chained = difficult && info.backToBack;
  if (chained) points = Math.floor(points * 1.5);

  if (allClear) points += ALL_CLEAR[lines] * level;
  if (combo > 0) points += 50 * combo * level;

  // The chain is kept only by consecutive difficult clears.
  const nextBackToBack = difficult ? chained : false;
  return { points, backToBack: nextBackToBack };
}
