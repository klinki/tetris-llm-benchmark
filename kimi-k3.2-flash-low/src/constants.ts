export const COLS = 10;
export const HIDDEN_ROWS = 4;
export const VISIBLE_ROWS = 20;
export const ROWS = HIDDEN_ROWS + VISIBLE_ROWS;

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Cell = PieceType | null;
export type Board = Cell[][];

export const COLORS: Record<PieceType, string> = {
  I: '#00f0f0',
  J: '#0000f0',
  L: '#f0a000',
  O: '#f0f000',
  S: '#00f000',
  T: '#a000f0',
  Z: '#f00000',
};

export const LOCK_DELAY_MS = 500;
export const MAX_LOCK_RESETS = 15;
export const NEXT_COUNT = 5;

// Guideline gravity in milliseconds per row for levels 1..20+.
export const GRAVITY_MS = [
  1000, 793, 618, 473, 355, 262, 190, 135, 94, 64,
  43, 28, 18, 11, 7, 5, 4, 3, 2, 1,
];

export function gravityForLevel(level: number): number {
  return GRAVITY_MS[Math.min(level - 1, GRAVITY_MS.length - 1)];
}
