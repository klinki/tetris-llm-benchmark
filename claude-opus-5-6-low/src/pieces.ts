/** Tetromino shapes and Super Rotation System data. The y axis points down. */

export type PieceType = 'I' | 'J' | 'L' | 'O' | 'S' | 'T' | 'Z';
/** 0 = spawn, 1 = right, 2 = upside down, 3 = left. */
export type Rotation = 0 | 1 | 2 | 3;
export type RotationDirection = 1 | -1;
export type Point = readonly [x: number, y: number];

export interface Piece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  /** Position of the top left corner of the piece's bounding box. */
  readonly x: number;
  readonly y: number;
}

export const PIECE_TYPES: readonly PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export const COLORS: Readonly<Record<PieceType, string>> = {
  I: '#22d3ee',
  J: '#3b6cf6',
  L: '#fb923c',
  O: '#facc15',
  S: '#4ade80',
  T: '#a855f7',
  Z: '#ef4444',
};

const SPAWN_SHAPES: Readonly<Record<PieceType, { size: number; cells: readonly Point[] }>> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
  O: { size: 4, cells: [[1, 0], [2, 0], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
};

function allRotations(type: PieceType): readonly (readonly Point[])[] {
  const { size, cells } = SPAWN_SHAPES[type];
  const rotations = [cells];
  for (let i = 1; i < 4; i++) {
    const previous = rotations[i - 1];
    // The O piece never changes when rotated.
    rotations.push(type === 'O' ? cells : previous.map(([x, y]): Point => [size - 1 - y, x]));
  }
  return rotations;
}

const SHAPES = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, allRotations(type)]),
) as Record<PieceType, readonly (readonly Point[])[]>;

/** Cells of a piece relative to its bounding box. */
export function shapeOf(type: PieceType, rotation: Rotation = 0): readonly Point[] {
  return SHAPES[type][rotation];
}

/**
 * Wall kicks for clockwise rotations, indexed by the starting rotation.
 * Counterclockwise kicks are the negated kicks of the opposite clockwise turn.
 */
const KICKS: readonly (readonly Point[])[] = [
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
];

const I_KICKS: readonly (readonly Point[])[] = [
  [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
];

/** Positions to try, in order, when rotating a piece. */
export function rotationCandidates(piece: Piece, direction: RotationDirection): Piece[] {
  const rotation = ((piece.rotation + direction + 4) % 4) as Rotation;
  const kicks = piece.type === 'I' ? I_KICKS : KICKS;
  const clockwiseFrom = direction === 1 ? piece.rotation : rotation;
  return kicks[clockwiseFrom].map(([dx, dy]) => ({
    type: piece.type,
    rotation,
    x: piece.x + dx * direction,
    y: piece.y + dy * direction,
  }));
}
