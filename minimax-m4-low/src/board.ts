import { COLS, ROWS } from './constants.js';
import { codeToPiece, pieceToCode, type PieceType } from './pieces.js';

/** The playfield grid: 0 means empty, any other value is a locked piece code. */
export class Board {
  readonly cells = new Uint8Array(ROWS * COLS);

  static index(x: number, y: number): number {
    return y * COLS + x;
  }

  get(x: number, y: number): number {
    return this.cells[Board.index(x, y)];
  }

  set(x: number, y: number, code: number): void {
    this.cells[Board.index(x, y)] = code;
  }

  /** True when the coordinate is inside the grid (the floor and walls are solid). */
  inBounds(x: number, y: number): boolean {
    return x >= 0 && x < COLS && y >= 0 && y < ROWS;
  }

  /** True when the cell is outside the grid or already occupied. */
  isBlocked(x: number, y: number): boolean {
    return !this.inBounds(x, y) || this.get(x, y) !== 0;
  }

  isEmpty(): boolean {
    return this.cells.every((cell) => cell === 0);
  }

  /** Locks a piece's cells into the grid. */
  place(cells: ReadonlyArray<readonly [number, number]>, type: PieceType): void {
    const code = pieceToCode(type);
    for (const [x, y] of cells) this.set(x, y, code);
  }

  /**
   * Removes every full row and shifts everything above it down.
   * Returns the number of rows cleared.
   */
  clearFullRows(): number {
    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (this.isRowFull(y)) {
        this.removeRow(y);
        cleared++;
        y++; // Re-check the row that just moved into this slot.
      }
    }
    return cleared;
  }

  private isRowFull(y: number): boolean {
    for (let x = 0; x < COLS; x++) {
      if (this.get(x, y) === 0) return false;
    }
    return true;
  }

  private removeRow(y: number): void {
    for (let row = y; row > 0; row--) {
      for (let x = 0; x < COLS; x++) this.set(x, row, this.get(x, row - 1));
    }
    for (let x = 0; x < COLS; x++) this.set(x, 0, 0);
  }

  /** Piece type stored in a cell, or undefined when the cell is empty. */
  pieceAt(x: number, y: number): PieceType | undefined {
    const code = this.get(x, y);
    return code === 0 ? undefined : codeToPiece(code);
  }
}
