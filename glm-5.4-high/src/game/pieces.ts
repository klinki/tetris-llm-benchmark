/** Tetromino shapes, rotations and wall kicks (Super Rotation System). */

export const PIECE_TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof PIECE_TYPES)[number];
export type Rotation = 0 | 1 | 2 | 3;

export interface Cell {
  x: number;
  y: number;
}

export interface ActivePiece {
  type: PieceType;
  rotation: Rotation;
  /** Position of the piece's bounding box on the board. */
  x: number;
  y: number;
}

/** Cells of each piece in its spawn state, relative to its bounding box (flat side down). */
const SHAPES: Record<PieceType, readonly Cell[]> = {
  I: [{ x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }, { x: 3, y: 1 }],
  O: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  T: [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  S: [{ x: 1, y: 0 }, { x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }],
  Z: [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  J: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
  L: [{ x: 2, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }, { x: 2, y: 1 }],
};

const BOX_SIZE: Record<PieceType, 3 | 4> = { I: 4, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3 };

/** Rotates a cell 90° clockwise inside a size × size box. */
function rotateClockwise(cell: Cell, size: number): Cell {
  return { x: size - 1 - cell.y, y: cell.x };
}

function buildRotations(type: PieceType): Cell[][] {
  // The O piece is symmetric, so rotating it inside its box would only shift it sideways.
  if (type === 'O') return Array.from({ length: 4 }, () => [...SHAPES.O]);
  const size = BOX_SIZE[type];
  const rotations: Cell[][] = [];
  let cells = [...SHAPES[type]];
  for (let rotation = 0; rotation < 4; rotation++) {
    rotations.push(cells);
    cells = cells.map((cell) => rotateClockwise(cell, size));
  }
  return rotations;
}

const ROTATIONS = Object.fromEntries(PIECE_TYPES.map((type) => [type, buildRotations(type)])) as Record<
  PieceType,
  Cell[][]
>;

/** Cells of a piece relative to its bounding box for the given rotation (0 = spawn, then clockwise). */
export function getCells(type: PieceType, rotation: Rotation): readonly Cell[] {
  return ROTATIONS[type][rotation];
}

/** Offset in Guideline coordinates: x to the right, y upwards. */
export type Kick = readonly [dx: number, dy: number];

// Kick tables from https://tetris.wiki/Super_Rotation_System, keys are "from>to" rotations.
const KICKS_JLSTZ: Record<string, readonly Kick[]> = {
  '0>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '1>0': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '1>2': [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  '2>1': [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  '2>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  '3>2': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '3>0': [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  '0>3': [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const KICKS_I: Record<string, readonly Kick[]> = {
  '0>1': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '1>0': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '1>2': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  '2>1': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '2>3': [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  '3>2': [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  '3>0': [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  '0>3': [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

/** Wall kick candidates to try in order when rotating from one rotation state to another. */
export function getKicks(type: PieceType, from: Rotation, to: Rotation): readonly Kick[] {
  const table = type === 'I' ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>${to}`];
}
