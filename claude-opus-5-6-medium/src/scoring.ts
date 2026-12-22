export type TSpin = "none" | "mini" | "full";

export interface ClearResult {
  /** Human readable name, e.g. "T-Spin Double". Empty if nothing scored. */
  readonly label: string;
  readonly points: number;
}

const LINES_PER_LEVEL = 10;
const COMBO_POINTS = 50;
const BACK_TO_BACK_MULTIPLIER = 1.5;
const BACK_TO_BACK_PERFECT_TETRIS = 3200;

// All tables are indexed by the number of lines cleared.
const LINE_NAMES = ["", "Single", "Double", "Triple", "Tetris"];
const CLEAR_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const T_SPIN_NAMES: Record<TSpin, string> = {
  none: "",
  mini: "Mini T-Spin",
  full: "T-Spin",
};

/** Guideline score, level, combo and back-to-back tracking. */
export class Scoring {
  score = 0;
  lines = 0;
  /** Consecutive line-clearing pieces after the first; -1 when no chain is active. */
  combo = -1;
  /** Whether the last line clear was a Tetris or a T-spin. */
  backToBack = false;

  get level(): number {
    return Math.floor(this.lines / LINES_PER_LEVEL) + 1;
  }

  addSoftDrop(cells: number): void {
    this.score += cells;
  }

  addHardDrop(cells: number): void {
    this.score += cells * 2;
  }

  /** Scores a locked piece, using the level from before the clear. */
  addLock(lines: number, tSpin: TSpin, perfectClear: boolean): ClearResult {
    const { level } = this;
    const labels = [T_SPIN_NAMES[tSpin], LINE_NAMES[lines]];
    let points = CLEAR_POINTS[tSpin][lines];

    if (lines === 0) {
      this.combo = -1;
    } else {
      const difficult = lines === 4 || tSpin !== "none";
      const chained = difficult && this.backToBack;
      this.backToBack = difficult;
      this.combo++;

      if (chained) {
        points *= BACK_TO_BACK_MULTIPLIER;
        labels.unshift("Back-to-Back");
      }
      if (this.combo > 0) {
        points += COMBO_POINTS * this.combo;
        labels.push(`· ${this.combo} Combo`);
      }
      if (perfectClear) {
        points += chained && lines === 4
          ? BACK_TO_BACK_PERFECT_TETRIS
          : PERFECT_CLEAR_POINTS[lines];
        labels.push("· Perfect Clear");
      }
    }

    points *= level;
    this.score += points;
    this.lines += lines;
    return { label: labels.filter(Boolean).join(" "), points };
  }
}
