import type { Cell, PieceType } from "./piece.js";

export const COLS = 10;
export const VISIBLE_ROWS = 20;
/** Rows above the visible playfield where pieces spawn. */
export const HIDDEN_ROWS = 2;
export const ROWS = VISIBLE_ROWS + HIDDEN_ROWS;

export type Grid = (PieceType | null)[][];

export function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<PieceType | null>(COLS).fill(null));
}

export class Board {
  grid: Grid = emptyGrid();

  reset(): void {
    this.grid = emptyGrid();
  }

  /**
   * Walls, the floor and locked cells block movement; the space above the
   * buffer is open so pieces can spawn and rotate there.
   */
  isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= COLS || y >= ROWS) return true;
    if (y < 0) return false;
    return this.grid[y][x] !== null;
  }

  collides(cells: readonly Cell[]): boolean {
    return cells.some((cell) => this.isBlocked(cell.x, cell.y));
  }

  lock(cells: readonly Cell[], type: PieceType): void {
    for (const { x, y } of cells) {
      if (y >= 0 && y < ROWS && x >= 0 && x < COLS) this.grid[y][x] = type;
    }
  }

  /** Removes every full row and returns the index of each cleared row. */
  clearLines(): number[] {
    const cleared: number[] = [];
    for (let y = 0; y < ROWS; y += 1) {
      if (this.grid[y].every((cell) => cell !== null)) cleared.push(y);
    }
    for (const y of [...cleared].reverse()) {
      this.grid.splice(y, 1);
      this.grid.unshift(Array<PieceType | null>(COLS).fill(null));
    }
    return cleared;
  }
}
