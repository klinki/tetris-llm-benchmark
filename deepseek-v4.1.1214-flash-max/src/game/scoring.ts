export type TSpinKind = 'none' | 'mini' | 'full';

export interface ClearBase {
  points: number;
  /** Whether the clear counts as a difficult clear for back-to-back. */
  difficult: boolean;
  label: string;
}

/**
 * Guideline gravity: seconds per row = (0.8 - ((level - 1) * 0.007)) ^ (level - 1).
 */
export function gravityIntervalMs(level: number): number {
  const l = Math.max(1, level);
  const base = Math.max(0.001, 0.8 - (l - 1) * 0.007);
  return Math.max(0.1, Math.pow(base, l - 1) * 1000);
}

/** Total level from the number of cleared lines (one level per ten lines). */
export function levelForLines(totalLines: number): number {
  return Math.floor(Math.max(0, totalLines) / 10) + 1;
}

/** Base Guideline line-clear / T-spin score for the current level. */
export function getClearBase(lines: number, level: number, tspin: TSpinKind = 'none'): ClearBase {
  if (lines <= 0) {
    if (tspin === 'full') return { points: 400 * level, difficult: false, label: 'T-Spin' };
    if (tspin === 'mini') return { points: 100 * level, difficult: false, label: 'Mini T-Spin' };
    return { points: 0, difficult: false, label: '' };
  }

  if (tspin === 'full') {
    const table = [0, 800, 1200, 1600];
    const labels = ['', 'T-Spin Single', 'T-Spin Double', 'T-Spin Triple'];
    const n = Math.min(lines, 3);
    return { points: table[n] * level, difficult: true, label: labels[n] };
  }

  if (tspin === 'mini') {
    const table = [0, 200, 400];
    const labels = ['', 'Mini T-Spin Single', 'Mini T-Spin Double'];
    const n = Math.min(lines, 2);
    return { points: table[n] * level, difficult: true, label: labels[n] };
  }

  const table = [0, 100, 300, 500, 800];
  const labels = ['', 'Single', 'Double', 'Triple', 'Tetris'];
  const n = Math.min(lines, 4);
  return { points: table[n] * level, difficult: n === 4, label: labels[n] };
}

/** Guideline perfect clear bonus (in addition to the line clear score). */
export function getPerfectClearBonus(lines: number, level: number, backToBack: boolean): number {
  if (lines <= 0) return 0;
  const n = Math.min(lines, 4);
  const table = backToBack ? [0, 2000, 4000, 6000, 8000] : [0, 800, 1200, 1800, 2000];
  return table[n] * level;
}

/** Guideline combo bonus: 50 x combo x level, starting from the second consecutive clear. */
export function getComboBonus(combo: number, level: number): number {
  return combo > 0 ? 50 * combo * level : 0;
}
