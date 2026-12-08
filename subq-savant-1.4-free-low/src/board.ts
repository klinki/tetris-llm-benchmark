import type { Matrix, PieceType } from './pieces.js';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;

export type Cell = PieceType | null;

export class Board {
  readonly width: number;
  readonly height: number;
  grid: Cell[][];

  constructor(width = BOARD_WIDTH, height = BOARD_HEIGHT) {
    this.width = width;
    this.height = height;
    this.grid = this.empty();
  }

  reset(): void {
    this.grid = this.empty();
  }

  private empty(): Cell[][] {
    return Array.from({ length: this.height }, () => Array<Cell>(this.width).fill(null));
  }

  cellAt(x: number, y: number): Cell {
    return this.grid[y]?.[x] ?? null;
  }

  isOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y >= this.height) return true;
    if (y < 0) return false;
    return this.grid[y]![x] !== null;
  }

  /** True when the matrix at (x, y) overlaps a wall, the floor or a locked cell. */
  collides(matrix: Matrix, x: number, y: number): boolean {
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row]!.length; col++) {
        if (matrix[row]![col] && this.isOccupied(x + col, y + row)) return true;
      }
    }
    return false;
  }

  /**
   * Locks a piece into the board. Returns the rows that were cleared and
   * whether any part of the piece was above the visible playfield.
   */
  lock(matrix: Matrix, x: number, y: number, type: PieceType): { cleared: number[]; above: boolean } {
    let cells = 0;
    let aboveCells = 0;
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row]!.length; col++) {
        if (!matrix[row]![col]) continue;
        cells++;
        const bx = x + col;
        const by = y + row;
        if (by < 0) {
          aboveCells++;
          continue;
        }
        if (by < this.height && bx >= 0 && bx < this.width) this.grid[by]![bx] = type;
      }
    }
    return { cleared: this.clearLines(), above: cells > 0 && aboveCells === cells };
  }

  private clearLines(): number[] {
    const cleared: number[] = [];
    for (let y = this.height - 1; y >= 0; y--) {
      if (this.grid[y]!.every((cell) => cell !== null)) {
        cleared.push(y);
        this.grid.splice(y, 1);
        this.grid.unshift(Array<Cell>(this.width).fill(null));
        y++; // re-check the row that shifted into this position
      }
    }
    return cleared;
  }

  /** Highest column height, used by tests and the renderer. */
  columnHeight(x: number): number {
    for (let y = 0; y < this.height; y++) {
      if (this.grid[y]![x]) return this.height - y;
    }
    return 0;
  }
}
