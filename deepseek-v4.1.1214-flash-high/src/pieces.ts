/**
 * Tetromino definitions, colors and Super Rotation System kick tables.
 */

export const PIECE_TYPES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'] as const;
export type PieceType = (typeof PIECE_TYPES)[number];
export type Rotation = 0 | 1 | 2 | 3;

export interface CellCoord {
  x: number;
  y: number;
}

export const PIECE_COLORS: Record<PieceType, string> = {
  I: '#22d3ee',
  J: '#3b82f6',
  L: '#f97316',
  O: '#facc15',
  S: '#22c55e',
  T: '#a855f7',
  Z: '#ef4444',
};

type Matrix = readonly (readonly number[])[];

/**
 * Spawn orientations in their SRS bounding boxes (3x3 for J/L/O/S/T/Z, 4x4 for I).
 * Rows containing filled cells use 1, empty cells use 0.
 */
const BASE_SHAPES: Record<PieceType, Matrix> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [0, 1, 1],
    [0, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
};

function rotateClockwise(matrix: Matrix): number[][] {
  const n = matrix.length;
  const result: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      result[x][n - 1 - y] = matrix[y][x];
    }
  }
  return result;
}

function buildRotations(base: Matrix): Matrix[] {
  const rotations: Matrix[] = [base];
  for (let i = 1; i < 4; i++) {
    rotations.push(rotateClockwise(rotations[i - 1]));
  }
  return rotations;
}

export const PIECE_ROTATIONS: Record<PieceType, Matrix[]> = Object.fromEntries(
  PIECE_TYPES.map((type) => {
    const base = BASE_SHAPES[type];
    // O has no visible rotation states in SRS; keep the same shape in every state.
    if (type === 'O') {
      return [type, [base, base, base, base]];
    }
    return [type, buildRotations(base)];
  }),
) as Record<PieceType, Matrix[]>;

const KICKS_JLSTZ: Record<string, ReadonlyArray<readonly [number, number]>> = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const KICKS_I: Record<string, ReadonlyArray<readonly [number, number]>> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

const KICKS_O: ReadonlyArray<readonly [number, number]> = [[0, 0]];

/** Returns the SRS wall-kick offsets to try for a rotation transition. */
export function getKicks(
  type: PieceType,
  from: Rotation,
  to: Rotation,
): ReadonlyArray<readonly [number, number]> {
  if (type === 'O') return KICKS_O;
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>${to}`] ?? [[0, 0]];
}

/** Absolute occupied cell coordinates for a piece placement. */
export function getPieceCells(
  type: PieceType,
  rotation: Rotation,
  originX: number,
  originY: number,
): CellCoord[] {
  const matrix = PIECE_ROTATIONS[type][rotation];
  const cells: CellCoord[] = [];
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (matrix[row][col]) {
        cells.push({ x: originX + col, y: originY + row });
      }
    }
  }
  return cells;
}
