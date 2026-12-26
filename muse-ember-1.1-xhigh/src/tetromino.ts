/**
 * Tetromino definitions, Super Rotation System (SRS) matrices and kicks.
 *
 * Rotation states are numbered clockwise from spawn orientation:
 *   0 = spawn, 1 = clockwise, 2 = 180 degrees, 3 = counter-clockwise.
 *
 * Kick tables are copied in SRS (x right, y up) coordinates from the
 * Tetris Guideline wiki. Conversion to board coordinates (y down)
 * happens in game.ts by negating the y component.
 */

export type PieceType = "I" | "O" | "T" | "S" | "Z" | "J" | "L";

export const PIECE_TYPES: readonly PieceType[] = ["I", "O", "T", "S", "Z", "J", "L"];

/** Guideline colours, one distinct colour per shape. */
export const PIECE_COLORS: Record<PieceType, string> = {
  I: "#00d8e6", // cyan
  O: "#f5d90a", // yellow
  T: "#b04ae0", // purple
  S: "#3ddc3d", // green
  Z: "#f0383a", // red
  J: "#3a6df0", // blue
  L: "#f58a1f", // orange
};

/** Spawn-orientation matrices (1 = filled). */
const BASE_MATRICES: Record<PieceType, number[][]> = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

export type Matrix = number[][];

function rotateMatrixClockwise(matrix: Matrix): Matrix {
  const size = matrix.length;
  const result: Matrix = Array.from({ length: size }, () => Array<number>(size).fill(0));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      result[x][size - 1 - y] = matrix[y][x];
    }
  }
  return result;
}

/** All four SRS rotation matrices for a piece, indexed by rotation state. */
function buildRotations(type: PieceType): Matrix[] {
  const rotations: Matrix[] = [BASE_MATRICES[type].map((row) => [...row])];
  if (type === "O") {
    // The O piece does not rotate.
    return [rotations[0], rotations[0], rotations[0], rotations[0]];
  }
  for (let i = 1; i < 4; i++) {
    rotations.push(rotateMatrixClockwise(rotations[i - 1]));
  }
  return rotations;
}

const ROTATIONS: Record<PieceType, Matrix[]> = {
  I: buildRotations("I"),
  O: buildRotations("O"),
  T: buildRotations("T"),
  S: buildRotations("S"),
  Z: buildRotations("Z"),
  J: buildRotations("J"),
  L: buildRotations("L"),
};

/** Returns the (shared, treat as read-only) rotation matrix for a piece. */
export function getMatrix(type: PieceType, rotation: number): Matrix {
  const normalized = ((rotation % 4) + 4) % 4;
  return ROTATIONS[type][normalized];
}

/** Filled [x, y] cells of a rotation matrix. */
export function getCells(type: PieceType, rotation: number): Array<[number, number]> {
  const matrix = getMatrix(type, rotation);
  const cells: Array<[number, number]> = [];
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y].length; x++) {
      if (matrix[y][x]) cells.push([x, y]);
    }
  }
  return cells;
}

type Kick = readonly [number, number]; // SRS coordinates: x right, y up

const JLSTZ_KICKS: Record<string, readonly Kick[]> = {
  "0>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "1>0": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "1>2": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
  "2>1": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
  "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: Record<string, readonly Kick[]> = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
};

/** SRS wall-kick offsets (SRS coordinates) for a rotation transition. */
export function getKicks(type: PieceType, from: number, to: number): readonly Kick[] {
  const table = type === "I" ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? [[0, 0]];
}
