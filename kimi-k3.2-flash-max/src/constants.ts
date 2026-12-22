import type { TetrominoType } from './types.js';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
export const NEXT_QUEUE_SIZE = 5;
export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const SOFT_DROP_INTERVAL_MS = 35;
export const DAS_MS = 150;
export const ARR_MS = 35;

/** Guideline tetromino colors. */
export const COLORS: Record<TetrominoType, string> = {
  I: '#00e5ff',
  J: '#3b6cff',
  L: '#ff9518',
  O: '#ffe233',
  S: '#2ee66b',
  T: '#b84dff',
  Z: '#ff3b5c',
};

export const LINE_CLEAR_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'] as const;
