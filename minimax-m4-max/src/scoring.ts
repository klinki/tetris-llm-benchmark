import { LINES_PER_LEVEL, MAX_GRAVITY_LEVEL } from "./constants.js";

/** Base points for clearing 0-4 lines, before the level multiplier. */
const LINE_POINTS = [0, 100, 300, 500, 800];
const LINE_NAMES = ["", "Single", "Double", "Triple", "TETRIS"];
const T_SPIN_POINTS = [400, 800, 1200, 1600];
const T_SPIN_MINI_POINTS = [100, 200, 400];
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_MULTIPLIER = 1.5;
const BACK_TO_BACK_PERFECT_CLEAR_POINTS = 3200;
const COMBO_POINTS = 50;

export interface ClearInput {
  /** Lines cleared by the piece that just locked. */
  readonly lines: number;
  /** The piece was a T that rotated into a T-spin slot. */
  readonly tSpin: boolean;
  /** ... and that slot was only a mini T-spin. */
  readonly mini: boolean;
  readonly level: number;
  /** The previous clear was a difficult one, so the chain continues. */
  readonly backToBack: boolean;
  /** Consecutive line clears including this one; 1 when it is the first. */
  readonly combo: number;
  /** The playfield is empty after the clear. */
  readonly perfectClear: boolean;
}

export interface ClearScore {
  readonly points: number;
  /** What to announce, empty when the piece scored nothing worth announcing. */
  readonly label: string;
  /** Tetris and T-spin line clears, the ones that keep a back-to-back chain alive. */
  readonly difficult: boolean;
}

/** The level a player is on after clearing `lines` lines. */
export function levelForLines(lines: number): number {
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

/** Milliseconds a piece takes to fall one row at `level`, from the Guideline formula. */
export function gravityIntervalMs(level: number): number {
  const capped = Math.min(level, MAX_GRAVITY_LEVEL);
  return 1000 * Math.pow(0.8 - (capped - 1) * 0.007, capped - 1);
}

/** Points and announcement for one locked piece, following Guideline scoring. */
export function scoreClear(input: ClearInput): ClearScore {
  const { lines, tSpin, mini, level, backToBack, combo, perfectClear } = input;

  let base = LINE_POINTS[lines];
  let name = LINE_NAMES[lines];
  if (tSpin) {
    base = mini ? (T_SPIN_MINI_POINTS[lines] ?? 0) : T_SPIN_POINTS[lines];
    name = `${mini ? "T-Spin Mini" : "T-Spin"}${lines > 0 ? ` ${LINE_NAMES[lines]}` : ""}`;
  }
  const difficult = lines > 0 && (tSpin || lines === 4);
  const chained = difficult && backToBack;

  let points = Math.floor(base * (chained ? BACK_TO_BACK_MULTIPLIER : 1)) * level;
  if (combo > 1) points += COMBO_POINTS * (combo - 1) * level;

  let label = chained ? `Back-to-Back ${name}` : name;
  if (perfectClear) {
    const bonus = chained ? BACK_TO_BACK_PERFECT_CLEAR_POINTS : PERFECT_CLEAR_POINTS[lines];
    points += bonus * level;
    label = label ? `${label} Perfect Clear` : "Perfect Clear";
  }

  return { points, label, difficult };
}
