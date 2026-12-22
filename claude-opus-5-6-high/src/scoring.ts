/** Guideline scoring and gravity. */

export type TSpin = "none" | "mini" | "full";

export const SOFT_DROP_POINTS = 1;
export const HARD_DROP_POINTS = 2;
const COMBO_POINTS = 50;
const BACK_TO_BACK_MULTIPLIER = 1.5;
const LINES_PER_LEVEL = 10;
const MAX_GRAVITY_LEVEL = 20;

/** Base points, indexed by the number of cleared lines. */
const CLEAR_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_TETRIS_PERFECT_CLEAR_POINTS = 3200;

const LINE_NAMES = ["", "Single", "Double", "Triple", "Tetris"];
const TSPIN_NAMES: Record<TSpin, string> = { none: "", mini: "Mini T-Spin", full: "T-Spin" };

export interface LockResult {
  lines: number;
  tSpin: TSpin;
  level: number;
  /** Consecutive line-clearing pieces before this one, i.e. 0 for the first clear. */
  combo: number;
  /** Whether the previous line clear was a Tetris or T-Spin. */
  backToBackReady: boolean;
  perfectClear: boolean;
}

/** Tetrises and T-Spin line clears start and continue a back-to-back chain. */
export function isDifficultClear(lines: number, tSpin: TSpin): boolean {
  return lines === 4 || (lines > 0 && tSpin !== "none");
}

export function scoreLock(result: LockResult): { points: number; label: string } {
  const { lines, tSpin, level, combo, perfectClear } = result;
  const backToBack = result.backToBackReady && isDifficultClear(lines, tSpin);

  let points = CLEAR_POINTS[tSpin][lines]! * (backToBack ? BACK_TO_BACK_MULTIPLIER : 1);
  if (lines > 0) points += COMBO_POINTS * combo;
  if (perfectClear) {
    points +=
      backToBack && lines === 4
        ? BACK_TO_BACK_TETRIS_PERFECT_CLEAR_POINTS
        : PERFECT_CLEAR_POINTS[lines]!;
  }

  const label = [
    backToBack ? "Back-to-Back" : "",
    TSPIN_NAMES[tSpin],
    LINE_NAMES[lines],
    lines > 0 && combo > 0 ? `Combo ×${combo}` : "",
    perfectClear ? "Perfect Clear" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return { points: points * level, label };
}

export function levelFor(lines: number): number {
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

/** Milliseconds a piece takes to fall one row. */
export function gravityInterval(level: number): number {
  const step = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return 1000 * (0.8 - step * 0.007) ** step;
}
