import { COLS, ROWS } from "./constants.js";
import type { Cell } from "./pieces.js";

/** The playfield; every cell holds 0 when empty, or the piece index plus one. */
export class Board {
  readonly cells = new Uint8Array(ROWS * COLS);

  clear(): void {
    this.cells.fill(0);
  }

  get(row: number, col: number): number {
    return this.cells[row * COLS + col];
  }

  /** True for an occupied cell, and for anything beyond the walls or the floor. */
  isBlocked(row: number, col: number): boolean {
    if (col < 0 || col >= COLS || row >= ROWS) return true;
    return row >= 0 && this.cells[row * COLS + col] !== 0;
  }

  /** True if any of `cells`, with their box at (row, col), hit something. */
  collides(cells: readonly Cell[], row: number, col: number): boolean {
    for (const [cellRow, cellCol] of cells) {
      if (this.isBlocked(row + cellRow, col + cellCol)) return true;
    }
    return false;
  }

  /** Writes `value` into every cell of a piece; cells above the playfield are dropped. */
  place(cells: readonly Cell[], row: number, col: number, value: number): void {
    for (const [cellRow, cellCol] of cells) {
      if (row + cellRow >= 0) this.cells[(row + cellRow) * COLS + col + cellCol] = value;
    }
  }

  /** Removes every full row and drops the stack above it; returns the number removed. */
  clearLines(): number {
    let cleared = 0;
    for (let row = ROWS - 1; row >= 0; row--) {
      if (!this.isRowFull(row)) continue;
      this.cells.copyWithin(COLS, 0, row * COLS); // rows above slide down one row
      this.cells.fill(0, 0, COLS);
      cleared++;
      row++; // the row that slid into this slot has not been checked yet
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.cells.every((cell) => cell === 0);
  }

  private isRowFull(row: number): boolean {
    const start = row * COLS;
    for (let col = 0; col < COLS; col++) {
      if (this.cells[start + col] === 0) return false;
    }
    return true;
  }
}
