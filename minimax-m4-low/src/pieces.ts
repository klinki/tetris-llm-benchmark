/**
 * Tetromino definitions and the Super Rotation System (SRS) kick tables.
 *
 * Every piece lives in a square bounding box. Rotating a piece simply rotates
 * that box, which reproduces the four SRS orientations. Coordinates are
 * `[x, y]` with `y` growing downwards (screen space).
 */

export type PieceType = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';

/** 0 = spawn (north), 1 = east, 2 = south, 3 = west. */
export type Rotation = 0 | 1 | 2 | 3;

export const PIECE_TYPES: readonly PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/** Board cells store 0 for empty, otherwise the piece index + 1. */
export const pieceToCode = (type: PieceType): number => PIECE_TYPES.indexOf(type) + 1;
export const codeToPiece = (code: number): PieceType => PIECE_TYPES[code - 1];

/** Guideline colours, one per piece type. */
export const COLORS: Record<PieceType, string> = {
  I: '#00d0d0',
  O: '#f0c000',
  T: '#a040f0',
  S: '#40d040',
  Z: '#f04040',
  J: '#4050f0',
  L: '#f0a040',
};

interface Shape {
  /** Size of the square bounding box. */
  size: number;
  /** Cells of the spawn (north) orientation. */
  cells: ReadonlyArray<readonly [number, number]>;
}

const SHAPES: Record<PieceType, Shape> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { size: 2, cells: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};

/** Column of the bounding box's left edge at spawn (centred on the board). */
export const SPAWN_X: Record<PieceType, number> = {
  I: 3,
  O: 4,
  T: 3,
  S: 3,
  Z: 3,
  J: 3,
  L: 3,
};

/** Cells occupied by `type` in orientation `rotation`, relative to its box. */
export function cellsFor(type: PieceType, rotation: Rotation): Array<[number, number]> {
  const { size, cells } = SHAPES[type];
  let current = cells.map(([x, y]) => [x, y] as [number, number]);
  for (let i = 0; i < rotation; i++) {
    // Clockwise quarter turn inside the bounding box.
    current = current.map(([x, y]) => [size - 1 - y, x]);
  }
  return current;
}

/** Bounding box size of a piece type. */
export const boxSize = (type: PieceType): number => SHAPES[type].size;

type Kick = readonly [number, number];

/**
 * SRS wall kick offsets, keyed by `<from><to>` rotation. The published tables
 * use y-up coordinates, so the y values are negated here for screen space.
 */
const KICKS_JLSTZ: Record<string, readonly Kick[]> = {
  '01': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '10': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '12': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '21': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '23': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '32': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '30': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '03': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
};

const KICKS_I: Record<string, readonly Kick[]> = {
  '01': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '10': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '12': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  '21': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '23': [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  '32': [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  '30': [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  '03': [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

/** The kick tests to try when rotating `type` from `from` to `to`. */
export function kicksFor(type: PieceType, from: Rotation, to: Rotation): readonly Kick[] {
  if (type === 'O') return [[0, 0]];
  const key = `${from}${to}`;
  return (type === 'I' ? KICKS_I : KICKS_JLSTZ)[key] ?? [[0, 0]];
}

/** Rotates a piece orientation clockwise / counter-clockwise. */
export const rotateClockwise = (rotation: Rotation): Rotation => ((rotation + 1) % 4) as Rotation;
export const rotateCounterClockwise = (rotation: Rotation): Rotation =>
  ((rotation + 3) % 4) as Rotation;
