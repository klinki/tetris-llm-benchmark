export type PieceType = "I" | "J" | "L" | "O" | "S" | "T" | "Z";

export const PIECE_TYPES: readonly PieceType[] = ["I", "J", "L", "O", "S", "T", "Z"];

export interface Cell {
  readonly x: number;
  readonly y: number;
}

/** 0 = spawn, 1 = clockwise, 2 = 180°, 3 = counter-clockwise. */
export type Rotation = 0 | 1 | 2 | 3;

export interface Piece {
  readonly type: PieceType;
  readonly rotation: Rotation;
  readonly x: number;
  readonly y: number;
}

export const COLORS: Record<PieceType, string> = {
  I: "#22b8cf",
  J: "#4c6ef5",
  L: "#f08c2e",
  O: "#f2c94c",
  S: "#40c057",
  T: "#ae3ec9",
  Z: "#e03131",
};

/**
 * Tetromino shapes in their SRS bounding boxes, one matrix per rotation state.
 * Rotation 0 is the spawn orientation.
 */
const SHAPES: Record<PieceType, readonly (readonly string[])[]> = {
  I: [
    ["....", "XXXX", "....", "...."],
    ["..X.", "..X.", "..X.", "..X."],
    ["....", "....", "XXXX", "...."],
    [".X..", ".X..", ".X..", ".X.."],
  ],
  J: [
    ["X..", "XXX", "..."],
    [".XX", ".X.", ".X."],
    ["...", "XXX", "..X"],
    [".X.", ".X.", "XX."],
  ],
  L: [
    ["..X", "XXX", "..."],
    [".X.", ".X.", ".XX"],
    ["...", "XXX", "X.."],
    ["XX.", ".X.", ".X."],
  ],
  O: [
    ["XX", "XX"],
    ["XX", "XX"],
    ["XX", "XX"],
    ["XX", "XX"],
  ],
  S: [
    [".XX", "XX.", "..."],
    [".X.", ".XX", "..X"],
    ["...", ".XX", "XX."],
    ["X..", "XX.", ".X."],
  ],
  T: [
    [".X.", "XXX", "..."],
    [".X.", ".XX", ".X."],
    ["...", "XXX", ".X."],
    [".X.", "XX.", ".X."],
  ],
  Z: [
    ["XX.", ".XX", "..."],
    ["..X", ".XX", ".X."],
    ["...", "XX.", ".XX"],
    [".X.", "XX.", "X.."],
  ],
};

function toCells(matrix: readonly string[]): readonly Cell[] {
  const cells: Cell[] = [];
  matrix.forEach((row, y) => {
    for (let x = 0; x < row.length; x += 1) {
      if (row[x] === "X") cells.push({ x, y });
    }
  });
  return cells;
}

/** Occupied cells of every piece in every rotation, relative to the bounding box origin. */
export const ROTATIONS: Record<PieceType, readonly (readonly Cell[])[]> = {
  I: SHAPES.I.map(toCells),
  J: SHAPES.J.map(toCells),
  L: SHAPES.L.map(toCells),
  O: SHAPES.O.map(toCells),
  S: SHAPES.S.map(toCells),
  T: SHAPES.T.map(toCells),
  Z: SHAPES.Z.map(toCells),
};

export interface KickOffset {
  readonly x: number;
  readonly y: number;
}

/**
 * SRS wall kicks, in Guideline coordinates (positive y points up).
 * Keys are "from>to" rotation states.
 */
const KICKS_JLSTZ: Record<string, readonly KickOffset[]> = {
  "0>1": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  "1>0": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  "1>2": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: -1 }, { x: 0, y: 2 }, { x: 1, y: 2 }],
  "2>1": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: 1 }, { x: 0, y: -2 }, { x: -1, y: -2 }],
  "2>3": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
  "3>2": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  "3>0": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: -1, y: -1 }, { x: 0, y: 2 }, { x: -1, y: 2 }],
  "0>3": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: -2 }, { x: 1, y: -2 }],
};

const KICKS_I: Record<string, readonly KickOffset[]> = {
  "0>1": [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  "1>0": [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  "1>2": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
  "2>1": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  "2>3": [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 1 }, { x: -1, y: -2 }],
  "3>2": [{ x: 0, y: 0 }, { x: -2, y: 0 }, { x: 1, y: 0 }, { x: -2, y: -1 }, { x: 1, y: 2 }],
  "3>0": [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: -2, y: 0 }, { x: 1, y: -2 }, { x: -2, y: 1 }],
  "0>3": [{ x: 0, y: 0 }, { x: -1, y: 0 }, { x: 2, y: 0 }, { x: -1, y: 2 }, { x: 2, y: -1 }],
};

const NO_KICK: readonly KickOffset[] = [{ x: 0, y: 0 }];

export function kicksFor(type: PieceType, from: Rotation, to: Rotation): readonly KickOffset[] {
  if (type === "O") return NO_KICK;
  const table = type === "I" ? KICKS_I : KICKS_JLSTZ;
  return table[`${from}>${to}`] ?? NO_KICK;
}

/** Absolute board cells occupied by a piece. */
export function pieceCells(piece: Piece): readonly Cell[] {
  return ROTATIONS[piece.type][piece.rotation].map((cell) => ({
    x: piece.x + cell.x,
    y: piece.y + cell.y,
  }));
}

/** Creates a piece at the Guideline spawn position: centered, in the hidden buffer. */
export function spawnPiece(type: PieceType, columns: number, hiddenRows: number): Piece {
  const cells = ROTATIONS[type][0];
  const width = Math.max(...cells.map((cell) => cell.x)) + 1;
  const lowest = Math.max(...cells.map((cell) => cell.y));
  return {
    type,
    rotation: 0,
    x: Math.floor((columns - width) / 2),
    y: hiddenRows - 1 - lowest,
  };
}
