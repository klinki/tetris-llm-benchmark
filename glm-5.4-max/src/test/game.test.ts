import { check, equal } from "./assert.js";
import { HIDDEN } from "../game/board.js";
import { Game, NEXT_COUNT } from "../game/game.js";
import type { Piece, PieceType } from "../game/pieces.js";
import type { PieceSource } from "../game/randomizer.js";
import { CLEAR_DELAY, COUNTDOWN, LOCK_DELAY, MAX_LOCK_RESETS, gravityInterval } from "../game/rules.js";

/** A piece source that cycles through the given pieces. */
function cycle(...types: PieceType[]): PieceSource {
  let index = 0;
  return { next: () => types[index++ % types.length] };
}

/** A game with the given pieces whose countdown has finished. */
function started(...types: PieceType[]): Game {
  const game = new Game(cycle(...types));
  game.update(COUNTDOWN);
  return game;
}

/** The falling piece; throws when there is none, which fails the test. */
function current(game: Game): Piece {
  const piece = game.piece;
  if (!piece) throw new Error("Expected a falling piece.");
  return piece;
}

/** Lets gravity lower the current piece until it rests on the stack. */
function lowerToFloor(game: Game): void {
  while (!game.isGrounded()) game.update(1 / 60);
}

/** Puts settled blocks into a row of the board. */
function fill(game: Game, y: number, xs: number[]): void {
  for (const x of xs) game.board.cells[y][x] = "J";
}

function isEmpty(game: Game): boolean {
  return game.board.cells.every((row) => row.every((cell) => cell === null));
}

export function testGame(): void {
  freshGame();
  movement();
  gravity();
  drops();
  hold();
  lineClears();
  tSpins();
  topOuts();
  restart();
}

function freshGame(): void {
  const game = new Game(cycle("I"));
  equal(game.score, 0, "a new game starts without points");
  equal(game.lines, 0, "a new game starts without lines");
  equal(game.level, 1, "a new game starts at level 1");
  check(!game.gameOver, "a new game is running");
  equal(game.countdown, COUNTDOWN, "play starts after a countdown");
  equal(game.queue.length, NEXT_COUNT, "the next queue is filled");

  const piece = current(game);
  equal(piece.type, "I", "the first piece comes from the piece source");
  equal(piece.rotation, 0, "pieces spawn flat side first");
  equal(piece.y, HIDDEN - 1, "pieces spawn above the playfield and drop one row into view");
  equal(piece.x, 3, "I spawns in the middle columns");
  equal(current(started("O")).x, 4, "O spawns in the middle columns");
  equal(current(started("T")).x, 3, "T spawns in the left-middle columns");

  // Nothing can be done until the countdown has ended.
  check(!game.moveLeft() && !game.moveRight() && !game.rotate(true), "no movement during the countdown");
  game.hardDrop();
  game.holdPiece();
  equal(current(game), piece, "no hard drop or hold during the countdown");
  equal(game.hold, null, "the hold box is still empty");

  game.update(COUNTDOWN);
  equal(game.countdown, 0, "the countdown ends");
  check(game.moveLeft() && current(game).x === 2, "movement works once the countdown is over");
  equal(game.ghostY(), 38, "the ghost piece lands on the floor");
  check(!game.isGrounded(), "a piece at the spawn position is still falling");
}

function movement(): void {
  const game = started("T");
  for (let n = 0; n < 3; n++) check(game.moveLeft(), "T moves left");
  equal(current(game).x, 0, "T reaches the left wall");
  check(!game.moveLeft(), "the wall stops it");
  for (let n = 0; n < 10; n++) game.moveRight();
  equal(current(game).x, 7, "T reaches the right wall");
  check(!game.moveRight(), "the wall stops it");
  check(game.rotate(true), "T turns clockwise");
  equal(current(game).rotation, 1, "T now points right");
  check(game.rotate(true) && game.rotate(true) && game.rotate(true), "T keeps turning");
  equal(current(game).rotation, 0, "four turns bring T back to its spawn orientation");

  // Wall kick: a T pointing right can hang over the left wall; turning it downwards kicks it back in.
  const kick = started("T");
  for (let n = 0; n < 3; n++) kick.moveLeft();
  check(kick.rotate(true), "T points right");
  check(kick.moveLeft() && current(kick).x === -1, "the box may hang over the edge while its cells stay inside");
  check(kick.rotate(true), "turning down succeeds thanks to a kick");
  equal(current(kick).x, 0, "the T was kicked away from the wall");
  equal(current(kick).rotation, 2, "the T now points down");

  // The I piece is kicked two cells at the wall.
  const i = started("I");
  check(i.rotate(true), "I stands upright");
  for (let n = 0; n < 5; n++) i.moveLeft();
  equal(current(i).x, -2, "the upright I reaches the left wall");
  check(!i.moveLeft(), "the wall stops it");
  check(i.rotate(true), "I turns with a kick");
  equal(current(i).x, 0, "I was kicked two cells to the right");
  equal(current(i).rotation, 2, "I now lies upside down");

  // A rotation that fits nowhere is refused.
  const stuck = started("I");
  current(stuck).x = 3;
  current(stuck).y = 36; // lying in row 37
  for (const y of [36, 38, 39]) fill(stuck, y, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  check(stuck.board.fits(current(stuck)), "the piece fits where it lies");
  check(!stuck.rotate(true) && !stuck.rotate(false), "no rotation fits between the blocked rows");
  equal(current(stuck).rotation, 0, "the piece keeps its orientation");
}

function gravity(): void {
  const game = started("T");
  game.update(0.5);
  equal(current(game).y, HIDDEN - 1, "no fall during the first half second at level 1");
  game.update(0.5);
  equal(current(game).y, HIDDEN, "gravity lowers the piece one row per second at level 1");
  game.update(0.5);
  game.update(0.5);
  equal(current(game).y, HIDDEN + 1, "fall time adds up over several updates");

  game.lines = 10;
  equal(game.level, 2, "ten lines reach level 2");
  game.update(gravityInterval(2) - 0.01);
  equal(current(game).y, HIDDEN + 1, "level 2 is faster than one row per second");
  game.update(0.02);
  equal(current(game).y, HIDDEN + 2, "the row falls after 0.793 seconds at level 2");

  game.lines = 140;
  equal(game.level, 15, "level 15 is the last level");
  const before = current(game).y;
  game.update(1 / 60);
  check(current(game).y - before >= 2, "level 15 drops several rows per frame");

  // Soft drop falls twenty times faster than level 1 gravity and scores one point per row.
  const soft = started("T");
  const start = current(soft).y;
  soft.setSoftDropping(true);
  soft.update(0.5);
  const rows = current(soft).y - start;
  check(rows >= 9 && rows <= 11, "soft drop falls about twenty rows per second");
  equal(soft.score, rows, "soft drop scores one point per row");
  soft.setSoftDropping(false);
  soft.update(0.5);
  equal(current(soft).y, start + rows, "gravity takes over when soft drop is released");
  equal(soft.score, rows, "gravity scores nothing");
}

function drops(): void {
  // Hard drop lands the piece at once and scores two points per row.
  const drop = started("T");
  const falling = current(drop);
  equal(drop.ghostY(), 38, "the ghost shows the landing row");
  drop.hardDrop();
  equal(drop.score, 38, "hard drop scores two points for each of the 19 rows");
  check(drop.board.cells[39][3] === "T" && drop.board.cells[39][5] === "T" && drop.board.cells[38][4] === "T", "the piece landed where the ghost was");
  check(drop.piece !== falling, "the next piece appears at once");

  // A piece resting on the stack locks after half a second.
  const game = started("T");
  lowerToFloor(game);
  const piece = current(game);
  check(game.isGrounded(), "the piece rests on the floor");
  equal(piece.y, 38, "it stopped on the floor");
  game.update(0.4);
  equal(current(game), piece, "it does not lock before half a second");
  game.update(0.2);
  check(game.piece !== piece, "it locks after half a second");

  // Moves restart the lock delay, but only fifteen times per piece.
  const moves = started("T");
  lowerToFloor(moves);
  const t = current(moves);
  for (let n = 0; n < MAX_LOCK_RESETS; n++) {
    check(n % 2 === 0 ? moves.moveRight() : moves.moveLeft(), `move ${n + 1} succeeds`);
    moves.update(0.45);
    equal(current(moves), t, `the lock delay restarted after move ${n + 1}`);
  }
  check(moves.moveLeft(), "the sixteenth move succeeds");
  moves.update(0.1);
  check(moves.piece !== t, "the piece locks once the fifteen restarts are used up");
}

function hold(): void {
  const game = started("I", "O", "T", "S", "Z", "J", "L");
  equal(game.queue.join(""), "OTSZJL", "the queue shows the next six pieces");

  game.holdPiece();
  equal(game.hold, "I", "the current piece moves to the hold box");
  equal(current(game).type, "O", "the next piece starts falling");
  equal(game.queue.join(""), "TSZJLI", "the queue is topped up");
  check(!game.canHold, "hold cannot be used again yet");
  game.holdPiece();
  equal(game.hold, "I", "hold is refused until the piece locks");
  equal(current(game).type, "O", "the falling piece did not change");

  game.hardDrop();
  check(game.canHold, "hold is available again after a lock");
  equal(current(game).type, "T", "the next piece is T");

  game.holdPiece();
  equal(game.hold, "T", "the falling piece was swapped into hold");
  equal(current(game).type, "I", "the held piece comes back out");
  equal(current(game).rotation, 0, "in its spawn orientation");
  equal(current(game).y, HIDDEN - 1, "at the spawn position");
}

function lineClears(): void {
  const game = started("I");
  const TETRIS_DROP = 34; // 17 rows from the spawn position
  const SINGLE_DROP = 38; // 19 rows

  /** Stacks nine columns high in the bottom four rows, leaving the rightmost column for the I piece. */
  const stack = () => {
    for (let y = 36; y < 40; y++) fill(game, y, [0, 1, 2, 3, 4, 5, 6, 7, 8]);
  };
  const dropTetris = () => {
    stack();
    check(game.rotate(true), "I stands upright");
    for (let n = 0; n < 4; n++) check(game.moveRight(), "I moves towards the right wall");
    equal(current(game).x, 7, "I is over the open column");
    game.hardDrop();
  };
  const dropSingle = () => {
    fill(game, 39, [0, 1, 2, 7, 8, 9]);
    game.hardDrop();
  };

  let expected = 0;

  dropTetris();
  expected += TETRIS_DROP + 800;
  equal(game.lines, 4, "a Tetris clears four lines");
  equal(game.score, expected, "a Tetris scores 800 plus the hard drop");
  equal(game.lastClear?.lines, 4, "the clear is recorded");
  check(game.lastClear?.backToBack === false, "the first Tetris is not back-to-back");
  equal(game.clearingRows.join(","), "36,37,38,39", "the cleared rows are shown");
  equal(game.piece, null, "no piece falls while the clear is shown");
  game.update(CLEAR_DELAY);
  check(isEmpty(game), "the board is empty after the Tetris");
  check(game.piece !== null, "the next piece appears after the clear");

  dropTetris();
  expected += TETRIS_DROP + 1200 + 50;
  equal(game.score, expected, "a back-to-back Tetris scores 1200, and the second clear in a row adds a 50 point combo");
  check(game.lastClear?.backToBack === true, "the second Tetris is back-to-back");
  equal(game.combo, 1, "two clears in a row make a combo");
  game.update(CLEAR_DELAY);

  // A single breaks the back-to-back chain and extends the combo.
  dropSingle();
  expected += SINGLE_DROP + 100 + 50 * 2;
  equal(game.score, expected, "a single scores 100 plus the combo bonus");
  check(game.lastClear?.backToBack === false, "a single breaks the back-to-back chain");
  equal(game.combo, 2, "three clears in a row");
  equal(game.level, 1, "nine lines are still level 1");
  game.update(CLEAR_DELAY);

  dropSingle();
  expected += SINGLE_DROP + 100 + 50 * 3;
  equal(game.level, 2, "ten lines reach level 2");
  equal(game.score, expected, "the clear that reaches level 2 is still scored at level 1");
  game.update(CLEAR_DELAY);

  // Locking a piece without clearing a line ends the combo.
  game.hardDrop();
  equal(game.combo, -1, "a lock without a clear ends the combo");
  equal(game.lastClear, null, "there is nothing to announce");
  check(game.piece !== null, "play continues");
}

function tSpins(): void {
  // A T-spin double: the T slides into a one-column notch and turns to point down.
  const game = started("T");
  // Row 37 has an overhang to the right of the notch; rows 38 and 39 are the slot the T completes.
  fill(game, 37, [0, 1, 2, 5, 6, 7, 8, 9]);
  fill(game, 38, [0, 1, 2, 6, 7, 8, 9]);
  fill(game, 39, [0, 1, 2, 3, 5, 6, 7, 8, 9]);
  check(game.rotate(false), "T points left");
  lowerToFloor(game);
  equal(current(game).y, 37, "the T slid into the notch");
  check(game.rotate(false), "the T turns to point down inside the slot");
  equal(current(game).rotation, 2, "T now points down");
  check(game.isGrounded(), "the T rests in the slot");
  game.update(LOCK_DELAY);
  equal(game.lines, 2, "the T-spin cleared two lines");
  equal(game.score, 1200, "a T-spin double scores 1200");
  equal(game.lastClear?.spin, "full", "recognised as a full T-spin");
  equal(game.clearingRows.join(","), "38,39", "the two completed rows are cleared");
  game.update(CLEAR_DELAY);
  equal(game.board.cells[39].filter((cell) => cell !== null).length, 8, "only the blocks above the slot remain");

  // A mini T-spin: one of the two corners in front of the T stays empty.
  const mini = started("T");
  fill(mini, 37, [0]);
  fill(mini, 39, [0, 2]); // three of the four corners around (row 38, column 1)
  check(mini.rotate(true), "T points right");
  for (let n = 0; n < 3; n++) check(mini.moveLeft(), "T moves to the left side");
  lowerToFloor(mini);
  equal(current(mini).y, 37, "T landed beside the blocks");
  check(mini.rotate(false), "T turns upright between them");
  equal(current(mini).rotation, 0, "T points up again");
  check(mini.isGrounded(), "T rests on the blocks and the floor");
  mini.update(LOCK_DELAY);
  equal(mini.lines, 0, "the mini T-spin cleared nothing");
  equal(mini.score, 100, "a mini T-spin scores 100");
  equal(mini.lastClear?.spin, "mini", "recognised as a mini T-spin");
}

function topOuts(): void {
  // Block out: a piece that spawns on settled blocks ends the game.
  const blocked = started("T");
  blocked.board.cells[18][4] = "J"; // part of the spawn position
  blocked.holdPiece(); // brings a new piece onto the board
  check(blocked.gameOver, "spawning on a block is a block out");
  equal(blocked.piece, null, "no piece is left");
  check(!blocked.moveLeft() && !blocked.rotate(true), "nothing responds after a top out");

  // Lock out: a piece that locks entirely above the visible playfield ends the game.
  const locked = started("T");
  for (const x of [3, 4, 5]) locked.board.cells[20][x] = "J"; // blocks the way down from the spawn position
  locked.holdPiece();
  equal(current(locked).y, 18, "the new piece could not drop into view");
  check(locked.isGrounded(), "it rests on the blocks below");
  locked.update(LOCK_DELAY);
  check(locked.gameOver, "locking above the playfield is a lock out");
}

function restart(): void {
  const game = started("I");
  game.hardDrop();
  game.holdPiece();
  game.gameOver = true;
  game.reset();
  equal(game.score, 0, "the score is reset");
  equal(game.lines, 0, "the line count is reset");
  equal(game.combo, -1, "the combo is reset");
  check(!game.gameOver, "the game runs again");
  equal(game.countdown, COUNTDOWN, "the countdown starts again");
  equal(game.lastClear, null, "the last clear is forgotten");
  check(isEmpty(game), "the board is empty");
  equal(game.hold, null, "the hold box is empty");
  check(game.canHold, "hold is available");
  equal(game.queue.length, NEXT_COUNT, "the queue is filled");
  equal(current(game).type, "I", "a new piece is waiting");
}
