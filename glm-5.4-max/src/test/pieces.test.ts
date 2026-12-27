import { check, equal } from "./assert.js";
import { boxSize, pieceCells, wallKicks, type PieceType } from "../game/pieces.js";

/** The cells of a piece listed row by row, so that their order in the shape table never matters. */
function cells(type: PieceType, rotation: number, x = 0, y = 0): string {
  return pieceCells({ type, rotation, x, y })
    .sort((a, b) => a[1] - b[1] || a[0] - b[0])
    .map(([cx, cy]) => `${cx},${cy}`)
    .join(" ");
}

export function testPieces(): void {
  equal(boxSize("I"), 4, "I uses a 4x4 box");
  equal(boxSize("O"), 2, "O uses a 2x2 box");
  equal(boxSize("T"), 3, "the other pieces use a 3x3 box");

  // Spawn shapes: J, L and T lie flat side first.
  equal(cells("T", 0), "1,0 0,1 1,1 2,1", "T spawn shape");
  equal(cells("J", 0), "0,0 0,1 1,1 2,1", "J spawn shape");
  equal(cells("L", 0), "2,0 0,1 1,1 2,1", "L spawn shape");
  equal(cells("S", 0), "1,0 2,0 0,1 1,1", "S spawn shape");
  equal(cells("Z", 0), "0,0 1,0 1,1 2,1", "Z spawn shape");
  equal(cells("I", 0), "0,1 1,1 2,1 3,1", "I spawn shape");
  equal(cells("O", 0), "0,0 1,0 0,1 1,1", "O spawn shape");

  // Successive clockwise turns: the T points up, right, down, then left.
  equal(cells("T", 1), "1,0 1,1 2,1 1,2", "T after one clockwise turn");
  equal(cells("T", 2), "0,1 1,1 2,1 1,2", "T after two turns");
  equal(cells("T", 3), "1,0 0,1 1,1 1,2", "T after one counter-clockwise turn");
  equal(cells("I", 1), "2,0 2,1 2,2 2,3", "I standing upright");
  equal(cells("I", 2), "0,2 1,2 2,2 3,2", "I upside down");
  equal(cells("O", 2), cells("O", 0), "O is unchanged by rotation");

  // Piece positions are the top-left corner of the bounding box.
  equal(cells("O", 0, 4, 19), "4,19 5,19 4,20 5,20", "cells follow the piece position");
  equal(cells("L", 0, 7, 30), "9,30 7,31 8,31 9,31", "L at the right wall");

  // Wall kicks: the O piece never kicks, every other rotation has five tests.
  equal(wallKicks("O", true, 0).length, 1, "O never kicks");
  equal(wallKicks("T", true, 0).length, 5, "five kick tests per rotation");
  equal(wallKicks("I", false, 2)[1][0], 1, "I kick table is indexed by direction and start state");
  equal(wallKicks("T", true, 0)[4][1], 2, "Guideline kick (-1,-2) becomes (-1,+2) with y pointing down");
  equal(wallKicks("I", true, 1)[2][0], 2, "I kicks two cells from state R to state 2");
  check(wallKicks("J", true, 0) === wallKicks("S", true, 0), "J, L, S, T and Z share kick data");
}
