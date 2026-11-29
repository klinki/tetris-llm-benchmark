import type { ClearEvent, TSpinType } from './types.js';

/**
 * Official Tetris Worlds / Guideline gravity curve in milliseconds per row.
 * Formula: (0.8 - (level - 1) * 0.007) ^ (level - 1) seconds.
 */
export function getGravityIntervalMs(level: number): number {
  const clamped = Math.max(1, Math.min(20, Math.floor(level)));
  const seconds = Math.pow(0.8 - (clamped - 1) * 0.007, clamped - 1);
  return seconds * 1000;
}

/**
 * Guideline soft drop speed: 20x normal gravity, capped at 50 ms/row so low levels feel crisp.
 */
export function getSoftDropIntervalMs(level: number): number {
  return Math.min(getGravityIntervalMs(level) / 20, 50);
}

export interface ScoreParams {
  lines: number;
  tSpin: TSpinType;
  level: number;
  backToBackActive: boolean;
  combo: number;
  perfectClear: boolean;
}

export interface ScoreResult {
  event: ClearEvent | null;
  nextBackToBack: boolean;
}

const LINE_NAMES: readonly string[] = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];

export function evaluateLockScore(params: ScoreParams): ScoreResult {
  const { lines, tSpin, level, backToBackActive, combo, perfectClear } = params;

  let basePoints = 0;
  let label = '';

  if (tSpin === 'full') {
    if (lines === 0) {
      basePoints = 400;
      label = 'T-SPIN';
    } else if (lines === 1) {
      basePoints = 800;
      label = 'T-SPIN SINGLE';
    } else if (lines === 2) {
      basePoints = 1200;
      label = 'T-SPIN DOUBLE';
    } else if (lines >= 3) {
      basePoints = 1600;
      label = 'T-SPIN TRIPLE';
    }
  } else if (tSpin === 'mini') {
    if (lines === 0) {
      basePoints = 100;
      label = 'T-SPIN MINI';
    } else if (lines === 1) {
      basePoints = 200;
      label = 'T-SPIN MINI SINGLE';
    } else if (lines >= 2) {
      basePoints = 400;
      label = 'T-SPIN MINI DOUBLE';
    }
  } else if (lines > 0) {
    const table = [0, 100, 300, 500, 800];
    basePoints = table[Math.min(lines, 4)] ?? 800;
    label = LINE_NAMES[Math.min(lines, 4)] ?? 'TETRIS';
  }

  // Difficult line clears maintain / trigger Back-to-Back (1.5x bonus).
  const isDifficult = lines === 4 || (tSpin !== 'none' && lines > 0);
  let nextBackToBack = backToBackActive;
  let b2bApplied = false;

  if (lines > 0) {
    if (isDifficult) {
      if (backToBackActive) {
        b2bApplied = true;
        basePoints = Math.floor(basePoints * 1.5);
      }
      nextBackToBack = true;
    } else {
      nextBackToBack = false;
    }
  }

  let points = basePoints * level;

  // Combo bonus applies starting at combo >= 1 (second consecutive line clear).
  if (lines > 0 && combo > 0) {
    points += 50 * combo * level;
  }

  // Guideline Perfect Clear (All Clear) bonus.
  if (perfectClear && lines > 0) {
    const pcTable = [0, 800, 1200, 1800, b2bApplied ? 3200 : 2000];
    points += (pcTable[Math.min(lines, 4)] ?? 2000) * level;
  }

  if (points === 0 && !label) {
    return { event: null, nextBackToBack };
  }

  const parts: string[] = [];
  if (b2bApplied) parts.push('B2B');
  if (label) parts.push(label);
  if (perfectClear && lines > 0) parts.push('PERFECT CLEAR');

  return {
    event: {
      lines,
      tSpin,
      backToBack: b2bApplied,
      combo: lines > 0 ? combo : 0,
      perfectClear: perfectClear && lines > 0,
      points,
      label: parts.join(' '),
    },
    nextBackToBack,
  };
}
