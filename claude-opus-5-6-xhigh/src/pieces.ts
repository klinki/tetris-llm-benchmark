/**
 * Tetromino shapes and Super Rotation System data.
 *
 * Coordinates are y-up everywhere in the game logic: row 0 is the bottom row.
 */

export const PIECE_TYPES = ["I", "J", "L", "O", "S", "T", "Z"] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

/** 0 = spawn, 1 = clockwise (R), 2 = upside down, 3 = counterclockwise (L). */
export type Rotation = 0 | 1 | 2 | 3;
export type RotationDirection = 1 | -1;
export type Vector = readonly [x: number, y: number];

/** A piece on the board; x and y locate the bottom-left corner of its bounding box. */
export interface Piece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  readonly x: number;
  readonly y: number;
}

/** Occupied cells inside the bounding box, indexed by rotation. */
const SHAPES: Record<PieceType, readonly (readonly Vector[])[]> = {
  I: rotationsOf("....", "####", "....", "...."),
  J: rotationsOf("#..", "###", "..."),
  L: rotationsOf("..#", "###", "..."),
  O: rotationsOf("##", "##"),
  S: rotationsOf(".##", "##.", "..."),
  T: rotationsOf(".#.", "###", "..."),
  Z: rotationsOf("##.", ".##", "..."),
};

/** Derives all four rotations from the spawn shape, given as rows from top to bottom. */
function rotationsOf(...shape: string[]): Vector[][] {
  const size = shape.length;
  const spawn: Vector[] = [];
  shape.forEach((line, row) => {
    [...line].forEach((char, x) => {
      if (char === "#") spawn.push([x, size - 1 - row]);
    });
  });

  const rotations = [spawn];
  for (let i = 1; i < 4; i++) {
    rotations.push(rotations[i - 1].map(([x, y]): Vector => [y, size - 1 - x]));
  }
  return rotations;
}

/** Bounding box position that puts a new piece on rows 21-22, centered and rounded left. */
const SPAWN_POSITIONS: Record<PieceType, Vector> = {
  I: [3, 18],
  J: [3, 19],
  L: [3, 19],
  O: [4, 20],
  S: [3, 19],
  T: [3, 19],
  Z: [3, 19],
};

/**
 * Wall kick tests for clockwise rotations, indexed by the starting rotation.
 * A counterclockwise rotation uses the negated tests of the opposite transition.
 */
const KICKS_JLSTZ: readonly (readonly Vector[])[] = [
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // 0 -> R
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], // R -> 2
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], // 2 -> L
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], // L -> 0
];

const KICKS_I: readonly (readonly Vector[])[] = [
  [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], // 0 -> R
  [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], // R -> 2
  [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], // 2 -> L
  [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], // L -> 0
];

const NO_KICKS: readonly Vector[] = [[0, 0]];

export function rotated(rotation: Rotation, direction: RotationDirection): Rotation {
  return ((rotation + direction + 4) % 4) as Rotation;
}

/** Offsets to try, in order, when rotating a piece. */
export function kickTests(
  type: PieceType,
  from: Rotation,
  direction: RotationDirection,
): readonly Vector[] {
  if (type === "O") return NO_KICKS;
  const table = type === "I" ? KICKS_I : KICKS_JLSTZ;
  if (direction === 1) return table[from];
  return table[rotated(from, -1)].map(([x, y]): Vector => [-x, -y]);
}

export function spawnPiece(type: PieceType): Piece {
  const [x, y] = SPAWN_POSITIONS[type];
  return { type, rotation: 0, x, y };
}

export function shapeCells(type: PieceType, rotation: Rotation = 0): readonly Vector[] {
  return SHAPES[type][rotation];
}

/** Board cells covered by a piece. */
export function pieceCells(piece: Piece): Vector[] {
  return shapeCells(piece.type, piece.rotation).map(([x, y]): Vector => [piece.x + x, piece.y + y]);
}
