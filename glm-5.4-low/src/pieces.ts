import { Piece, PieceType } from './types.js';

export type Point = readonly [number, number];

/** Spawn-state cells for each tetromino inside its bounding box (x right, y down). */
const SHAPES: Record<PieceType, readonly Point[]> = {
  I: [[0, 1], [1, 1], [2, 1], [3, 1]],
  O: [[1, 0], [2, 0], [1, 1], [2, 1]],
  T: [[1, 0], [0, 1], [1, 1], [2, 1]],
  S: [[1, 0], [2, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [1, 1], [2, 1]],
  J: [[0, 0], [0, 1], [1, 1], [2, 1]],
  L: [[2, 0], [0, 1], [1, 1], [2, 1]],
};

const BOX_SIZE: Record<PieceType, number> = {
  I: 4, O: 3, T: 3, S: 3, Z: 3, J: 3, L: 3,
};

export const COLORS: Record<PieceType, string> = {
  I: '#00cfe8',
  O: '#f7d308',
  T: '#b043e8',
  S: '#2fd64b',
  Z: '#ff4b4b',
  J: '#3b6ef5',
  L: '#ff921a',
};

function rotateClockwise([x, y]: Point, size: number): Point {
  return [size - 1 - y, x];
}

/** CELLS[type][rotation] lists the filled cells of the bounding box. */
const CELLS: Record<PieceType, readonly (readonly Point[])[]> = (() => {
  const cells = {} as Record<PieceType, readonly (readonly Point[])[]>;
  for (const type of Object.keys(SHAPES) as PieceType[]) {
    const size = BOX_SIZE[type];
    const states: Point[][] = [SHAPES[type].map((p) => [p[0], p[1]])];
    for (let r = 1; r < 4; r++) {
      states.push(states[r - 1].map((p) => rotateClockwise(p, size)));
    }
    // The O piece is symmetric and never moves when rotated.
    if (type === 'O') {
      for (let r = 1; r < 4; r++) states[r] = states[0];
    }
    cells[type] = states;
  }
  return cells;
})();

export function getCells(type: PieceType, rotation: number): readonly Point[] {
  return CELLS[type][rotation];
}

export function cellsOf(piece: Piece): readonly Point[] {
  return getCells(piece.type, piece.rotation);
}

/**
 * Super Rotation System wall kicks, in Guideline convention:
 * [x, y] with y pointing UP (so apply them as x + kx, y - ky).
 */
const KICKS_JLSTZ: Record<string, readonly Point[]> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: Record<string, readonly Point[]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

export function getKicks(type: PieceType, from: number, to: number): readonly Point[] {
  if (type === 'O') return [[0, 0]];
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>${to}`];
}
