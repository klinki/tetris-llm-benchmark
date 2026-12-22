import type { TSpinKind } from './types.js';

export const LINE_CLEAR_POINTS: readonly number[] = [0, 100, 300, 500, 800];
export const TSPIN_MINI_POINTS: readonly number[] = [100, 200, 400, 0, 0];
export const TSPIN_FULL_POINTS: readonly number[] = [400, 800, 1200, 1600, 0];
export const PERFECT_CLEAR_POINTS: readonly number[] = [0, 800, 1200, 1800, 2000];

export interface LineScoreOptions {
  lines: number;
  level?: number;
  tSpin?: TSpinKind;
  /** Whether a back-to-back chain was active before this clear. */
  backToBack?: boolean;
  /** Zero-indexed combo counter (-1 means no combo, 0 is the first clear). */
  combo?: number;
  perfectClear?: boolean;
}

export interface LineScoreBreakdown {
  points: number;
  basePoints: number;
  difficult: boolean;
  backToBackApplied: boolean;
  comboBonus: number;
  perfectClearBonus: number;
}

export function isDifficultClear(lines: number, tSpin: TSpinKind = 'none'): boolean {
  return lines === 4 || (tSpin !== 'none' && lines > 0);
}

export function calculateLineScore(options: LineScoreOptions): LineScoreBreakdown {
  const {
    lines,
    level = 1,
    tSpin = 'none',
    backToBack = false,
    combo = -1,
    perfectClear = false,
  } = options;

  let basePoints = 0;
  if (tSpin === 'full') basePoints = TSPIN_FULL_POINTS[lines] ?? 0;
  else if (tSpin === 'mini') basePoints = TSPIN_MINI_POINTS[lines] ?? 0;
  else basePoints = LINE_CLEAR_POINTS[lines] ?? 0;

  const difficult = isDifficultClear(lines, tSpin);
  const backToBackApplied = difficult && backToBack;
  const b2bMultiplier = backToBackApplied ? 1.5 : 1;
  const linePoints = Math.round(basePoints * b2bMultiplier * level);
  const comboBonus = lines > 0 && combo > 0 ? 50 * combo * level : 0;
  const perfectClearBonus = perfectClear && lines > 0 ? PERFECT_CLEAR_POINTS[lines] * level : 0;

  return {
    points: linePoints + comboBonus + perfectClearBonus,
    basePoints: linePoints,
    difficult,
    backToBackApplied,
    comboBonus,
    perfectClearBonus,
  };
}

/** Guideline gravity in milliseconds per row: (0.8 - (level - 1) * 0.007)^(level - 1) seconds. */
export function gravityIntervalMs(level: number): number {
  const clampedLevel = Math.max(1, level);
  const base = 0.8 - (clampedLevel - 1) * 0.007;
  if (base <= 0) return 1;
  return Math.max(1, Math.pow(base, clampedLevel - 1) * 1000);
}

export function getLineClearLabel(
  lines: number,
  tSpin: TSpinKind,
  backToBackApplied: boolean,
  combo: number,
  perfectClear: boolean,
): string {
  const parts: string[] = [];
  if (backToBackApplied) parts.push('B2B');
  if (tSpin === 'full') {
    parts.push(lines > 0 ? `T-SPIN ${['', 'SINGLE', 'DOUBLE', 'TRIPLE'][lines] ?? ''}`.trim() : 'T-SPIN');
  } else if (tSpin === 'mini') {
    parts.push('T-SPIN MINI');
  } else if (lines > 0) {
    parts.push(['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'][lines] ?? '');
  }
  if (perfectClear && lines > 0) parts.push('PERFECT CLEAR');
  if (combo > 0) parts.push(`${combo + 1} COMBO`);
  return parts.join(' · ');
}
