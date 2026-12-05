import { LINES_PER_LEVEL, MAX_LEVEL } from './constants.js';
import type { TSpin } from './tspin.js';

/** Guideline gravity: the time a piece takes to fall one row shrinks each level. */
export function gravityIntervalMs(level: number): number {
  return 1000 * Math.pow(0.8 - (level - 1) * 0.007, level - 1);
}

export function levelForLines(lines: number): number {
  return Math.min(MAX_LEVEL, Math.floor(lines / LINES_PER_LEVEL) + 1);
}

/** Points for a clear, by T-spin kind and rows cleared, before the level multiplier. */
const CLEAR_POINTS: Readonly<Record<TSpin, readonly number[]>> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400, 0, 0],
  full: [400, 800, 1200, 1600, 0],
};

const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_TETRIS_PERFECT_CLEAR = 3200;
const BACK_TO_BACK_FACTOR = 1.5;
const COMBO_POINTS = 50;

/** Keeps the score, line count and level, and applies the Guideline scoring rules. */
export class Scorer {
  score = 0;
  lines = 0;
  level = 1;

  /** Consecutive clears so far, or -1 when the last piece cleared nothing. */
  private combo = -1;
  /** Whether the previous clear was a Tetris or a T-spin clear. */
  private backToBack = false;

  reset(): void {
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
  }

  /**
   * Scores a piece coming to rest: how many rows it cleared, whether it was a
   * T-spin, and whether it left the field empty.
   */
  addLock(lines: number, tSpin: TSpin, perfectClear: boolean): void {
    const difficult = lines > 0 && (lines === 4 || tSpin !== 'none');
    const chained = difficult && this.backToBack;

    let points = CLEAR_POINTS[tSpin][lines] * this.level;
    if (chained) points *= BACK_TO_BACK_FACTOR;

    this.combo = lines > 0 ? this.combo + 1 : -1;
    if (this.combo > 0) points += COMBO_POINTS * this.combo * this.level;

    if (perfectClear) {
      const base = chained && lines === 4 ? BACK_TO_BACK_TETRIS_PERFECT_CLEAR : PERFECT_CLEAR_POINTS[lines];
      points += base * this.level;
    }

    if (lines > 0) this.backToBack = difficult;

    this.lines += lines;
    this.level = levelForLines(this.lines);
    this.score += points;
  }

  /** One point per row dropped while the down key is held. */
  addSoftDrop(rows: number): void {
    this.score += rows;
  }

  /** Two points per row skipped by a hard drop. */
  addHardDrop(rows: number): void {
    this.score += 2 * rows;
  }
}
