import { cellsOf, type Piece, type PieceType } from "./pieces.js";

export const COLUMNS = 10;
export const VISIBLE_ROWS = 20;
/** Rows hidden above the visible field, where pieces spawn. */
export const BUFFER_ROWS = 20;
export const TOTAL_ROWS = BUFFER_ROWS + VISIBLE_ROWS;

export type Cell = PieceType | null;

const emptyRow = (): Cell[] => new Array<Cell>(COLUMNS).fill(null);

/** The matrix of locked blocks. Row 0 is the top of the hidden buffer. */
export class Board {
  readonly rows: Cell[][] = Array.from({ length: TOTAL_ROWS }, emptyRow);

  /** Cells outside the matrix read as undefined and therefore count as occupied. */
  isOccupied(x: number, y: number): boolean {
    return this.rows[y]?.[x] !== null;
  }

  fits(piece: Piece): boolean {
    return cellsOf(piece).every(([x, y]) => !this.isOccupied(x, y));
  }

  /** The piece moved straight down to where a hard drop would land it. */
  dropped(piece: Piece): Piece {
    let landed = piece;
    for (;;) {
      const lower = { ...landed, y: landed.y + 1 };
      if (!this.fits(lower)) return landed;
      landed = lower;
    }
  }

  place(piece: Piece): void {
    for (const [x, y] of cellsOf(piece)) this.rows[y]![x] = piece.type;
  }

  /** Removes full rows and returns the indices they had before the collapse. */
  clearFullRows(): number[] {
    const cleared: number[] = [];
    this.rows.forEach((row, y) => {
      if (row.every((cell) => cell !== null)) cleared.push(y);
    });
    // Going top to bottom keeps the remaining indices valid.
    for (const y of cleared) {
      this.rows.splice(y, 1);
      this.rows.unshift(emptyRow());
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
