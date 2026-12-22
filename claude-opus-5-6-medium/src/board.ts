import { SHAPES, type Piece, type PieceType } from "./pieces.js";

export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** Rows above the visible field, where pieces spawn. */
export const BUFFER_ROWS = 20;
export const ROWS = BUFFER_ROWS + VISIBLE_ROWS;

export type Cell = PieceType | null;

const emptyRow = (): Cell[] => new Array<Cell>(COLS).fill(null);

/** The playfield. Row 0 is the top of the hidden buffer zone. */
export class Board {
  rows: Cell[][] = Array.from({ length: ROWS }, emptyRow);

  /** Walls and floor count as filled. */
  isFilled(x: number, y: number): boolean {
    return x < 0 || x >= COLS || y < 0 || y >= ROWS || this.rows[y][x] !== null;
  }

  fits(piece: Piece): boolean {
    return SHAPES[piece.type][piece.rotation].every(
      ([x, y]) => !this.isFilled(piece.x + x, piece.y + y),
    );
  }

  place(piece: Piece): void {
    for (const [x, y] of SHAPES[piece.type][piece.rotation]) {
      this.rows[piece.y + y][piece.x + x] = piece.type;
    }
  }

  /** Removes completed rows and returns how many there were. */
  clearLines(): number {
    const remaining = this.rows.filter((row) => row.includes(null));
    const cleared = ROWS - remaining.length;
    this.rows = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
