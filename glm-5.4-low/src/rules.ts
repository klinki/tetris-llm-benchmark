import { LINES_PER_LEVEL } from './constants.js';

export type TSpin = 'none' | 'mini' | 'full';

export interface ClearResult {
  lines: number;
  tspin: TSpin;
  perfect: boolean;
}

/** Seconds the current piece takes to fall one row at the given level. */
export function gravityInterval(level: number): number {
  return Math.pow(0.8 - (level - 1) * 0.007, level - 1);
}

export function levelForLines(lines: number): number {
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

/** Guideline scoring: line clears, T-spins, back-to-back and perfect clears. */
export function scoreClear(clear: ClearResult, level: number, backToBack: boolean): { points: number; backToBack: boolean } {
  const { lines, tspin } = clear;
  if (lines === 0) {
    const base = tspin === 'full' ? 400 : tspin === 'mini' ? 100 : 0;
    return { points: base * level, backToBack };
  }

  let base: number;
  let difficult = false;
  if (tspin === 'full') {
    base = [0, 800, 1200, 1600][lines];
    difficult = true;
  } else if (tspin === 'mini') {
    base = [0, 200, 400][lines];
    difficult = true;
  } else {
    base = [0, 100, 300, 500, 800][lines];
    difficult = lines === 4;
  }

  let points = base * level;
  if (difficult && backToBack) points = Math.floor(points * 1.5);
  if (clear.perfect) points += [0, 800, 1200, 1800, 2000][lines] * level;
  return { points, backToBack: difficult };
}
