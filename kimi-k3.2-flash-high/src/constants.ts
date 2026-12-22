export const COLS = 10;
export const ROWS = 20;

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export type Cell = PieceType | null;

/** Guideline piece colors. */
export const COLORS: Record<PieceType, string> = {
  I: '#00f0f0',
  O: '#f0f000',
  T: '#a000f0',
  S: '#00f000',
  Z: '#f00000',
  J: '#0000f0',
  L: '#f0a000',
};

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

export const NEXT_COUNT = 5;

/** Lock delay in ms and maximum number of move/rotation resets. */
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;

/** Soft drop gravity multiplier relative to level gravity. */
export const SOFT_DROP_FACTOR = 20;
/** Minimum interval per soft-dropped row so high levels stay controllable. */
export const MIN_SOFT_DROP_MS = 20;

/** Guideline gravity in milliseconds per row for a given 1-based level. */
export function gravityMsForLevel(level: number): number {
  const seconds = Math.pow(0.8 - (level - 1) * 0.007, level - 1);
  return Math.max(seconds * 1000, 1);
}

export const LINE_SCORES: readonly number[] = [0, 100, 300, 500, 800];
