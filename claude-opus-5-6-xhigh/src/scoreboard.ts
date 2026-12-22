export type TSpin = "none" | "mini" | "full";

/** What a locked piece earned, for display. */
export interface Award {
  readonly labels: readonly string[];
  readonly points: number;
}

const LINES_PER_LEVEL = 10;
const COMBO_POINTS = 50;
const BACK_TO_BACK_MULTIPLIER = 1.5;

/** Points per level, indexed by the number of cleared lines. */
const CLEAR_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_PERFECT_TETRIS_POINTS = 3200;

const CLEAR_NAMES = ["", "Single", "Double", "Triple", "Tetris"];
const T_SPIN_NAMES: Record<TSpin, string> = { none: "", mini: "T-Spin Mini", full: "T-Spin" };

/** Score, level and line counters following the Guideline scoring system. */
export class Scoreboard {
  score = 0;
  lines = 0;
  lastAward: Award | null = null;

  /** Consecutive line-clearing pieces after the first one; -1 when there is no streak. */
  private combo = -1;
  /** Whether the last line clear was a Tetris or a T-spin. */
  private backToBack = false;

  get level(): number {
    return 1 + Math.floor(this.lines / LINES_PER_LEVEL);
  }

  addSoftDrop(cells: number): void {
    this.score += cells;
  }

  addHardDrop(cells: number): void {
    this.score += 2 * cells;
  }

  /** Scores a locked piece, using the level from before its line clear. */
  addLock(lines: number, tSpin: TSpin, perfectClear: boolean): void {
    this.combo = lines > 0 ? this.combo + 1 : -1;
    const difficult = lines === 4 || (lines > 0 && tSpin !== "none");
    const backToBack = difficult && this.backToBack;

    let points = CLEAR_POINTS[tSpin][lines];
    if (backToBack) points *= BACK_TO_BACK_MULTIPLIER;
    if (this.combo > 0) points += COMBO_POINTS * this.combo;
    if (perfectClear) {
      points += backToBack && lines === 4
        ? BACK_TO_BACK_PERFECT_TETRIS_POINTS
        : PERFECT_CLEAR_POINTS[lines];
    }
    points *= this.level;
    if (points === 0) return;

    const labels = [`${T_SPIN_NAMES[tSpin]} ${CLEAR_NAMES[lines]}`.trim()];
    if (backToBack) labels.unshift("Back-to-Back");
    if (this.combo > 0) labels.push(`Combo ×${this.combo}`);
    if (perfectClear) labels.push("Perfect Clear");

    this.lastAward = { labels, points };
    this.score += points;
    this.lines += lines;
    if (lines > 0) this.backToBack = difficult;
  }
}
