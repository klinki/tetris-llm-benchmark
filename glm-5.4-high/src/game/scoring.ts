/** Guideline scoring for a single piece lock. */

export type Spin = 'none' | 'mini' | 'full';

export interface ClearStats {
  lines: number;
  spin: Spin;
  level: number;
  /** Whether the previous difficult clear (Tetris or T-spin) is still an unbroken chain. */
  backToBack: boolean;
  /** Number of consecutive line-clearing locks before this one. */
  combo: number;
  perfectClear: boolean;
}

export interface ClearScore {
  points: number;
  /** Back-to-back state after this lock. */
  backToBack: boolean;
  /** Labels describing the clear (e.g. "T-SPIN", "DOUBLE"), empty when nothing notable happened. */
  label: string[];
}

const LINE_SCORES = [0, 100, 300, 500, 800];
const SPIN_SCORES = [400, 800, 1200, 1600];
const MINI_SPIN_SCORES = [100, 200, 400];
const PERFECT_CLEAR_SCORES = [800, 1200, 1800];
const LINE_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];

export function scoreClear({ lines, spin, level, backToBack, combo, perfectClear }: ClearStats): ClearScore {
  const base =
    spin === 'full' ? SPIN_SCORES[lines] : spin === 'mini' && lines < 3 ? MINI_SPIN_SCORES[lines] : LINE_SCORES[lines];
  const difficult = lines === 4 || (spin !== 'none' && lines > 0);
  const chained = difficult && backToBack;

  let points = base * level;
  if (chained) points = Math.floor(points * 1.5);
  if (lines > 0) points += 50 * combo * level;
  if (perfectClear) {
    points += (lines === 4 ? (chained ? 3200 : 2000) : PERFECT_CLEAR_SCORES[lines - 1]) * level;
  }

  const label: string[] = [];
  if (spin !== 'none') label.push(spin === 'mini' ? 'T-SPIN MINI' : 'T-SPIN');
  if (lines > 0) label.push(LINE_NAMES[lines]);
  if (label.length > 0) {
    if (chained) label.unshift('BACK-TO-BACK');
    if (combo > 0) label.push(`COMBO ×${combo}`);
    if (perfectClear) label.push('PERFECT CLEAR');
  }

  return { points, backToBack: difficult, label };
}
