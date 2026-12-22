import type { PieceType } from './constants.js';

// Each shape is defined as 4 rotation states (0, R, 2, L) on a square grid.
const BASE: Record<PieceType, string[]> = {
  I: [
    '....',
    'IIII',
    '....',
    '....',
  ],
  J: [
    'J..',
    'JJJ',
    '...',
  ],
  L: [
    '..L',
    'LLL',
    '...',
  ],
  O: [
    'OO',
    'OO',
  ],
  S: [
    '.SS',
    'SS.',
    '...',
  ],
  T: [
    '.T.',
    'TTT',
    '...',
  ],
  Z: [
    'ZZ.',
    '.ZZ',
    '...',
  ],
};

function rotateGrid(grid: string[]): string[] {
  const n = grid.length;
  const out: string[] = Array.from({ length: n }, () => '');
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      out[x] += grid[n - 1 - y][x];
    }
  }
  return out;
}

export const SHAPES: Record<PieceType, string[][]> = (() => {
  const result = {} as Record<PieceType, string[][]>;
  for (const key of Object.keys(BASE) as PieceType[]) {
    const states = [BASE[key]];
    for (let i = 1; i < 4; i++) states.push(rotateGrid(states[i - 1]));
    result[key] = states;
  }
  return result;
})();

export function cellsOf(type: PieceType, rotation: number): Array<[number, number]> {
  const grid = SHAPES[type][((rotation % 4) + 4) % 4];
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < grid.length; y++) {
    for (let x = 0; x < grid[y].length; x++) {
      if (grid[y][x] !== '.') cells.push([x, y]);
    }
  }
  return cells;
}

type Kick = [number, number];
// SRS offsets: x right, y down (inverted from standard y-up table).
const KICKS_JLSTZ: Record<string, Kick[]> = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const KICKS_I: Record<string, Kick[]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function kicksFor(type: PieceType, from: number, to: number): Kick[] {
  if (type === 'O') return [[0, 0]];
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>${to}`] ?? [[0, 0]];
}
