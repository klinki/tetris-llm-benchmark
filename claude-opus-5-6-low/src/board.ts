import { shapeOf, type Piece, type PieceType } from './pieces.js';

export const COLUMNS = 10;
export const VISIBLE_ROWS = 20;
/** Hidden rows above the visible field, where pieces spawn. */
export const BUFFER_ROWS = 20;
export const TOTAL_ROWS = BUFFER_ROWS + VISIBLE_ROWS;

export type Cell = PieceType | null;

const emptyRow = (): Cell[] => new Array<Cell>(COLUMNS).fill(null);

/** The playfield. Row 0 is the top of the hidden buffer zone. */
export class Board {
  readonly rows: Cell[][] = Array.from({ length: TOTAL_ROWS }, emptyRow);

  /** Walls, floor and ceiling count as occupied. */
  isOccupied(x: number, y: number): boolean {
    return x < 0 || x >= COLUMNS || y < 0 || y >= TOTAL_ROWS || this.rows[y][x] !== null;
  }

  fits(piece: Piece): boolean {
    return shapeOf(piece.type, piece.rotation).every(
      ([x, y]) => !this.isOccupied(piece.x + x, piece.y + y),
    );
  }

  /** Where the piece would land if dropped straight down. */
  landingPosition(piece: Piece): Piece {
    let landed = piece;
    for (let next = piece; this.fits(next); next = { ...next, y: next.y + 1 }) landed = next;
    return landed;
  }

  place(piece: Piece): void {
    for (const [x, y] of shapeOf(piece.type, piece.rotation)) {
      this.rows[piece.y + y][piece.x + x] = piece.type;
    }
  }

  /** Removes full rows and returns how many there were. */
  clearLines(): number {
    let cleared = 0;
    for (let y = 0; y < TOTAL_ROWS; y++) {
      if (this.rows[y].includes(null)) continue;
      this.rows.splice(y, 1);
      this.rows.unshift(emptyRow());
      cleared++;
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
