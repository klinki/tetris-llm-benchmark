import test from "node:test";
import assert from "node:assert/strict";
import { HIDDEN_ROWS, LOCK_DELAY_MS, ROWS } from "../dist/constants.js";
import { PIECES } from "../dist/pieces.js";
import { fillRow, newGame, setPiece, valueOf } from "./helpers.mjs";

/** A vertical I in the last column, over four rows that are full except for that column. */
function dropTetris(game) {
  game.board.place([[0, 0]], ROWS - 6, 0, 1); // a stray block, so the field is not emptied
  for (let row = ROWS - 4; row < ROWS; row++) fillRow(game.board, row, { except: [9] });
  setPiece(game, "I", 1, ROWS - 4, 7);
  game.hardDrop();
}

test("a new piece spawns in the centre columns and drops one row", () => {
  const game = newGame();
  const { type, rotation, row, col } = game.active;
  assert.equal(rotation, 0);
  assert.equal(row, HIDDEN_ROWS - 1);
  assert.equal(col, type === "O" ? 4 : 3);
  for (const [cellRow, cellCol] of PIECES[type].rotations[0]) {
    assert.ok(col + cellCol >= 3 && col + cellCol <= 6);
    assert.ok(row + cellRow >= HIDDEN_ROWS - 1 && row + cellRow <= HIDDEN_ROWS);
  }
});

test("pieces arrive in the order the next queue shows", () => {
  const game = newGame();
  const queue = game.nextPieces();
  assert.equal(queue.length, 5);
  for (const type of queue) {
    game.hardDrop(); // locks the current piece and deals the next one
    assert.equal(game.active.type, type);
  }
});

test("the piece stops at the side walls", () => {
  const game = newGame();
  setPiece(game, "O", 0, HIDDEN_ROWS, 4);

  let steps = 0;
  while (game.move(-1)) steps++;
  assert.equal(steps, 4);
  assert.equal(game.active.col, 0);

  steps = 0;
  while (game.move(1)) steps++;
  assert.equal(steps, 8);
  assert.equal(game.active.col, 8);
});

test("the I piece kicks off the left wall when it rotates", () => {
  const game = newGame();
  setPiece(game, "I", 1, HIDDEN_ROWS + 5, -2); // upright against the wall, in column 0
  assert.equal(game.rotate(true), true);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.col, 0);
  assert.equal(game.active.row, HIDDEN_ROWS + 5);
});

test("gravity drops the piece one row per interval", () => {
  const game = newGame();
  setPiece(game, "O", 0, HIDDEN_ROWS, 4);
  game.update(999);
  assert.equal(game.active.row, HIDDEN_ROWS);
  game.update(1);
  assert.equal(game.active.row, HIDDEN_ROWS + 1);
  game.update(2000);
  assert.equal(game.active.row, HIDDEN_ROWS + 3);
});

test("a resting piece waits out the lock delay before it locks", () => {
  const game = newGame();
  setPiece(game, "O", 0, ROWS - 2, 4);
  game.update(LOCK_DELAY_MS - 1);
  assert.equal(game.board.get(ROWS - 1, 5), 0);
  game.update(1);
  assert.equal(game.board.get(ROWS - 1, 5), valueOf("O"));
  assert.equal(game.board.get(ROWS - 2, 5), valueOf("O"));
});

test("moves refresh the lock delay, but only fifteen times", () => {
  const game = newGame();
  setPiece(game, "O", 0, ROWS - 2, 4);
  const piece = game.active;

  for (let i = 0; i < 15; i++) {
    game.update(400);
    assert.equal(game.active, piece, `still stalling after ${i} moves`);
    assert.equal(game.move(i % 2 === 0 ? 1 : -1), true);
  }

  // The allowance is spent: half a second of rest now locks the piece, moves or not.
  for (let i = 0; i < 5 && game.active === piece; i++) {
    game.update(100);
    game.move(i % 2 === 0 ? 1 : -1);
  }
  assert.notEqual(game.active, piece);
  assert.equal(game.board.isEmpty(), false);
});

test("soft drop is fast and scores a point per row", () => {
  const game = newGame();
  setPiece(game, "O", 0, HIDDEN_ROWS, 4);
  game.setSoftDrop(true);
  while (game.active.row < ROWS - 2) game.update(50);
  assert.equal(game.score, ROWS - 2 - HIDDEN_ROWS);
});

test("hard drop scores two points per row and locks at once", () => {
  const game = newGame();
  setPiece(game, "O", 0, HIDDEN_ROWS, 4);
  const piece = game.active;
  game.hardDrop();
  assert.equal(game.score, 2 * (ROWS - 2 - HIDDEN_ROWS));
  assert.equal(game.board.get(ROWS - 1, 4), valueOf("O"));
  assert.equal(game.board.get(ROWS - 2, 5), valueOf("O"));
  assert.notEqual(game.active, piece);
});

test("filling a row clears it and scores a single", () => {
  const game = newGame();
  fillRow(game.board, ROWS - 1, { except: [4, 5] });
  setPiece(game, "O", 0, ROWS - 2, 4);
  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.equal(game.board.get(ROWS - 1, 0), 0);
  assert.equal(game.board.get(ROWS - 1, 4), valueOf("O"));
});

test("clearing four rows is a Tetris", () => {
  const game = newGame();
  const reports = [];
  game.onClear = (report) => reports.push(report);
  dropTetris(game);
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
  assert.deepEqual(reports, [{ label: "TETRIS", points: 800, combo: 1 }]);
});

test("emptying the field is a perfect clear", () => {
  const game = newGame();
  for (let row = ROWS - 4; row < ROWS; row++) fillRow(game.board, row, { except: [9] });
  setPiece(game, "I", 1, ROWS - 4, 7);
  game.hardDrop();
  assert.equal(game.score, 800 + 2000);
  assert.equal(game.board.isEmpty(), true);
});

test("a second Tetris in a row is back-to-back and starts a combo", () => {
  const game = newGame();
  dropTetris(game);
  assert.equal(game.score, 800);
  dropTetris(game);
  assert.equal(game.score, 800 + 1200 + 50);
  assert.equal(game.lines, 8);
});

test("a T rotated into a slot is a T-spin double", () => {
  const game = newGame();
  fillRow(game.board, ROWS - 3, { except: [4] });
  fillRow(game.board, ROWS - 2, { except: [3, 4, 5] });
  fillRow(game.board, ROWS - 1, { except: [4] });
  setPiece(game, "T", 3, ROWS - 3, 3);
  assert.equal(game.rotate(false), true);
  assert.equal(game.active.rotation, 2);

  const reports = [];
  game.onClear = (report) => reports.push(report);
  game.hardDrop();
  assert.equal(game.lines, 2);
  assert.equal(game.score, 1200);
  assert.equal(reports[0].label, "T-Spin Double");
});

test("the same slot filled without a rotation is just a double", () => {
  const game = newGame();
  fillRow(game.board, ROWS - 3, { except: [4] });
  fillRow(game.board, ROWS - 2, { except: [3, 4, 5] });
  fillRow(game.board, ROWS - 1, { except: [4] });
  setPiece(game, "T", 2, ROWS - 3, 3);
  game.hardDrop();
  assert.equal(game.lines, 2);
  assert.equal(game.score, 300);
});

test("hold swaps the piece once until the next one locks", () => {
  const game = newGame();
  const first = game.active.type;
  const upcoming = game.nextPieces()[0];

  assert.equal(game.hold(), true);
  assert.equal(game.heldPiece, first);
  assert.equal(game.active.type, upcoming);
  assert.equal(game.hold(), false); // a second hold is refused

  game.hardDrop();
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, first);
  assert.equal(game.active.rotation, 0);
});

test("a blocked spawn ends the game, and restart clears it", () => {
  const game = newGame();
  for (let row = HIDDEN_ROWS - 2; row < HIDDEN_ROWS; row++) fillRow(game.board, row, { except: [9] });
  setPiece(game, "O", 0, HIDDEN_ROWS + 2, 4);
  game.hardDrop();
  assert.equal(game.over, true);
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(true), false);

  game.restart();
  assert.equal(game.over, false);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.board.isEmpty(), true);
});

test("a piece that locks above the visible field ends the game", () => {
  const game = newGame();
  for (const col of [3, 4, 5]) game.board.place([[0, col]], HIDDEN_ROWS, 0, 1);
  setPiece(game, "O", 0, HIDDEN_ROWS - 2, 3);
  game.hardDrop();
  assert.equal(game.over, true);
});

test("a paused game ignores time and input", () => {
  const game = newGame();
  const piece = game.active;
  const startRow = piece.row;
  game.togglePause();
  assert.equal(game.paused, true);

  game.update(5000);
  assert.equal(game.move(-1), false);
  assert.equal(game.rotate(true), false);
  assert.equal(game.hold(), false);
  assert.equal(game.active, piece);
  assert.equal(game.active.row, startRow);

  game.togglePause();
  game.update(1000);
  assert.equal(game.active.row, startRow + 1);
});
