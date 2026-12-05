import { BOARD_HEIGHT, BOARD_WIDTH } from './constants.js';
import type { Cell } from './tetrominoes.js';

/** Playfield grid. A cell holds 0 when empty, otherwise the id of a tetromino. */
export class Board {
  readonly width = BOARD_WIDTH;
  readonly height = BOARD_HEIGHT;
  private readonly cells = new Uint8Array(BOARD_WIDTH * BOARD_HEIGHT);

  reset(): void {
    this.cells.fill(0);
  }

  get(x: number, y: number): number {
    return this.cells[y * this.width + x];
  }

  set(x: number, y: number, id: number): void {
    this.cells[y * this.width + x] = id;
  }

  /** True when the coordinate is outside the playfield or holds a block. */
  isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
    return this.get(x, y) !== 0;
  }

  collides(cells: readonly Cell[]): boolean {
    return cells.some(({ x, y }) => this.isBlocked(x, y));
  }

  lock(cells: readonly Cell[], id: number): void {
    for (const { x, y } of cells) this.set(x, y, id);
  }

  /** Rows that are completely filled, from the top of the playfield down. */
  fullRows(): number[] {
    const rows: number[] = [];
    for (let y = 0; y < this.height; y++) {
      let full = true;
      for (let x = 0; x < this.width; x++) {
        if (this.get(x, y) === 0) {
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
    let target = this.height - 1;
    for (let y = this.height - 1; y >= 0; y--) {
      if (removed.has(y)) continue;
      if (target !== y) {
        this.cells.copyWithin(target * this.width, y * this.width, (y + 1) * this.width);
      }
      target--;
    }
    this.cells.fill(0, 0, (target + 1) * this.width);
  }

  occupiedCount(): number {
    let count = 0;
    for (const cell of this.cells) {
      if (cell !== 0) count++;
    }
    return count;
  }

  isEmpty(): boolean {
    return this.occupiedCount() === 0;
  }
}
