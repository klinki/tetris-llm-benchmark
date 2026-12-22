import type { Piece, Point, Rotation, TetrominoType } from './types.js';

export const TETROMINO_TYPES: readonly TetrominoType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

/** Spawn (rotation 0) matrices in SRS bounding boxes. */
export const TETROMINO_SHAPES: Record<TetrominoType, number[][]> = {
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
    [1, 1],
    [1, 1],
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

function rotateMatrix(matrix: number[][]): number[][] {
  const size = matrix.length;
  const result = Array.from({ length: size }, () => Array<number>(size).fill(0));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      result[x][size - 1 - y] = matrix[y][x];
    }
  }
  return result;
}

function matrixToPoints(matrix: number[][]): Point[] {
  const points: Point[] = [];
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix[y].length; x += 1) {
      if (matrix[y][x]) points.push({ x, y });
    }
  }
  return points;
}

/** Square matrices for every rotation state 0, R, 2, L. */
export const ROTATION_MATRICES: Record<TetrominoType, number[][][]> = {} as Record<
  TetrominoType,
  number[][][]
>;

/** Relative block coordinates for every rotation state 0, R, 2, L. */
export const PIECE_CELLS: Record<TetrominoType, Point[][]> = {} as Record<
  TetrominoType,
  Point[][]
>;

for (const type of TETROMINO_TYPES) {
  const matrices: number[][][] = [TETROMINO_SHAPES[type]];
  for (let i = 1; i < 4; i += 1) {
    matrices.push(type === 'O' ? TETROMINO_SHAPES[type] : rotateMatrix(matrices[i - 1]));
  }
  ROTATION_MATRICES[type] = matrices;
  PIECE_CELLS[type] = matrices.map(matrixToPoints);
}

export const SPAWN_POSITIONS: Record<TetrominoType, { x: number; y: number }> = {
  I: { x: 3, y: 0 },
  J: { x: 3, y: 0 },
  L: { x: 3, y: 0 },
  O: { x: 4, y: 0 },
  S: { x: 3, y: 0 },
  T: { x: 3, y: 0 },
  Z: { x: 3, y: 0 },
};

/**
 * SRS wall kick data in screen coordinates (y grows downwards).
 * Tables are indexed by `${fromRotation}>${toRotation}` and contain [dx, dy] pairs.
 */
export const JLSTZ_KICKS: Record<string, ReadonlyArray<readonly [number, number]>> = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

export const I_KICKS: Record<string, ReadonlyArray<readonly [number, number]>> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

const O_KICKS: ReadonlyArray<readonly [number, number]> = [[0, 0]];

export function getWallKicks(
  type: TetrominoType,
  from: Rotation,
  to: Rotation,
): ReadonlyArray<readonly [number, number]> {
  if (type === 'O' || from === to) return O_KICKS;
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? O_KICKS;
}

export function getRelativeCells(type: TetrominoType, rotation: Rotation): readonly Point[] {
  return PIECE_CELLS[type][rotation];
}

export function getCells(piece: Piece): Point[] {
  return getRelativeCells(piece.type, piece.rotation).map((cell) => ({
    x: piece.x + cell.x,
    y: piece.y + cell.y,
  }));
}

export function createPiece(type: TetrominoType): Piece {
  return { type, rotation: 0, ...SPAWN_POSITIONS[type] };
}

export function collides(
  board: ReadonlyArray<ReadonlyArray<unknown>>,
  piece: Piece,
): boolean {
  const width = board[0]?.length ?? 10;
  const height = board.length;
  for (const { x, y } of getCells(piece)) {
    if (x < 0 || x >= width || y >= height) return true;
    if (y >= 0 && board[y][x] !== null && board[y][x] !== undefined) return true;
  }
  return false;
}
