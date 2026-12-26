import { COLS, ROWS } from './constants.js';
import { cellsOf } from './pieces.js';
import { Board, Cell, Piece } from './types.js';

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

/**
 * True when the cell is solid: a locked block, a wall or the floor.
 * Cells above the field are open so pieces can be kicked upwards.
 */
export function isOccupied(board: Board, x: number, y: number): boolean {
  if (x < 0 || x >= COLS || y >= ROWS) return true;
  if (y < 0) return false;
  return board[y][x] !== null;
}

export function collides(board: Board, piece: Piece): boolean {
  for (const [cx, cy] of cellsOf(piece)) {
    if (isOccupied(board, piece.x + cx, piece.y + cy)) return true;
  }
  return false;
}

/**
 * Writes the piece into the board. Returns false when any part of the piece
 * locked above the field (a lock out).
 */
export function lockPiece(board: Board, piece: Piece): boolean {
  let insideField = false;
  for (const [cx, cy] of cellsOf(piece)) {
    const x = piece.x + cx;
    const y = piece.y + cy;
    if (y < 0) continue;
    board[y][x] = piece.type;
    insideField = true;
  }
  return insideField;
}

/** Removes every full row and returns how many were cleared. */
export function clearLines(board: Board): number {
  const remaining = board.filter((row) => !row.every((cell) => cell !== null));
  const cleared = ROWS - remaining.length;
  if (cleared > 0) {
    const emptyRows = Array.from({ length: cleared }, () => Array<Cell>(COLS).fill(null));
    board.splice(0, board.length, ...emptyRows, ...remaining);
  }
  return cleared;
}

export function isBoardEmpty(board: Board): boolean {
  return board.every((row) => row.every((cell) => cell === null));
}
