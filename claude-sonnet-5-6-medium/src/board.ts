import { CELLS, type PieceType, type Point, type Rotation } from "./pieces.js";

export const WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
/** Twenty visible rows plus a hidden buffer of the same size above them. */
export const HEIGHT = 40;
/** Index of the first visible row. */
export const HIDDEN_ROWS = HEIGHT - VISIBLE_HEIGHT;

export interface Piece {
  type: PieceType;
  rotation: Rotation;
  /** Position of the bounding box's top-left corner on the board. */
  x: number;
  y: number;
}

export type Cell = PieceType | null;

export function pieceCells(piece: Piece): Point[] {
  return CELLS[piece.type][piece.rotation].map(([x, y]) => [piece.x + x, piece.y + y]);
}

const emptyRow = (): Cell[] => new Array<Cell>(WIDTH).fill(null);

/** The stack of locked blocks. Row 0 is the top. */
export class Board {
  readonly rows: Cell[][] = Array.from({ length: HEIGHT }, emptyRow);

  /** Walls and floor count as occupied. */
  isOccupied(x: number, y: number): boolean {
    return x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || this.rows[y][x] !== null;
  }

  fits(piece: Piece): boolean {
    return pieceCells(piece).every(([x, y]) => !this.isOccupied(x, y));
  }

  place(piece: Piece): void {
    for (const [x, y] of pieceCells(piece)) this.rows[y][x] = piece.type;
  }

  /** Removes full rows, shifts the rest down and returns how many were cleared. */
  clearLines(): number {
    let cleared = 0;
    for (let y = 0; y < HEIGHT; y++) {
      if (this.rows[y].every((cell) => cell !== null)) {
        this.rows.splice(y, 1);
        this.rows.unshift(emptyRow());
        cleared++;
      }
    }
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}
