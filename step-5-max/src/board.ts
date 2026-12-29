import { forEachBlock } from './pieces.js';
import type { ActivePiece, Cell } from './types.js';

export class Board {
  readonly cells: Cell[][];

  constructor(
    readonly width = 10,
    readonly height = 20,
  ) {
    this.cells = Array.from({ length: height }, () => Array<Cell>(width).fill(null));
  }

  reset(): void {
    for (const row of this.cells) row.fill(null);
  }

  isOccupied(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y >= this.height) return true;
    if (y < 0) return false;
    return this.cells[y][x] !== null;
  }

  collides(piece: ActivePiece): boolean {
    let collides = false;
    forEachBlock(piece, (x, y) => {
      if (this.isOccupied(x, y)) collides = true;
    });
    return collides;
  }

  /** Merge a locked piece. Returns true if any block locked above the field. */
  merge(piece: ActivePiece): boolean {
    let lockedAboveField = false;
    forEachBlock(piece, (x, y) => {
      if (y < 0) {
        lockedAboveField = true;
      } else {
        this.cells[y][x] = piece.type;
      }
    });
    return lockedAboveField;
  }

  getFullRows(): number[] {
    const rows: number[] = [];
    for (let y = 0; y < this.height; y += 1) {
      if (this.cells[y].every((cell) => cell !== null)) rows.push(y);
    }
    return rows;
  }

  clearLines(count: number): number {
    const rows = this.getFullRows();
    const cleared = Math.min(count, rows.length);
    if (cleared === 0) return 0;

    for (let index = rows.length - 1; index >= 0; index -= 1) {
      this.cells.splice(rows[index], 1);
    }
    for (let index = 0; index < cleared; index += 1) {
      this.cells.unshift(Array<Cell>(this.width).fill(null));
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.cells.every((row) => row.every((cell) => cell === null));
  }
}
