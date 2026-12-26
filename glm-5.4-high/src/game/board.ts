import { COLS, ROWS } from './constants.js';
import type { Cell, PieceType } from './pieces.js';

export type Square = PieceType | 0;
/** The playfield, indexed as board[y][x] with y = 0 at the top of the hidden buffer. */
export type Board = Square[][];

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Square>(COLS).fill(0));
}

/** True when the square is outside the playfield or already occupied by a locked piece. */
export function isOccupied(board: Board, x: number, y: number): boolean {
  if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
  return board[y][x] !== 0;
}

/** True when the given cells, placed at (x, y), would overlap the walls, floor or the stack. */
export function collides(board: Board, cells: readonly Cell[], x: number, y: number): boolean {
  return cells.some((cell) => isOccupied(board, x + cell.x, y + cell.y));
}

/** Removes every full row, drops the rows above it and returns how many rows were cleared. */
export function clearLines(board: Board): number {
  const kept = board.filter((row) => row.some((square) => square === 0));
  const cleared = ROWS - kept.length;
  board.splice(0, ROWS, ...Array.from({ length: cleared }, () => Array<Square>(COLS).fill(0)), ...kept);
  return cleared;
}
