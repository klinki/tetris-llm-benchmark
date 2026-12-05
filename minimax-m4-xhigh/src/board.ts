import { BOARD_HEIGHT, BOARD_WIDTH } from './constants.js';
import type { Cell, PieceType } from './tetrominoes.js';

function emptyRow(): (PieceType | null)[] {
  return new Array<PieceType | null>(BOARD_WIDTH).fill(null);
}

/** The playfield: which shape, if any, occupies each column and row. */
export class Board {
  private readonly rows: (PieceType | null)[][] = [];

  constructor() {
    this.reset();
  }

  reset(): void {
    this.rows.length = 0;
    for (let y = 0; y < BOARD_HEIGHT; y++) this.rows.push(emptyRow());
  }

  /** The shape settled in a cell, or null when the cell is empty. */
  at(x: number, y: number): PieceType | null {
    return this.rows[y]?.[x] ?? null;
  }

  /**
   * Whether a cell is unavailable to a piece. The side walls and the floor
   * count as filled; the space above the field does not.
   */
  isBlocked(x: number, y: number): boolean {
    if (x < 0 || x >= BOARD_WIDTH || y >= BOARD_HEIGHT) return true;
    if (y < 0) return false;
    return this.rows[y][x] !== null;
  }

  /** Whether any of the cells is unavailable. */
  collides(cells: readonly Cell[]): boolean {
    for (const [x, y] of cells) {
      if (this.isBlocked(x, y)) return true;
    }
    return false;
  }

  /** Settles a piece's cells into the field. */
  lock(cells: readonly Cell[], type: PieceType): void {
    for (const [x, y] of cells) {
      if (y >= 0 && y < BOARD_HEIGHT) this.rows[y][x] = type;
    }
  }

  /** Removes every full row, drops the rows above, and returns how many went. */
  clearFullRows(): number {
    const kept = this.rows.filter((row) => row.some((cell) => cell === null));
    const cleared = BOARD_HEIGHT - kept.length;
    const fresh: (PieceType | null)[][] = [];
    for (let i = 0; i < cleared; i++) fresh.push(emptyRow());
    this.rows.splice(0, this.rows.length, ...fresh, ...kept);
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
