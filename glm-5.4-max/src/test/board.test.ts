import { check, equal } from "./assert.js";
import { Board, HEIGHT } from "../game/board.js";
import { createPiece } from "../game/pieces.js";

export function testBoard(): void {
  const board = new Board();
  check(board.isFree(0, 0) && board.isFree(9, 39), "a new board is empty");
  check(!board.isFree(-1, 0) && !board.isFree(10, 0) && !board.isFree(0, HEIGHT), "walls and the floor are blocked");

  const i = createPiece("I", 3, 38); // lying on the floor in columns 3 to 6
  check(board.fits(i), "an I piece fits on the floor");
  check(!board.fits(i, 0, 1), "but not one row lower");
  check(!board.fits(createPiece("O", -1, 0)), "a piece may not stick out of the side walls");

  board.lock(i);
  equal(board.cells[39][3], "I", "locked blocks remember their piece");
  check(!board.isFree(6, 39) && board.isFree(6, 38), "the locked cells are taken");

  // Filling the rest of the bottom row makes it full; clearing it pulls the rows above down.
  board.lock(createPiece("O", 4, 37));
  for (const x of [0, 1, 2, 7, 8, 9]) board.cells[39][x] = "J";
  equal(board.fullRows().join(","), "39", "the full row is found");
  board.removeRows(board.fullRows());
  equal(board.cells[39][4], "O", "blocks above a cleared row fall down");
  equal(board.cells[38][4], "O", "and keep their shape");
  check(board.cells[39][0] === null && board.cells[37][4] === null, "the cleared row is gone and nothing is left floating");
  equal(board.cells.length, HEIGHT, "the board keeps its height");
  equal(board.fullRows().length, 0, "no row is full any more");

  board.clear();
  check(board.cells.every((row) => row.every((cell) => cell === null)), "clearing empties the board");
}
