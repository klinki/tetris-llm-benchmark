import type { Coord, PieceType, RotationState } from './types.js';

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/** Official Tetris Guideline colors (one distinct color per tetromino). */
export const PIECE_COLORS: Readonly<Record<PieceType, string>> = {
  I: '#00e5ff', // Cyan
  O: '#ffd600', // Yellow
  T: '#b347ff', // Purple
  S: '#2ee64c', // Green
  Z: '#ff3b4e', // Red
  J: '#2962ff', // Blue
  L: '#ff9100', // Orange
};

/**
 * Super Rotation System (SRS) shapes in screen-space coordinates (+x right, +y down).
 * Index 0 = spawn, 1 = 90° CW (R), 2 = 180° (2), 3 = 90° CCW (L).
 */
export const PIECE_SHAPES: Readonly<Record<PieceType, readonly (readonly Coord[])[]>> = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
};

type KickKey = `${RotationState}>${RotationState}`;

/**
 * SRS wall kick offsets for J, L, S, T, Z tetrominoes (+x right, +y down).
 * Derived from Guideline tables by negating y for screen-space coordinates.
 */
const JLSTZ_KICKS: Readonly<Record<KickKey, readonly Coord[]>> = {
  '0>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '1>0': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '1>2': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '2>1': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '2>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '3>2': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '3>0': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '0>3': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '0>0': [[0, 0]],
  '1>1': [[0, 0]],
  '2>2': [[0, 0]],
  '3>3': [[0, 0]],
  '0>2': [[0, 0]],
  '2>0': [[0, 0]],
  '1>3': [[0, 0]],
  '3>1': [[0, 0]],
};

/**
 * SRS wall kick offsets for the I tetromino (+x right, +y down).
 */
const I_KICKS: Readonly<Record<KickKey, readonly Coord[]>> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '0>0': [[0, 0]],
  '1>1': [[0, 0]],
  '2>2': [[0, 0]],
  '3>3': [[0, 0]],
  '0>2': [[0, 0]],
  '2>0': [[0, 0]],
  '1>3': [[0, 0]],
  '3>1': [[0, 0]],
};

const O_KICKS: readonly Coord[] = [[0, 0]];

export function getShapeCells(type: PieceType, rotation: RotationState): readonly Coord[] {
  return PIECE_SHAPES[type][rotation]!;
}

export function getWallKicks(
  type: PieceType,
  from: RotationState,
  to: RotationState,
): readonly Coord[] {
  if (type === 'O') return O_KICKS;
  const key: KickKey = `${from}>${to}`;
  return type === 'I' ? I_KICKS[key] : JLSTZ_KICKS[key];
}
