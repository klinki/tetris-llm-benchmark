import type { Board } from './board.js';
import type { Piece } from './piece.js';
import type { Cell, Rotation } from './tetrominoes.js';

export type TSpin = 'none' | 'mini' | 'full';

/** Position in a turn's kick list of the last resort offset. */
export const LAST_KICK = 4;

/** Corners of the T's 3x3 bounding box, in order: top-left, top-right, bottom-left, bottom-right. */
const CORNERS: readonly Cell[] = [[0, 0], [2, 0], [0, 2], [2, 2]];

/** The two corners the T points at in each rotation, as indices into CORNERS. */
const FRONT_CORNERS: Readonly<Record<Rotation, readonly [number, number]>> = {
  0: [0, 1],
  1: [1, 3],
  2: [2, 3],
  3: [0, 2],
};

/**
 * Applies the 3-corner rule: a T locks as a T-spin when the last thing that
 * moved it was a turn and at least three corners of its bounding box are
 * filled, counting walls and the floor as filled. It counts in full when the T
 * points at two filled corners, or when the turn only fitted thanks to the
 * last kick; otherwise it is a mini.
 */
export function detectTSpin(
  board: Board,
  piece: Piece,
  lastMoveWasTurn: boolean,
  lastKickIndex: number,
): TSpin {
  if (piece.type !== 'T' || !lastMoveWasTurn) return 'none';

  const filled = CORNERS.map(([x, y]) => board.isBlocked(piece.x + x, piece.y + y));
  if (filled.filter(Boolean).length < 3) return 'none';

  const [first, second] = FRONT_CORNERS[piece.rotation];
  const pointsAtFilledCorners = filled[first] && filled[second];
  return pointsAtFilledCorners || lastKickIndex === LAST_KICK ? 'full' : 'mini';
}
