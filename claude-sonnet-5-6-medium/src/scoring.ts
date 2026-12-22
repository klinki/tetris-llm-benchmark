/** Guideline scoring and gravity. */

export type Spin = "none" | "mini" | "full";

export interface ClearResult {
  points: number;
  /** Human readable description, empty when nothing noteworthy happened. */
  label: string;
}

const LINES_PER_LEVEL = 10;
const MAX_GRAVITY_LEVEL = 20;

/** Base points indexed by number of cleared lines. */
const LINE_POINTS: Record<Spin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const PERFECT_CLEAR_B2B_QUAD = 3200;
const LINE_NAMES = ["", "Single", "Double", "Triple", "Quad"];

export const levelFor = (lines: number): number => Math.floor(lines / LINES_PER_LEVEL) + 1;

/** Milliseconds a piece needs to fall one row. */
export function fallInterval(level: number): number {
  const n = Math.min(level, MAX_GRAVITY_LEVEL) - 1;
  return Math.pow(0.8 - n * 0.007, n) * 1000;
}

/** Tracks the chains (combo, back-to-back) that span several locked pieces. */
export class Scorer {
  private combo = -1;
  private backToBack = false;

  lock(lines: number, spin: Spin, level: number, perfectClear: boolean): ClearResult {
    const names: string[] = [];
    const spinName = spin === "none" ? "" : spin === "mini" ? "Mini T-Spin" : "T-Spin";
    const clearName = [spinName, LINE_NAMES[lines]].filter(Boolean).join(" ");
    if (clearName) names.push(clearName);

    let points = LINE_POINTS[spin][lines];

    if (lines === 0) {
      // A piece without a clear ends the combo but keeps back-to-back alive.
      this.combo = -1;
      return { points: points * level, label: clearName };
    }

    const difficult = lines === 4 || spin !== "none";
    const chained = difficult && this.backToBack;
    if (chained) {
      points *= 1.5;
      names.push("Back-to-Back");
    }
    this.backToBack = difficult;

    this.combo++;
    if (this.combo > 0) {
      points += 50 * this.combo;
      names.push(`Combo ${this.combo}`);
    }

    if (perfectClear) {
      points += chained && lines === 4 ? PERFECT_CLEAR_B2B_QUAD : PERFECT_CLEAR_POINTS[lines];
      names.push("Perfect Clear");
    }

    return { points: points * level, label: names.join(" · ") };
  }
}
