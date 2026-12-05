import { LINES_PER_LEVEL, MAX_LEVEL } from './constants.js';

/** A T-spin is recognised by the 3-corner rule; mini ones score less. */
export type TSpin = 'none' | 'mini' | 'full';

/** Base points per clear, indexed by number of lines cleared (0 to 4). */
const LINE_CLEAR_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400, 400, 400],
  full: [400, 800, 1200, 1600, 1600],
};

const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const PERFECT_CLEAR_TETRIS_BACK_TO_BACK = 3200;
const BACK_TO_BACK_MULTIPLIER = 1.5;
const COMBO_POINTS = 50;

export interface ClearScoreInput {
  readonly lines: number;
  readonly tSpin: TSpin;
  readonly level: number;
  /** Consecutive clears before this one; 0 for the first clear of a chain. */
  readonly combo: number;
  /** True when the previous line clear was a difficult one. */
  readonly backToBack: boolean;
  readonly perfectClear: boolean;
}

export interface ClearScore {
  readonly points: number;
  /** Whether the next difficult clear earns the back-to-back bonus. */
  readonly backToBack: boolean;
}

export function scoreLineClear(input: ClearScoreInput): ClearScore {
  const { lines, tSpin, level, combo, backToBack, perfectClear } = input;
  const difficult = lines === 4 || (tSpin !== 'none' && lines > 0);

  let points = LINE_CLEAR_POINTS[tSpin][lines] ?? 0;
  let nextBackToBack = backToBack;
  if (lines > 0) {
    if (difficult) {
      if (backToBack) points = Math.floor(points * BACK_TO_BACK_MULTIPLIER);
      nextBackToBack = true;
    } else {
      nextBackToBack = false;
    }
  }

  points *= level;
  if (lines > 0 && combo > 0) points += COMBO_POINTS * combo * level;
  if (perfectClear && lines > 0) {
    const bonus =
      backToBack && lines === 4 ? PERFECT_CLEAR_TETRIS_BACK_TO_BACK : PERFECT_CLEAR_POINTS[lines];
    points += bonus * level;
  }

  return { points, backToBack: nextBackToBack };
}

/** Guideline gravity: (0.8 - ((level - 1) * 0.007)) ^ (level - 1) seconds per row. */
export function gravityIntervalMs(level: number): number {
  const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
  return seconds * 1000;
}

export function levelForLines(lines: number): number {
  return Math.min(MAX_LEVEL, Math.floor(lines / LINES_PER_LEVEL) + 1);
}
