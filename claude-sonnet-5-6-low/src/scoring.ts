/** Guideline scoring, levels and gravity. */

export type Spin = 'none' | 'mini' | 'full';

const LINES_PER_LEVEL = 10;
const MAX_GRAVITY_LEVEL = 20;

// Indexed by number of lines cleared.
const CLEAR_POINTS: Record<Spin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_PERFECT_QUAD = 3200;

const LINE_NAMES = ['', 'Single', 'Double', 'Triple', 'Quad'];

export class Scoring {
  score = 0;
  lines = 0;
  private combo = -1;
  private backToBack = false;

  get level(): number {
    return Math.floor(this.lines / LINES_PER_LEVEL) + 1;
  }

  /** Milliseconds a piece takes to fall one row at the current level. */
  get gravityInterval(): number {
    const step = Math.min(this.level, MAX_GRAVITY_LEVEL) - 1;
    return Math.pow(0.8 - step * 0.007, step) * 1000;
  }

  addDrop(cells: number, hard: boolean): void {
    this.score += cells * (hard ? 2 : 1);
  }

  /** Scores a locked piece and returns a label for notable results, or ''. */
  addLock(lines: number, spin: Spin, perfectClear: boolean): string {
    const level = this.level;
    let points = CLEAR_POINTS[spin][lines]! * level;
    const labels: string[] = [];
    if (spin !== 'none') labels.push(spin === 'mini' ? 'Mini T-Spin' : 'T-Spin');
    // A plain single is too routine to announce.
    if (lines > 1 || (spin !== 'none' && lines === 1)) labels.push(LINE_NAMES[lines]!);

    if (lines === 0) {
      this.combo = -1;
    } else {
      const difficult = lines === 4 || spin !== 'none';
      const chained = difficult && this.backToBack;
      if (chained) {
        points *= 1.5;
        labels.unshift('Back-to-Back');
      }
      this.backToBack = difficult;
      this.combo++;
      points += 50 * this.combo * level;
      if (this.combo > 0) labels.push(`Combo ${this.combo}`);
      if (perfectClear) {
        points += (chained && lines === 4 ? BACK_TO_BACK_PERFECT_QUAD : PERFECT_CLEAR_POINTS[lines]!) * level;
        labels.push('Perfect Clear');
      }
      this.lines += lines;
    }

    this.score += points;
    return labels.join(' ');
  }
}
