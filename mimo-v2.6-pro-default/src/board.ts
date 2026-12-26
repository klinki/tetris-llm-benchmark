// Pure board operations: collision, merging, line clears and T-spin detection.

import { COLS, ROWS } from './constants.js';
import { CellCoord, PieceType, Rotation, cellsOf } from './pieces.js';

export type Cell = PieceType | null;
export type Grid = Cell[][];
export type TSpin = 'none' | 'mini' | 'full';

export function createGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
}

/** True when the cells at (x, y) overlap the walls, floor or locked stack. */
export function collides(grid: Grid, cells: CellCoord[], x: number, y: number): boolean {
  for (const [cx, cy] of cells) {
    const bx = x + cx;
    const by = y + cy;
    if (bx < 0 || bx >= COLS || by >= ROWS) return true;
    if (by >= 0 && grid[by][bx] !== null) return true;
  }
  return false;
}

export function collidesAt(grid: Grid, type: PieceType, rotation: Rotation, x: number, y: number): boolean {
  return collides(grid, cellsOf(type, rotation), x, y);
}

export function merge(grid: Grid, cells: CellCoord[], x: number, y: number, type: PieceType): void {
  for (const [cx, cy] of cells) {
    const bx = x + cx;
    const by = y + cy;
    if (bx >= 0 && bx < COLS && by >= 0 && by < ROWS) grid[by][bx] = type;
  }
}

/** Row indexes of every completely filled row. */
export function fullRows(grid: Grid): number[] {
  const rows: number[] = [];
  for (let y = 0; y < ROWS; y++) {
    if (grid[y].every((cell) => cell !== null)) rows.push(y);
  }
  return rows;
}

export function clearRows(grid: Grid, rows: number[]): void {
  for (const y of rows) {
    grid.splice(y, 1);
    grid.unshift(Array<Cell>(COLS).fill(null));
  }
}

// T-spin three-corner rule. Corners of the T's 3x3 box around its center.
const CORNERS: CellCoord[] = [[0, 0], [2, 0], [0, 2], [2, 2]];
// The two corners on the side the T is pointing at, per rotation state.
const FRONT_CORNERS: Record<Rotation, CellCoord[]> = {
  0: [[0, 0], [2, 0]],
  1: [[2, 0], [2, 2]],
  2: [[0, 2], [2, 2]],
  3: [[0, 0], [0, 2]],
};

export function detectTSpin(
  grid: Grid,
  type: PieceType,
  rotation: Rotation,
  x: number,
  y: number,
  rotated: boolean,
): TSpin {
  if (type !== 'T' || !rotated) return 'none';
  const filled = ([cx, cy]: CellCoord): boolean => {
    const bx = x + cx;
    const by = y + cy;
    if (bx < 0 || bx >= COLS || by >= ROWS) return true;
    return by >= 0 && grid[by][bx] !== null;
  };
  let count = 0;
  for (const corner of CORNERS) if (filled(corner)) count++;
  if (count < 3) return 'none';
  return FRONT_CORNERS[rotation].every(filled) ? 'full' : 'mini';
}
