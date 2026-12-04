import { COLS } from "./constants.js";

/** The seven tetrominoes; a board cell stores the index in this list plus one. */
export const PIECE_TYPES = ["I", "O", "T", "S", "Z", "J", "L"] as const;

export type PieceType = (typeof PIECE_TYPES)[number];

/** A cell of a piece, relative to the top-left corner of its bounding box. */
export type Cell = readonly [row: number, col: number];

/** Rotation state: 0 is the spawn orientation, then clockwise (R), 180 and anti-clockwise (L). */
export type Rotation = 0 | 1 | 2 | 3;

export interface Piece {
  /** Edge length of the square box the Super Rotation System rotates the piece in. */
  readonly size: number;
  /** Occupied cells for each rotation state. */
  readonly rotations: readonly (readonly Cell[])[];
  /** Guideline colour. */
  readonly color: string;
  /** Column of the box's left edge at spawn. */
  readonly spawnCol: number;
}

/**
 * Spawn orientations drawn inside their bounding box, with the Guideline colours.
 * The other three states are derived by rotating these clockwise. O gets a box of
 * its own so that turning it never moves a cell.
 */
const SPAWN_SHAPES: Record<PieceType, { size: number; rows: readonly string[]; color: string }> = {
  I: { size: 4, rows: ["....", "XXXX", "....", "...."], color: "#00FFFF" },
  O: { size: 2, rows: ["XX", "XX"], color: "#FFFF00" },
  T: { size: 3, rows: [".X.", "XXX", "..."], color: "#800080" },
  S: { size: 3, rows: [".XX", "XX.", "..."], color: "#00FF00" },
  Z: { size: 3, rows: ["XX.", ".XX", "..."], color: "#FF0000" },
  J: { size: 3, rows: ["X..", "XXX", "..."], color: "#0000FF" },
  L: { size: 3, rows: ["..X", "XXX", "..."], color: "#FF7F00" },
};

/** One clockwise quarter turn inside the box. */
function rotateCells(cells: readonly Cell[], size: number): Cell[] {
  return cells.map(([row, col]): Cell => [col, size - 1 - row]);
}

/**
 * Column of the box's left edge at spawn. The Guideline centres the piece, which
 * puts J, L, S, T and Z in columns 4-6, I in 4-7 and O in 5-6 (counting from 1).
 */
function spawnColumn(cells: readonly Cell[]): number {
  const cols = cells.map(([, col]) => col);
  const left = Math.min(...cols);
  const width = Math.max(...cols) - left + 1;
  return Math.floor((COLS - width) / 2) - left;
}

function buildPiece(type: PieceType): Piece {
  const { size, rows, color } = SPAWN_SHAPES[type];
  const spawn: Cell[] = [];
  rows.forEach((line, row) => {
    [...line].forEach((mark, col) => {
      if (mark === "X") spawn.push([row, col]);
    });
  });

  const rotations = [spawn];
  for (let i = 1; i < 4; i++) rotations.push(rotateCells(rotations[i - 1], size));

  return { size, rotations, color, spawnCol: spawnColumn(spawn) };
}

export const PIECES: Record<PieceType, Piece> = {
  I: buildPiece("I"),
  O: buildPiece("O"),
  T: buildPiece("T"),
  S: buildPiece("S"),
  Z: buildPiece("Z"),
  J: buildPiece("J"),
  L: buildPiece("L"),
};
