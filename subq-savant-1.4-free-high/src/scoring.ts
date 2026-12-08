export type TSpinKind = 'none' | 'mini' | 'full';

export interface LineClear {
  readonly lines: number;
  readonly level: number;
  readonly tSpin: TSpinKind;
  /** Combo counter after this clear (-1 when there was no clear). */
  readonly combo: number;
  /** Whether the previous clear was a difficult one. */
  readonly backToBack: boolean;
  readonly perfectClear: boolean;
}

export interface ScoreResult {
  readonly points: number;
  readonly backToBack: boolean;
}

const NORMAL_SCORES = [0, 100, 300, 500, 800];
const MINI_SCORES = [100, 200, 400, 0, 0];
const TSPIN_SCORES = [400, 800, 1200, 1600, 0];
const PERFECT_CLEAR_SCORES = [0, 800, 1200, 1800, 2000];

/** Guideline gravity: seconds per row, level capped at 20. */
export function gravityIntervalMs(level: number): number {
  const l = Math.max(1, Math.min(level, 20));
  return Math.pow(0.8 - (l - 1) * 0.007, l - 1) * 1000;
}

export function scoreLineClear(clear: LineClear): ScoreResult {
  const lines = Math.max(0, Math.min(clear.lines, 4));
  const table =
    clear.tSpin === 'full' ? TSPIN_SCORES : clear.tSpin === 'mini' ? MINI_SCORES : NORMAL_SCORES;

  let points = (table[lines] ?? 0) * clear.level;
  const difficult = lines === 4 || (clear.tSpin !== 'none' && lines > 0);

  if (difficult && clear.backToBack) points = Math.floor(points * 1.5);
  if (clear.combo > 0) points += 50 * clear.combo * clear.level;
  if (clear.perfectClear && lines > 0) {
    points += (PERFECT_CLEAR_SCORES[lines] ?? 0) * clear.level;
  }

  return { points, backToBack: lines > 0 ? difficult : clear.backToBack };
}
