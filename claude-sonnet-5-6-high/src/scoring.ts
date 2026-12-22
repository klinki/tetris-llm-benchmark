export type TSpin = 'none' | 'mini' | 'full';

export interface LockResult {
  lines: number;
  tSpin: TSpin;
  level: number;
  perfectClear: boolean;
  /** Consecutive line-clearing locks before this one, minus one (-1 = no streak). */
  combo: number;
  /** Whether the previous line clear was a "difficult" one (quad or T-spin). */
  backToBack: boolean;
}

export interface Award {
  points: number;
  combo: number;
  backToBack: boolean;
  /** Short description for the player, empty when there is nothing to announce. */
  label: string;
}

/** Base points by number of cleared lines, before the level multiplier. */
const LINE_POINTS: Record<TSpin, readonly number[]> = {
  none: [0, 100, 300, 500, 800],
  mini: [100, 200, 400],
  full: [400, 800, 1200, 1600],
};
const PERFECT_CLEAR_POINTS = [0, 800, 1200, 1800, 2000];
const BACK_TO_BACK_PERFECT_QUAD = 3200;
const LINE_NAMES = ['', 'Single', 'Double', 'Triple', 'Quad'];

export function scoreLock({ lines, tSpin, level, perfectClear, ...streak }: LockResult): Award {
  const difficult = lines > 0 && (lines === 4 || tSpin !== 'none');
  const bonusBackToBack = difficult && streak.backToBack;
  const combo = lines > 0 ? streak.combo + 1 : -1;
  // Only an ordinary line clear breaks the back-to-back chain.
  const backToBack = lines > 0 ? difficult : streak.backToBack;

  let points = LINE_POINTS[tSpin][lines]! * (bonusBackToBack ? 1.5 : 1);
  if (combo > 0) points += 50 * combo;
  if (perfectClear) {
    points += bonusBackToBack && lines === 4 ? BACK_TO_BACK_PERFECT_QUAD : PERFECT_CLEAR_POINTS[lines]!;
  }

  const spinName = tSpin === 'full' ? 'T-Spin' : tSpin === 'mini' ? 'Mini T-Spin' : '';
  const label = [
    bonusBackToBack ? 'Back-to-Back' : '',
    [spinName, LINE_NAMES[lines]].filter(Boolean).join(' '),
    combo > 0 ? `Combo ${combo}` : '',
    perfectClear ? 'Perfect Clear' : '',
  ]
    .filter(Boolean)
    .join('\n');

  return { points: points * level, combo, backToBack, label };
}
