import type { ClearEvent, TSpinType } from './types.js';

const LINE_CLEAR_BASE: readonly number[] = [0, 100, 300, 500, 800];
const TSPIN_FULL_BASE: readonly number[] = [400, 800, 1200, 1600];
const TSPIN_MINI_BASE: readonly number[] = [100, 200, 400];

const LINE_NAMES: readonly string[] = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];

/**
 * Official Tetris Guideline gravity formula (seconds per row converted to ms):
 * T(level) = (0.8 - (level - 1) * 0.007) ^ (level - 1)
 */
export function getGravityIntervalMs(level: number): number {
  const clamped = Math.max(1, Math.min(level, 20));
  const secondsPerRow = Math.pow(0.8 - (clamped - 1) * 0.007, clamped - 1);
  return secondsPerRow * 1000;
}

/**
 * Soft drop runs at 20x normal gravity (50 ms/row at level 1, faster at higher levels).
 */
export function getSoftDropIntervalMs(level: number): number {
  return Math.min(getGravityIntervalMs(level) / 20, 50);
}

export interface ScoreCalculation {
  event: ClearEvent | null;
  points: number;
  nextBackToBack: boolean;
  nextCombo: number;
}

export function calculatePlacementScore(
  lines: number,
  tSpin: TSpinType,
  level: number,
  prevBackToBack: boolean,
  prevCombo: number,
): ScoreCalculation {
  let basePoints = 0;
  let label = '';

  if (tSpin === 'full') {
    basePoints = TSPIN_FULL_BASE[lines] ?? 0;
    label = lines > 0 ? `T-SPIN ${LINE_NAMES[lines]}` : 'T-SPIN';
  } else if (tSpin === 'mini') {
    basePoints = TSPIN_MINI_BASE[lines] ?? 0;
    label = lines > 0 ? `MINI T-SPIN ${LINE_NAMES[lines]}` : 'MINI T-SPIN';
  } else {
    basePoints = LINE_CLEAR_BASE[lines] ?? 0;
    label = LINE_NAMES[lines] ?? '';
  }

  const isDifficult = lines === 4 || (tSpin !== 'none' && lines > 0);
  const backToBackApplied = isDifficult && prevBackToBack;
  const nextBackToBack = lines === 0 ? prevBackToBack : isDifficult;

  const actionPoints = Math.round(
    basePoints * level * (backToBackApplied ? 1.5 : 1),
  );

  const nextCombo = lines > 0 ? prevCombo + 1 : -1;
  const comboPoints = nextCombo > 0 ? 50 * nextCombo * level : 0;
  const points = actionPoints + comboPoints;

  const event: ClearEvent | null =
    lines > 0 || tSpin !== 'none'
      ? {
          lines,
          tSpin,
          backToBack: backToBackApplied,
          combo: Math.max(0, nextCombo),
          points,
          label,
        }
      : null;

  return {
    event,
    points,
    nextBackToBack,
    nextCombo,
  };
}
