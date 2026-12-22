import type { Cell, PieceType } from './pieces.js';

export const COLS = 10;
export const ROWS = 40;
export const VISIBLE_ROWS = 20;
/** Index of the first visible row; everything above it is the hidden buffer. */
export const SKYLINE = ROWS - VISIBLE_ROWS;

type Row = (PieceType | null)[];

const emptyRow = (): Row => new Array<PieceType | null>(COLS).fill(null);

/** The locked blocks. Row 0 is the top. */
export class Board {
  private rows: Row[] = Array.from({ length: ROWS }, emptyRow);

  get(x: number, y: number): PieceType | null {
    return this.rows[y]?.[x] ?? null;
  }

  set(x: number, y: number, type: PieceType | null): void {
    this.rows[y][x] = type;
  }

  /** Walls, floor, ceiling and locked blocks are all solid. */
  isSolid(x: number, y: number): boolean {
    return x < 0 || x >= COLS || y < 0 || y >= ROWS || this.rows[y][x] !== null;
  }

  /** Whether a shape placed at (x, y) overlaps nothing solid. */
  fits(cells: readonly Cell[], x: number, y: number): boolean {
    return cells.every(([dx, dy]) => !this.isSolid(x + dx, y + dy));
  }

  place(cells: readonly Cell[], x: number, y: number, type: PieceType): void {
    for (const [dx, dy] of cells) this.set(x + dx, y + dy, type);
  }

  /** Removes completed rows, shifting the rest down. Returns how many. */
  clearFullRows(): number {
    const remaining = this.rows.filter((row) => row.includes(null));
    const cleared = ROWS - remaining.length;
    this.rows = [...Array.from({ length: cleared }, emptyRow), ...remaining];
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
