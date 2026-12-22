import { COLUMNS, ROWS } from './config.js';
import { cellsOf, type PieceType, type Rotation } from './pieces.js';

export interface Piece {
  type: PieceType;
  rotation: Rotation;
  /** Position of the rotation box's top-left corner on the board. */
  x: number;
  y: number;
}

export type Cell = PieceType | null;

export class Board {
  /** Rows from top to bottom; the first HIDDEN_ROWS are above the visible field. */
  private rows: Cell[][] = Array.from({ length: ROWS }, emptyRow);

  get(x: number, y: number): Cell {
    return this.rows[y]?.[x] ?? null;
  }

  set(x: number, y: number, cell: Cell): void {
    const row = this.rows[y];
    if (row && x >= 0 && x < COLUMNS) row[x] = cell;
  }

  /** True for filled cells and for anything outside the walls, floor or ceiling. */
  isBlocked(x: number, y: number): boolean {
    return x < 0 || x >= COLUMNS || y < 0 || y >= ROWS || this.rows[y]![x] !== null;
  }

  fits(piece: Piece): boolean {
    return cellsOf(piece.type, piece.rotation).every(
      ([dx, dy]) => !this.isBlocked(piece.x + dx, piece.y + dy),
    );
  }

  place(piece: Piece): void {
    for (const [dx, dy] of cellsOf(piece.type, piece.rotation)) {
      this.set(piece.x + dx, piece.y + dy, piece.type);
    }
  }

  /** Removes full rows, shifts everything above down and returns how many were removed. */
  clearLines(): number {
    const kept = this.rows.filter((row) => row.includes(null));
    const cleared = ROWS - kept.length;
    if (cleared > 0) {
      this.rows = [...Array.from({ length: cleared }, emptyRow), ...kept];
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }

  clear(): void {
    this.rows = Array.from({ length: ROWS }, emptyRow);
  }
}

function emptyRow(): Cell[] {
  return new Array<Cell>(COLUMNS).fill(null);
}
