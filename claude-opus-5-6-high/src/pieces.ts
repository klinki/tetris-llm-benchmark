/** Tetromino shapes and Super Rotation System (SRS) data. The y axis points down. */

export const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"] as const;
export type PieceType = (typeof PIECE_TYPES)[number];

/** 0 = spawn, 1 = right, 2 = upside down, 3 = left. */
export type Rotation = 0 | 1 | 2 | 3;
export type RotationDirection = 1 | -1;
export type Point = readonly [x: number, y: number];

/** A piece in the matrix; x and y locate the top-left corner of its bounding box. */
export interface Piece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  readonly x: number;
  readonly y: number;
}

const SPAWN_SHAPES: Record<PieceType, readonly string[]> = {
  I: ["....", "####", "....", "...."],
  O: ["##", "##"],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

function buildRotations(rows: readonly string[]): Point[][] {
  let cells: Point[] = rows.flatMap((row, y) =>
    [...row].flatMap((char, x): Point[] => (char === "#" ? [[x, y]] : [])),
  );
  const rotations = [cells];
  while (rotations.length < 4) {
    cells = cells.map(([x, y]): Point => [rows.length - 1 - y, x]);
    rotations.push(cells);
  }
  return rotations;
}

/** Bounding-box cells of every piece, precomputed for each rotation. */
const SHAPES = Object.fromEntries(
  PIECE_TYPES.map((type) => [type, buildRotations(SPAWN_SHAPES[type])]),
) as Record<PieceType, Point[][]>;

export function shapeOf(type: PieceType, rotation: Rotation = 0): readonly Point[] {
  return SHAPES[type][rotation]!;
}

/** Matrix coordinates of the four cells covered by a piece. */
export function cellsOf({ type, rotation, x, y }: Piece): Point[] {
  return shapeOf(type, rotation).map(([dx, dy]): Point => [x + dx, y + dy]);
}

/** Clockwise wall kicks, indexed by the rotation the piece is turning from. */
const JLSTZ_KICKS: readonly Point[][] = [
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
];
const I_KICKS: readonly Point[][] = [
  [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
];
const O_KICKS: readonly Point[][] = [[[0, 0]], [[0, 0]], [[0, 0]], [[0, 0]]];

export function rotate(rotation: Rotation, direction: RotationDirection): Rotation {
  return ((rotation + direction + 4) % 4) as Rotation;
}

/** Offsets to try, in order, when rotating a piece. */
export function kicksFor(
  type: PieceType,
  from: Rotation,
  direction: RotationDirection,
): readonly Point[] {
  const table = type === "I" ? I_KICKS : type === "O" ? O_KICKS : JLSTZ_KICKS;
  if (direction === 1) return table[from]!;
  // A counterclockwise turn is the exact inverse of the clockwise turn it undoes.
  return table[rotate(from, -1)]!.map(([x, y]): Point => [-x, -y]);
}
