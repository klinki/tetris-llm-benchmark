import { SHAPES, type PieceType, type Rotation } from './pieces.js';

export const WIDTH = 10;
export const VISIBLE_HEIGHT = 20;
/** Hidden buffer above the visible field, where pieces spawn and may be stacked. */
export const BUFFER_HEIGHT = 20;
export const HEIGHT = VISIBLE_HEIGHT + BUFFER_HEIGHT;

export interface Piece {
  type: PieceType;
  rotation: Rotation;
  /** Position of the piece's bounding box on the board. */
  x: number;
  y: number;
}

export type Cell = PieceType | null;

export class Board {
  /** Rows from top to bottom. */
  private rows: Cell[][] = Array.from({ length: HEIGHT }, emptyRow);

  get(x: number, y: number): Cell {
    return this.rows[y]?.[x] ?? null;
  }

  set(x: number, y: number, cell: Cell): void {
    this.rows[y]![x] = cell;
  }

  /** Walls and floor count as occupied. */
  isOccupied(x: number, y: number): boolean {
    return x < 0 || x >= WIDTH || y < 0 || y >= HEIGHT || this.rows[y]![x] !== null;
  }

  fits({ type, rotation, x, y }: Piece): boolean {
    return SHAPES[type][rotation]!.every(([dx, dy]) => !this.isOccupied(x + dx, y + dy));
  }

  place({ type, rotation, x, y }: Piece): void {
    for (const [dx, dy] of SHAPES[type][rotation]!) this.set(x + dx, y + dy, type);
  }

  /** Removes all full rows and returns how many there were. */
  clearLines(): number {
    const kept = this.rows.filter((row) => row.includes(null));
    const cleared = HEIGHT - kept.length;
    this.rows = [...Array.from({ length: cleared }, emptyRow), ...kept];
    return cleared;
  }

  isEmpty(): boolean {
    return this.rows.every((row) => row.every((cell) => cell === null));
  }
}

function emptyRow(): Cell[] {
  return new Array<Cell>(WIDTH).fill(null);
}
