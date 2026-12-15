export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';

export type Rotation = 0 | 1 | 2 | 3;

export type Cells = ReadonlyArray<readonly [number, number]>;

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const COLORS: Record<PieceType, string> = {
  I: '#22d3ee',
  J: '#3b82f6',
  L: '#f97316',
  O: '#facc15',
  S: '#22c55e',
  T: '#a855f7',
  Z: '#ef4444',
};

const BASE_MATRICES: Record<PieceType, string[]> = {
  I: ['....', 'IIII', '....', '....'],
  J: ['J..', 'JJJ', '...'],
  L: ['..L', 'LLL', '...'],
  O: ['OO', 'OO'],
  S: ['.SS', 'SS.', '...'],
  T: ['.T.', 'TTT', '...'],
  Z: ['ZZ.', '.ZZ', '...'],
};

function rotateClockwise(matrix: string[]): string[] {
  const size = matrix.length;
  const rotated: string[] = new Array(size).fill('');
  for (let y = 0; y < size; y++) {
    let row = '';
    for (let x = 0; x < size; x++) {
      row += matrix[size - 1 - x][y];
    }
    rotated[y] = row;
  }
  return rotated;
}

function toCells(matrix: string[]): Cells {
  const cells: Array<readonly [number, number]> = [];
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      if (matrix[y][x] !== '.' && matrix[y][x] !== ' ') {
        cells.push([x, y]);
      }
    }
  }
  return cells;
}

function buildRotations(type: PieceType): readonly [Cells, Cells, Cells, Cells] {
  const rotations: string[][] = [BASE_MATRICES[type]];
  for (let i = 1; i < 4; i++) {
    rotations.push(rotateClockwise(rotations[i - 1]));
  }
  return [
    toCells(rotations[0]),
    toCells(rotations[1]),
    toCells(rotations[2]),
    toCells(rotations[3]),
  ];
}

/** Cell offsets for each piece in each of its four rotation states. */
export const ROTATIONS: Record<PieceType, readonly [Cells, Cells, Cells, Cells]> = {
  I: buildRotations('I'),
  J: buildRotations('J'),
  L: buildRotations('L'),
  O: buildRotations('O'),
  S: buildRotations('S'),
  T: buildRotations('T'),
  Z: buildRotations('Z'),
};

export function matrixSize(type: PieceType): number {
  return BASE_MATRICES[type].length;
}

type Kick = readonly [number, number];

/**
 * Super Rotation System wall-kick tables.
 * Offsets use Guideline coordinates: x grows right, y grows UP.
 */
const JLSTZ_KICKS: Record<string, readonly Kick[]> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: Record<string, readonly Kick[]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

const NO_KICKS: readonly Kick[] = [[0, 0]];

export function getKicks(type: PieceType, from: Rotation, to: Rotation): readonly Kick[] {
  if (type === 'O') return NO_KICKS;
  const key = `${from}>${to}`;
  return (type === 'I' ? I_KICKS : JLSTZ_KICKS)[key] ?? NO_KICKS;
}
