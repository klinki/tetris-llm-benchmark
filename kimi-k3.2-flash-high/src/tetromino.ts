import type { PieceType } from './constants.js';

export interface Point {
  x: number;
  y: number;
}

type Matrix = number[][];

function rotateCW(m: Matrix): Matrix {
  const n = m.length;
  return Array.from({ length: n }, (_, r) =>
    Array.from({ length: n }, (_, c) => m[n - 1 - c][r]),
  );
}

function buildStates(base: Matrix): Matrix[] {
  const states: Matrix[] = [base];
  for (let i = 1; i < 4; i++) {
    states.push(rotateCW(states[i - 1]));
  }
  return states;
}

/**
 * Base (spawn / state 0) rotation matrices in standard SRS bounding boxes.
 * All subsequent states (R, 2, L) are exact 90-degree clockwise rotations
 * inside these boxes.
 */
const BASE_SHAPES: Record<PieceType, Matrix> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [0, 1, 1],
    [0, 1, 1],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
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
};

/** rotation: 0 = spawn, 1 = R (clockwise), 2 = 180, 3 = L (counter-clockwise). */
export const SHAPES: Record<PieceType, Matrix[]> = {
  I: buildStates(BASE_SHAPES.I),
  O: buildStates(BASE_SHAPES.O),
  T: buildStates(BASE_SHAPES.T),
  S: buildStates(BASE_SHAPES.S),
  Z: buildStates(BASE_SHAPES.Z),
  J: buildStates(BASE_SHAPES.J),
  L: buildStates(BASE_SHAPES.L),
};

export const SPAWN_X: Record<PieceType, number> = {
  I: 3,
  O: 3,
  T: 3,
  S: 3,
  Z: 3,
  J: 3,
  L: 3,
};

/**
 * Lowest occupied row of every state-0 matrix is row 1, so spawning at y = -1
 * places the bottom row of the piece on the top visible row (row 0) and any
 * upper blocks in the hidden area above the skyline.
 */
export const SPAWN_Y = -1;

/**
 * SRS wall kick tables in standard (x right, y UP) coordinates.
 * When applying to grid coordinates (y down) convert with `ny = y - kick.y`.
 */
export const JLSTZ_KICKS: Record<string, Point[]> = {
  '0>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '1>2': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  '2>1': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  '2>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '3>0': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  '0>3': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
};

export const I_KICKS: Record<string, Point[]> = {
  '0>1': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  '1>0': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  '1>2': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
  '2>1': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  '2>3': [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  '3>2': [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  '3>0': [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  '0>3': [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
};

export function getKicks(type: PieceType, from: number, to: number): Point[] {
  if (type === 'O') return [{ x: 0, y: 0 }];
  const table = type === 'I' ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`];
}

export function getCells(
  type: PieceType,
  rotation: number,
  x: number,
  y: number,
): Point[] {
  const matrix = SHAPES[type][rotation & 3];
  const cells: Point[] = [];
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c]) cells.push({ x: x + c, y: y + r });
    }
  }
  return cells;
}
