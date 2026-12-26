/**
 * Tetromino definitions and Super Rotation System (SRS) data.
 *
 * Rotation states are numbered 0 = spawn, 1 = clockwise (R),
 * 2 = 180 degrees, 3 = counter-clockwise (L). Successive states are
 * produced by rotating the spawn matrix clockwise inside its bounding
 * box (3x3 for J/L/S/T/Z, 4x4 for I/O), which is the SRS basic rotation.
 *
 * Wall-kick tables are the published Guideline SRS tables, written as
 * (x, y) translations with positive x to the right and positive y up
 * (the wiki convention). The engine converts y to screen coordinates.
 */

export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

/** A cell inside a piece's bounding box: [column, row]. */
export type Cell = readonly [number, number];

export const PIECE_TYPES: readonly PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** Guideline colours: I light blue, J blue, L orange, O yellow, S green, Z red, T purple. */
export const PIECE_COLORS: Record<PieceType, string> = {
  I: "#22d3ee",
  J: "#3b82f6",
  L: "#fb923c",
  O: "#facc15",
  S: "#4ade80",
  Z: "#f87171",
  T: "#c084fc",
};

/** Spawn orientation of every tetromino (flat side down). */
const SPAWN_SHAPES: Record<PieceType, readonly string[]> = {
  I: ["....", "####", "....", "...."],
  O: ["....", ".##.", ".##.", "...."],
  T: [".#.", "###", "..."],
  S: [".##", "##.", "..."],
  Z: ["##.", ".##", "..."],
  J: ["#..", "###", "..."],
  L: ["..#", "###", "..."],
};

function cellsOf(rows: readonly string[]): Cell[] {
  const cells: Cell[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "#") cells.push([x, y]);
    }
  });
  return cells;
}

/** Rotate a set of cells 90 degrees clockwise inside an n x n box. */
function rotateClockwise(cells: readonly Cell[], size: number): Cell[] {
  return cells.map(([x, y]) => [size - 1 - y, x] as Cell);
}

export interface PieceDef {
  /** Bounding-box size (3 or 4). */
  size: number;
  color: string;
  /** CELLS[rotation] gives the occupied bounding-box cells. */
  cells: readonly (readonly Cell[])[];
}

function buildPiece(type: PieceType): PieceDef {
  const rows = SPAWN_SHAPES[type];
  const size = rows.length;
  const rotations: (readonly Cell[])[] = [];
  let cells: readonly Cell[] = cellsOf(rows);
  for (let r = 0; r < 4; r++) {
    rotations.push(cells);
    cells = rotateClockwise(cells, size);
  }
  return { size, color: PIECE_COLORS[type], cells: rotations };
}

export const PIECES: Record<PieceType, PieceDef> = {
  I: buildPiece("I"),
  O: buildPiece("O"),
  T: buildPiece("T"),
  S: buildPiece("S"),
  Z: buildPiece("Z"),
  J: buildPiece("J"),
  L: buildPiece("L"),
};

/** Occupied bounding-box cells for a piece in a rotation state (0-3). */
export function getPieceCells(type: PieceType, rotation: number): readonly Cell[] {
  return PIECES[type].cells[((rotation % 4) + 4) % 4];
}

/** Convenience alias matching the name used by many Tetris references. */
export const SHAPES: Record<PieceType, readonly (readonly Cell[])[]> = {
  I: PIECES.I.cells,
  O: PIECES.O.cells,
  T: PIECES.T.cells,
  S: PIECES.S.cells,
  Z: PIECES.Z.cells,
  J: PIECES.J.cells,
  L: PIECES.L.cells,
};

/**
 * SRS wall kicks. Keys are "from>to" rotation transitions using
 * 0 = spawn, 1 = R, 2 = 180, 3 = L. Values are [dx, dy] with positive
 * dy meaning *up* (Guideline convention); convert with screen dy = -dy.
 */
const JLSTZ_KICKS: Record<string, readonly (readonly [number, number])[]> = {
  "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: Record<string, readonly (readonly [number, number])[]> = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

const O_KICKS: readonly (readonly [number, number])[] = [[0, 0]];

/** Kick tests (in order) for rotating `type` from state `from` to state `to`. */
export function getWallKicks(
  type: PieceType,
  from: number,
  to: number,
): readonly (readonly [number, number])[] {
  if (type === "O") return O_KICKS;
  const table = type === "I" ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? O_KICKS;
}

/** One shuffled bag containing each of the seven tetrominoes exactly once. */
export function createBag(rng: () => number): PieceType[] {
  const bag: PieceType[] = [...PIECE_TYPES];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

/** Small deterministic PRNG (mulberry32) used when a seed is supplied. */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
