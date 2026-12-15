import { getPieceCells, type PieceType, type Rotation } from './pieces.js';

export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** One hidden row above the playfield so pieces can spawn as specified by SRS. */
export const HIDDEN_ROWS = 1;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export type Cell = PieceType | null;
export type Board = Cell[][];

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

/**
 * Checks whether a placement is inside the playfield and does not overlap
 * locked blocks. Cells above the very top of the buffer are treated as empty.
 */
export function collides(
  board: Board,
  type: PieceType,
  rotation: Rotation,
  x: number,
  y: number,
): boolean {
  for (const cell of getPieceCells(type, rotation, x, y)) {
    if (cell.x < 0 || cell.x >= COLS || cell.y >= ROWS) return true;
    if (cell.y >= 0 && board[cell.y][cell.x] !== null) return true;
  }
  return false;
}

/** Writes a piece into the board. Returns false if any cell was above the board. */
export function placePiece(
  board: Board,
  type: PieceType,
  rotation: Rotation,
  x: number,
  y: number,
): boolean {
  let fullyInside = true;
  for (const cell of getPieceCells(type, rotation, x, y)) {
    if (cell.y < 0) {
      fullyInside = false;
      continue;
    }
    if (cell.y < ROWS && cell.x >= 0 && cell.x < COLS) {
      board[cell.y][cell.x] = type;
    }
  }
  return fullyInside;
}

/** Removes full rows in place and returns the number cleared. */
export function clearLines(board: Board): number {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (board[y].every((cell) => cell !== null)) {
      board.splice(y, 1);
      board.unshift(Array<Cell>(COLS).fill(null));
      cleared++;
      // Re-check the same row index because rows shifted down into it.
      y++;
    }
  }
  return cleared;
}

export function isBoardEmpty(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell === null));
}
