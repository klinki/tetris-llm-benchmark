import type { PieceType, Rotation } from "./pieces.js";

/** A wall kick offset; dy is positive upwards, as in the Guideline tables. */
export type Offset = readonly [dx: number, dy: number];

const NO_KICKS: readonly Offset[] = [[0, 0]];

/** Clockwise kicks for J, L, S, T and Z, indexed by the state rotated from. */
const JLSTZ_KICKS: readonly (readonly Offset[])[] = [
  [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], // 0 -> R
  [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], // R -> 2
  [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], // 2 -> L
  [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]], // L -> 0
];

/** Clockwise kicks for I, which rotates around the centre of its 4x4 box. */
const I_KICKS: readonly (readonly Offset[])[] = [
  [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], // 0 -> R
  [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], // R -> 2
  [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], // 2 -> L
  [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]], // L -> 0
];

/**
 * The Super Rotation System offsets to try, in order, when rotating a piece from
 * one state into another. An anti-clockwise turn uses the mirrored offsets of the
 * clockwise turn it undoes, which is how the Guideline tables are built.
 */
export function getKicks(type: PieceType, from: Rotation, to: Rotation): readonly Offset[] {
  if (type === "O") return NO_KICKS;
  const table = type === "I" ? I_KICKS : JLSTZ_KICKS;
  const clockwise = (from + 1) % 4 === to;
  return clockwise ? table[from] : table[to].map(mirror);
}

/** The opposite offset, without turning a zero into a negative zero. */
function mirror([dx, dy]: Offset): Offset {
  return [dx === 0 ? 0 : -dx, dy === 0 ? 0 : -dy];
}
