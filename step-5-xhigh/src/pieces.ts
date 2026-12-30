import type { PieceType, Rotation } from "./types.js";

export type Matrix = readonly (readonly number[])[];

export interface PieceDefinition {
  type: PieceType;
  color: string;
  highlight: string;
  shadow: string;
  rotations: readonly Matrix[];
}

function rotate(matrix: Matrix): Matrix {
  const size = matrix.length;
  return matrix.map((_, y) => matrix.map((row) => row[y]!).reverse());
}

function makeDefinition(
  type: PieceType,
  color: string,
  highlight: string,
  shadow: string,
  shape: Matrix,
): PieceDefinition {
  const rotations: Matrix[] = [shape];
  for (let i = 1; i < 4; i++) rotations.push(rotate(rotations[i - 1]!));
  return { type, color, highlight, shadow, rotations };
}

export const PIECES: Readonly<Record<PieceType, PieceDefinition>> = {
  I: makeDefinition("I", "#39d8e8", "#a2f5ff", "#16879e", [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ]),
  J: makeDefinition("J", "#5a7cff", "#a4b5ff", "#314bb3", [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ]),
  L: makeDefinition("L", "#ffa63d", "#ffd49a", "#b96115", [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ]),
  O: makeDefinition("O", "#ffd84d", "#fff3a8", "#b58c18", [
    [1, 1],
    [1, 1],
  ]),
  S: makeDefinition("S", "#55db87", "#a7f8c1", "#279553", [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ]),
  T: makeDefinition("T", "#bd79f4", "#e0b6ff", "#7b3eb1", [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ]),
  Z: makeDefinition("Z", "#ff647c", "#ffb0bc", "#b9324b", [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ]),
};

export const PIECE_TYPES = Object.keys(PIECES) as PieceType[];

export const SPAWN_X = (type: PieceType): number =>
  type === "O" ? 4 : 3;
export const SPAWN_Y = (type: PieceType): number => (type === "I" ? -1 : 0);

export type Kick = readonly [number, number];

// SRS kick offsets, converted from the Guideline's upward-positive Y axis
// to the canvas's downward-positive Y axis.
const JLSTZ_KICKS: Readonly<Record<string, readonly Kick[]>> = {
  "0>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "1>0": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "1>2": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "2>1": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "2>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  "3>2": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "3>0": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
  "0>3": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
};

const I_KICKS: Readonly<Record<string, readonly Kick[]>> = {
  "0>1": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "1>0": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "1>2": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
  "2>1": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "2>3": [[0, 0], [2, 0], [-1, 0], [2, -1], [-1, 2]],
  "3>2": [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]],
  "3>0": [[0, 0], [1, 0], [-2, 0], [1, 2], [-2, -1]],
  "0>3": [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]],
};

export function kicksFor(type: PieceType, from: Rotation, to: Rotation): readonly Kick[] {
  if (type === "O") return [[0, 0]];
  const table = type === "I" ? I_KICKS : JLSTZ_KICKS;
  return table[`${from}>${to}`] ?? [];
}
