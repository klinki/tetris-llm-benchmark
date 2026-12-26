import type { PieceType } from './pieces.js';

export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** Hidden buffer rows above the visible field where pieces spawn (Guideline playfield is 10 × 40). */
export const HIDDEN_ROWS = 20;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

/** Pieces spawn horizontally centered, in the two rows directly above the visible field. */
export const SPAWN_X = 3;
export const SPAWN_Y = HIDDEN_ROWS - 2;

export const LOCK_DELAY_MS = 500;
/** Moves and rotations reset the lock delay at most this many times per piece. */
export const MAX_LOCK_RESETS = 15;
/** Soft drop falls this many times faster than gravity. */
export const SOFT_DROP_FACTOR = 20;
export const NEXT_COUNT = 5;
export const LINES_PER_LEVEL = 10;
export const MESSAGE_DURATION_MS = 2000;

export const COLORS: Record<PieceType, string> = {
  I: '#31c7ef',
  O: '#f7d308',
  T: '#ad4d9c',
  S: '#42b642',
  Z: '#ef2029',
  J: '#5a65ad',
  L: '#ef7921',
};
