import { pieceCells, type Piece, type PieceType } from "./pieces.js";

/** Playfield size in cells. Rows 0 to HIDDEN - 1 are above the visible area. */
export const WIDTH = 10;
export const HEIGHT = 40;
export const HIDDEN = 20;

type Row = (PieceType | null)[];

function emptyRow(): Row {
  return Array<PieceType | null>(WIDTH).fill(null);
}

/** The 10 x 40 grid of settled blocks. */
export class Board {
  /** Cell contents, indexed as cells[row][column]; null means empty. */
  readonly cells: Row[] = [];

  constructor() {
    this.clear();
  }

  clear(): void {
    this.cells.length = 0;
    for (let y = 0; y < HEIGHT; y++) this.cells.push(emptyRow());
  }

  /** True when the cell is inside the playfield and empty. Anything outside counts as blocked. */
  isFree(x: number, y: number): boolean {
    return x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT && this.cells[y][x] === null;
  }

  /** Whether a piece fits at its position shifted by (dx, dy). */
  fits(piece: Piece, dx = 0, dy = 0): boolean {
    return pieceCells(piece).every(([x, y]) => this.isFree(x + dx, y + dy));
  }

  /** Writes the piece's blocks into the grid. */
  lock(piece: Piece): void {
    for (const [x, y] of pieceCells(piece)) this.cells[y][x] = piece.type;
  }

  /** Rows that have no empty cells, from top to bottom. */
  fullRows(): number[] {
    const rows: number[] = [];
    this.cells.forEach((row, y) => {
      if (row.every((cell) => cell !== null)) rows.push(y);
    });
    return rows;
  }

  /** Removes the given rows; the rows above them fall down. */
  removeRows(rows: readonly number[]): void {
    // Work from the bottom up so that removing a row does not shift the rows still to be removed.
    for (const y of [...rows].sort((a, b) => b - a)) this.cells.splice(y, 1);
    while (this.cells.length < HEIGHT) this.cells.unshift(emptyRow());
  }
}
