import { COLS, ROWS } from './constants.js';
import type { Cell } from './pieces.js';

/** The playfield: 10 columns, 40 rows, row 0 at the top of the buffer zone. */
export class Board {
  private readonly cells = new Uint8Array(COLS * ROWS);

  /** Value of a cell: 0 when empty, otherwise the piece value. */
  get(x: number, y: number): number {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return 0;
    return this.cells[y * COLS + x];
  }

  set(x: number, y: number, value: number): void {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return;
    this.cells[y * COLS + x] = value;
  }

  /** Anything outside the playfield counts as solid. */
  isOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= COLS || y < 0 || y >= ROWS) return true;
    return this.cells[y * COLS + x] !== 0;
  }

  /** True when a piece placed with its box corner at (x, y) overlaps something. */
  collides(cells: readonly Cell[], x: number, y: number): boolean {
    for (const [cx, cy] of cells) {
      if (this.isOccupied(x + cx, y + cy)) return true;
    }
    return false;
  }

  lock(cells: readonly Cell[], x: number, y: number, value: number): void {
    for (const [cx, cy] of cells) this.set(x + cx, y + cy, value);
  }

  /** Indices of all completely filled rows, top to bottom. */
  fullRows(): number[] {
    const rows: number[] = [];
    for (let y = 0; y < ROWS; y++) {
      let full = true;
      for (let x = 0; x < COLS; x++) {
        if (this.cells[y * COLS + x] === 0) {
          full = false;
          break;
        }
      }
      if (full) rows.push(y);
    }
    return rows;
  }

  /** Removes the given rows and drops everything above them down. */
  clearRows(rows: readonly number[]): void {
    const removed = new Set(rows);
    const kept: number[] = [];
    for (let y = 0; y < ROWS; y++) {
      if (!removed.has(y)) kept.push(y);
    }
    const next = new Uint8Array(COLS * ROWS);
    const offset = ROWS - kept.length;
    for (let i = 0; i < kept.length; i++) {
      next.set(this.cells.subarray(kept[i] * COLS, (kept[i] + 1) * COLS), (i + offset) * COLS);
    }
    this.cells.set(next);
  }

  isEmpty(): boolean {
    return this.cells.every((value) => value === 0);
  }

  reset(): void {
    this.cells.fill(0);
  }
}
