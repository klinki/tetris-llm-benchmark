/** Guideline scoring, levels and gravity. */

export type TSpin = 'none' | 'mini' | 'full';

const LINES_PER_LEVEL = 10;
const MAX_GRAVITY_LEVEL = 20;
const COMBO_POINTS = 50;
const BACK_TO_BACK_MULTIPLIER = 1.5;

/** Points by number of cleared lines. */
const CLEAR_POINTS: Readonly<Record<TSpin, readonly number[]>> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_PERFECT_TETRIS_POINTS = 3200;

const CLEAR_NAMES = ['', 'Single', 'Double', 'Triple', 'Tetris'];
const T_SPIN_NAMES: Readonly<Record<TSpin, string>> = {
  none: '',
  mini: 'Mini T-Spin',
  full: 'T-Spin',
};

/** Milliseconds a piece takes to fall one row. */
export function gravityInterval(level: number): number {
  const steps = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return 1000 * (0.8 - steps * 0.007) ** steps;
}

export class Scoring {
  score = 0;
  lines = 0;
  /** Description of the last scoring lock, for example "T-Spin Double". */
  message = '';
  /** Consecutive line clearing locks after the first one, -1 when there is none. */
  private combo = -1;
  private backToBack = false;

  get level(): number {
    return Math.floor(this.lines / LINES_PER_LEVEL) + 1;
  }

  addDrop(rows: number, pointsPerRow: number): void {
    this.score += rows * pointsPerRow;
  }

  addLock(lines: number, tSpin: TSpin, perfectClear: boolean): void {
    const { level } = this;
    const labels = [[T_SPIN_NAMES[tSpin], CLEAR_NAMES[lines]].filter(Boolean).join(' ')];
    let points = CLEAR_POINTS[tSpin][lines];

    if (lines === 0) {
      this.combo = -1;
    } else {
      const difficult = lines === 4 || tSpin !== 'none';
      const isBackToBack = difficult && this.backToBack;
      this.backToBack = difficult;
      this.combo++;

      if (isBackToBack) {
        points *= BACK_TO_BACK_MULTIPLIER;
        labels.push('Back-to-Back');
      }
      if (this.combo > 0) {
        points += COMBO_POINTS * this.combo;
        labels.push(`Combo ×${this.combo}`);
      }
      if (perfectClear) {
        points += isBackToBack && lines === 4
          ? BACK_TO_BACK_PERFECT_TETRIS_POINTS
          : PERFECT_CLEAR_POINTS[lines];
        labels.push('Perfect Clear');
      }
    }

    this.score += points * level;
    this.lines += lines;
    this.message = labels.filter(Boolean).join('\n');
  }
}
