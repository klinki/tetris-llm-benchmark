/**
 * Tetromino shapes, rotation states and Super Rotation System wall kicks.
 *
 * Coordinates are [x, y] cells: x counts columns to the right, y counts rows
 * downwards, matching screen coordinates. Each piece lives in a square
 * bounding box whose top-left corner is the piece's (x, y) position.
 */

/** The seven tetrominoes, named after the letter their spawn shape resembles. */
export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export const PIECE_TYPES: readonly PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** Guideline colours: cyan I, yellow O, purple T, green S, red Z, blue J, orange L. */
export const COLORS: Readonly<Record<PieceType, string>> = {
  I: "#00c8e8",
  O: "#f7d308",
  T: "#b24bf3",
  S: "#2bd42b",
  Z: "#f03a3a",
  J: "#2f5de6",
  L: "#f08c1e",
};

/** A cell position or offset. */
export type Cell = readonly [x: number, y: number];

/** Spawn shapes inside each piece's bounding box; "X" marks a filled cell. */
const SPAWN_SHAPES: Readonly<Record<PieceType, readonly string[]>> = {
  I: ["....", "XXXX", "....", "...."],
  O: ["XX", "XX"],
  T: [".X.", "XXX", "..."],
  S: [".XX", "XX.", "..."],
  Z: ["XX.", ".XX", "..."],
  J: ["X..", "XXX", "..."],
  L: ["..X", "XXX", "..."],
};

/** Side length of a piece's bounding box: 4 for I, 2 for O and 3 for the rest. */
export function boxSize(type: PieceType): number {
  return SPAWN_SHAPES[type].length;
}

/**
 * Cells of every rotation state: CELLS[type][rotation].
 * State 1 is one clockwise turn from spawn (SRS "R"), state 2 two turns and
 * state 3 one counter-clockwise turn (SRS "L").
 */
export const CELLS: Readonly<Record<PieceType, readonly (readonly Cell[])[]>> = {
  I: rotations("I"),
  O: rotations("O"),
  T: rotations("T"),
  S: rotations("S"),
  Z: rotations("Z"),
  J: rotations("J"),
  L: rotations("L"),
};

function rotations(type: PieceType): readonly (readonly Cell[])[] {
  const rows = SPAWN_SHAPES[type];
  const size = rows.length;
  const spawn: Cell[] = [];
  rows.forEach((row, y) => {
    [...row].forEach((char, x) => {
      if (char === "X") spawn.push([x, y]);
    });
  });

  // Rotating a box clockwise sends cell (x, y) to (size - 1 - y, x).
  const states: Cell[][] = [spawn];
  for (let turn = 1; turn < 4; turn++) {
    states[turn] = states[turn - 1].map(([x, y]): Cell => [size - 1 - y, x]);
  }
  return states;
}

/** A tetromino at a position on the playfield. */
export interface Piece {
  readonly type: PieceType;
  /** Rotation state, 0 to 3 (see CELLS). */
  rotation: number;
  /** Column of the bounding box's left edge. */
  x: number;
  /** Row of the bounding box's top edge. */
  y: number;
}

/** A new piece in its spawn orientation. */
export function createPiece(type: PieceType, x: number, y: number): Piece {
  return { type, rotation: 0, x, y };
}

/** The playfield cells a piece covers. */
export function pieceCells(piece: Piece): Cell[] {
  return CELLS[piece.type][piece.rotation].map(([x, y]): Cell => [piece.x + x, piece.y + y]);
}

/** Wall kick tests in SRS order, indexed by the rotation state the piece starts in. */
type KickTable = ReadonlyArray<readonly Cell[]>;

const NO_KICKS: readonly Cell[] = [[0, 0]];

// Guideline kick data uses a y axis that points up; here y points down, so
// the Guideline's y values are negated.
const JLSTZ_KICKS: readonly [clockwise: KickTable, counterClockwise: KickTable] = [
  [
    [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], // spawn -> R
    [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], // R -> 2
    [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], // 2 -> L
    [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // L -> spawn
  ],
  [
    [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], // spawn -> L
    [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], // R -> spawn
    [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], // 2 -> R
    [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // L -> 2
  ],
];

const I_KICKS: readonly [clockwise: KickTable, counterClockwise: KickTable] = [
  [
    [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]], // spawn -> R
    [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]], // R -> 2
    [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]], // 2 -> L
    [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]], // L -> spawn
  ],
  [
    [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]], // spawn -> L
    [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]], // R -> spawn
    [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]], // 2 -> R
    [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]], // L -> 2
  ],
];

/**
 * The offsets to try, in order, when rotating a piece. The first offset that
 * leaves the piece in a free position is applied. The O piece never kicks.
 */
export function wallKicks(type: PieceType, clockwise: boolean, from: number): readonly Cell[] {
  if (type === "O") return NO_KICKS;
  return (type === "I" ? I_KICKS : JLSTZ_KICKS)[clockwise ? 0 : 1][from];
}
