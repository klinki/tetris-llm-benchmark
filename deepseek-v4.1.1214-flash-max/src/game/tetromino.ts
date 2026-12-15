export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
export type Rotation = 0 | 1 | 2 | 3;

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

/** Guideline standard colours: every shape has its own distinct colour. */
export const PIECE_COLORS: Record<PieceType, string> = {
  I: '#22d3ee',
  J: '#3b82f6',
  L: '#f59e0b',
  O: '#facc15',
  S: '#22c55e',
  T: '#a855f7',
  Z: '#ef4444',
};

export type Cell = readonly [x: number, y: number];
export type Shape = readonly Cell[];

interface SpawnPosition {
  x: number;
  y: number;
}

// SRS spawn matrices. JLSTZ use a 3x3 box, I uses a 4x4 box and O uses 2x2.
// Rows increase downwards; cells sit in the top rows so pieces spawn visible.
const SPAWN_MATRICES: Record<PieceType, number[][]> = {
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

// Matrix origin positions that put every spawn shape in columns 4-6
// (0-indexed 3-5; I spans 3-6, O spans 4-5) at the top of the visible playfield.
export const SPAWN_POSITIONS: Record<PieceType, SpawnPosition> = {
  I: { x: 3, y: -1 },
  J: { x: 3, y: 0 },
  L: { x: 3, y: 0 },
  O: { x: 4, y: 0 },
  S: { x: 3, y: 0 },
  T: { x: 3, y: 0 },
  Z: { x: 3, y: 0 },
};

// Kick tables follow the standard Super Rotation System convention where
// positive y points up. They are converted to screen coordinates (y down)
// below so the engine can apply them directly.
type KickTable = Record<string, readonly (readonly [number, number])[]>;

const JLSTZ_KICKS_Y_UP: KickTable = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS_Y_UP: KickTable = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

function toScreenKicks(table: KickTable): KickTable {
  const result: KickTable = {};
  for (const [key, kicks] of Object.entries(table)) {
    result[key] = kicks.map(([x, yUp]) => [x, -yUp] as const);
  }
  return result;
}

const JLSTZ_KICKS = toScreenKicks(JLSTZ_KICKS_Y_UP);
const I_KICKS = toScreenKicks(I_KICKS_Y_UP);

const O_KICKS: readonly (readonly [number, number])[] = [[0, 0]];

export function getWallKicks(
  type: PieceType,
  from: Rotation,
  to: Rotation,
): readonly (readonly [number, number])[] {
  if (type === 'O') return O_KICKS;
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? O_KICKS;
}

function rotateMatrixCW(matrix: number[][]): number[][] {
  const n = matrix.length;
  const result: number[][] = Array.from({ length: n }, () => Array<number>(n).fill(0));
  for (let row = 0; row < n; row++) {
    for (let col = 0; col < n; col++) {
      result[col][n - 1 - row] = matrix[row][col];
    }
  }
  return result;
}

function matrixToCells(matrix: number[][]): Shape {
  const cells: Cell[] = [];
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (matrix[row][col] !== 0) cells.push([col, row] as const);
    }
  }
  return cells;
}

function buildShapes(): Record<PieceType, readonly Shape[]> {
  const shapes = {} as Record<PieceType, readonly Shape[]>;
  for (const type of PIECE_TYPES) {
    const states: Shape[] = [];
    let matrix = SPAWN_MATRICES[type];
    for (let rotation = 0; rotation < 4; rotation++) {
      states.push(matrixToCells(matrix));
      matrix = type === 'O' ? SPAWN_MATRICES[type] : rotateMatrixCW(matrix);
    }
    shapes[type] = states;
  }
  return shapes;
}

/** Filled cell offsets [x, y] for every piece and rotation state. */
export const SHAPES: Record<PieceType, readonly Shape[]> = buildShapes();

export interface PieceState {
  type: PieceType;
  rotation: Rotation;
  /** Column of the shape matrix's left edge. */
  x: number;
  /** Row of the shape matrix's top edge (may be negative near the ceiling). */
  y: number;
}
