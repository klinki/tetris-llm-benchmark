export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

/** 0 = spawn, 1 = right, 2 = upside down, 3 = left. */
export type Rotation = 0 | 1 | 2 | 3;

/** 1 = clockwise, -1 = counterclockwise. */
export type Spin = 1 | -1;

/** An [x, y] pair. */
export type Point = readonly [number, number];

export interface Piece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  /** Board position of the top-left corner of the piece's bounding box. */
  readonly x: number;
  readonly y: number;
}

export const PIECE_TYPES: readonly PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** Occupied cells within the bounding box, for each of the four rotations. */
export const SHAPES: Readonly<Record<PieceType, readonly (readonly Point[])[]>> = {
  I: buildRotations(["....", "####", "....", "...."]),
  O: buildRotations(["##", "##"]),
  T: buildRotations([".#.", "###", "..."]),
  S: buildRotations([".##", "##.", "..."]),
  Z: buildRotations(["##.", ".##", "..."]),
  J: buildRotations(["#..", "###", "..."]),
  L: buildRotations(["..#", "###", "..."]),
};

function buildRotations(shape: readonly string[]): Point[][] {
  const size = shape.length;
  let cells: Point[] = shape.flatMap((row, y) =>
    [...row].flatMap((char, x): Point[] => (char === "#" ? [[x, y]] : [])),
  );
  const rotations = [cells];
  for (let i = 1; i < 4; i++) {
    cells = cells.map(([x, y]): Point => [size - 1 - y, x]);
    rotations.push(cells);
  }
  return rotations;
}

/** Super Rotation System wall kicks as published: y points UP. */
interface Kicks {
  readonly cw: readonly Point[];
  readonly ccw: readonly Point[];
}

/** Indexed by the rotation the piece is turning from. */
const JLSTZ_KICKS: readonly Kicks[] = [
  {
    cw: [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    ccw: [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  },
  {
    cw: [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    ccw: [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  },
  {
    cw: [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    ccw: [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  },
  {
    cw: [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    ccw: [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  },
];

const I_KICKS: readonly Kicks[] = [
  {
    cw: [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    ccw: [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  },
  {
    cw: [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    ccw: [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  },
  {
    cw: [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    ccw: [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  },
  {
    cw: [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    ccw: [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  },
];

const O_KICKS: readonly Point[] = [[0, 0]];

/** Positions to try, in order, when turning a piece. */
export function rotationCandidates(piece: Piece, spin: Spin): Piece[] {
  const rotation = ((piece.rotation + spin + 4) % 4) as Rotation;
  return kicksFor(piece, spin).map(([dx, dy]) => ({
    type: piece.type,
    rotation,
    x: piece.x + dx,
    y: piece.y - dy, // board y points down
  }));
}

function kicksFor({ type, rotation }: Piece, spin: Spin): readonly Point[] {
  if (type === "O") return O_KICKS;
  const kicks = (type === "I" ? I_KICKS : JLSTZ_KICKS)[rotation];
  return spin === 1 ? kicks.cw : kicks.ccw;
}
