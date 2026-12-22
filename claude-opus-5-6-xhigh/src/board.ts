import { type Piece, type PieceType, pieceCells } from "./pieces.js";

export const COLUMNS = 10;
export const VISIBLE_ROWS = 20;
/** The visible rows plus the hidden 20-row buffer zone above them. */
export const TOTAL_ROWS = 40;

export type Cell = PieceType | null;

/** The matrix of locked blocks. Row 0 is the bottom row. */
export class Board {
  rows: Cell[][] = Array.from({ length: TOTAL_ROWS }, emptyRow);

  /** Walls and the floor count as occupied. */
  isFree(x: number, y: number): boolean {
    return this.rows[y]?.[x] === null;
  }

  fits(piece: Piece): boolean {
    return pieceCells(piece).every(([x, y]) => this.isFree(x, y));
  }

  place(piece: Piece): void {
    for (const [x, y] of pieceCells(piece)) this.rows[y][x] = piece.type;
  }

  /** Removes completed rows and returns how many there were. */
  clearFullRows(): number {
    const remaining = this.rows.filter((row) => row.includes(null));
    const cleared = TOTAL_ROWS - remaining.length;
    if (cleared > 0) {
      this.rows = [...remaining, ...Array.from({ length: cleared }, emptyRow)];
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}

function emptyRow(): Cell[] {
  return new Array<Cell>(COLUMNS).fill(null);
}
