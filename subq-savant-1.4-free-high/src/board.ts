import type { PieceType, Point } from './pieces.js';

export type Cell = PieceType | null;

/**
 * Playfield grid. Rows `0 .. hiddenRows - 1` sit above the visible field and
 * are used as the spawn area.
 */
export class Board {
  readonly width: number;
  readonly height: number;
  readonly hiddenRows: number;
  private grid: Cell[][];

  constructor(width = 10, height = 22, hiddenRows = 2) {
    this.width = width;
    this.height = height;
    this.hiddenRows = hiddenRows;
    this.grid = Board.emptyGrid(width, height);
  }

  private static emptyGrid(width: number, height: number): Cell[][] {
    return Array.from({ length: height }, () => new Array<Cell>(width).fill(null));
  }

  reset(): void {
    this.grid = Board.emptyGrid(this.width, this.height);
  }

  get(x: number, y: number): Cell {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return null;
    return this.grid[y][x];
  }

  set(x: number, y: number, cell: Cell): void {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    this.grid[y][x] = cell;
  }

  /** True when every cell of the piece fits inside the board and is empty. */
  canPlace(cells: readonly Point[], offsetX: number, offsetY: number): boolean {
    for (const cell of cells) {
      const x = offsetX + cell.x;
      const y = offsetY + cell.y;
      if (x < 0 || x >= this.width || y >= this.height) return false;
      if (y >= 0 && this.grid[y][x] !== null) return false;
    }
    return true;
  }

  lock(cells: readonly Point[], offsetX: number, offsetY: number, type: PieceType): void {
    for (const cell of cells) {
      this.set(offsetX + cell.x, offsetY + cell.y, type);
    }
  }

  /** Removes completed rows, shifts everything above down, returns the count. */
  clearLines(): number {
    let cleared = 0;
    for (let y = this.height - 1; y >= 0; y--) {
      if (this.grid[y].every((cell) => cell !== null)) {
        this.grid.splice(y, 1);
        this.grid.unshift(new Array<Cell>(this.width).fill(null));
        cleared++;
        y++;
      }
    }
    return cleared;
  }

  /** Outside the board or occupied - used for T-spin corner checks. */
  isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return true;
    return this.grid[y][x] !== null;
  }

  isEmpty(): boolean {
    return this.grid.every((row) => row.every((cell) => cell === null));
  }
}
