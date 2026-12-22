import assert from "node:assert/strict";
import { test } from "node:test";
import { Board, HEIGHT, HIDDEN_ROWS, pieceCells, WIDTH } from "../dist/board.js";
import { Game, LOCK_DELAY, MAX_LOCK_RESETS } from "../dist/game.js";
import { PIECE_TYPES } from "../dist/pieces.js";
import { SevenBag } from "../dist/randomizer.js";
import { fallInterval, Scorer } from "../dist/scoring.js";

/** A game that deals the given shapes over and over. */
function gameWith(...types) {
  return new Game(() => {
    let i = 0;
    return { next: () => types[i++ % types.length] };
  });
}

/** Fills the bottom rows from a picture: "#" is a block. */
function fill(board, picture) {
  picture.forEach((line, i) => {
    [...line].forEach((char, x) => {
      board.rows[HEIGHT - picture.length + i][x] = char === "#" ? "J" : null;
    });
  });
}

/** Lets gravity take the piece all the way down without locking it. */
const drop = (game) => game.update(60_000);

test("7-bag deals every shape once per seven pieces", () => {
  const bag = new SevenBag();
  for (let round = 0; round < 20; round++) {
    const dealt = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(dealt.sort(), [...PIECE_TYPES].sort());
  }
});

test("pieces spawn centered, one row into the visible field", () => {
  for (const type of PIECE_TYPES) {
    const cells = pieceCells(gameWith(type).piece);
    assert.equal(Math.max(...cells.map(([, y]) => y)), HIDDEN_ROWS, type);
    assert.equal(Math.min(...cells.map(([x]) => x)), type === "O" ? 4 : 3, type);
  }
});

test("four rotations return a piece to where it started", () => {
  for (const type of PIECE_TYPES) {
    for (const turn of [1, -1]) {
      const game = gameWith(type);
      game.piece.y += 5;
      const start = { ...game.piece };
      for (let i = 0; i < 4; i++) game.rotate(turn);
      assert.deepEqual(game.piece, start, type);
    }
  }
});

test("wall kicks let an I piece rotate against either wall", () => {
  for (const direction of [-1, 1]) {
    const game = gameWith("I");
    game.piece.y += 5;
    game.rotate(1);
    while (game.move(direction));
    assert.equal(game.rotate(1), true);
    assert.ok(game.board.fits(game.piece));
  }
});

test("moves stop at the walls", () => {
  const game = gameWith("O");
  while (game.move(-1));
  assert.equal(game.piece.x, 0);
  while (game.move(1));
  assert.equal(game.piece.x, WIDTH - 2);
});

test("hard drop locks the piece and scores two points per row", () => {
  const game = gameWith("O");
  const distance = game.ghost().y - game.piece.y;
  game.hardDrop();
  assert.equal(game.score, 2 * distance);
  assert.equal(game.board.rows[HEIGHT - 1][4], "O");
});

test("soft drop falls faster and scores one point per row", () => {
  const game = gameWith("T");
  const y = game.piece.y;
  game.setSoftDrop(true);
  game.update(fallInterval(1) / 20);
  assert.equal(game.piece.y, y + 2);
  assert.equal(game.score, 2);
});

test("hold swaps once per piece", () => {
  const game = gameWith("T", "I", "O", "S", "Z", "J", "L");
  game.hold();
  assert.equal(game.held, "T");
  assert.equal(game.piece.type, "I");
  game.hold();
  assert.equal(game.piece.type, "I");
  game.hardDrop();
  game.hold();
  assert.equal(game.piece.type, "T");
  assert.equal(game.held, "O");
});

test("a grounded piece locks after the lock delay", () => {
  const game = gameWith("O");
  drop(game);
  game.update(LOCK_DELAY - 1);
  assert.equal(game.board.isEmpty(), true);
  game.update(1);
  assert.equal(game.board.isEmpty(), false);
});

test("moving restarts the lock delay only a limited number of times", () => {
  const game = gameWith("O");
  drop(game);
  game.update(1);
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    game.update(LOCK_DELAY - 2);
    assert.equal(game.board.isEmpty(), true);
    game.move(i % 2 ? 1 : -1);
  }
  // The allowance is used up, so the piece locks at once.
  game.update(1);
  assert.equal(game.board.isEmpty(), false);
});

test("full lines are cleared and the stack shifts down", () => {
  const board = new Board();
  fill(board, ["#.........", "##########", "##########"]);
  assert.equal(board.clearLines(), 2);
  assert.equal(board.rows[HEIGHT - 1][0], "J");
  assert.equal(board.rows[HEIGHT - 1][1], null);
});

test("T-spin double is detected and scored", () => {
  const game = gameWith("T");
  fill(game.board, [
    "...#......",
    "###...####",
    "####.#####",
  ]);
  // Point the T right, slide it down the slot, then twist it into place.
  game.rotate(1);
  while (game.piece.x < 3) game.move(1);
  drop(game);
  assert.equal(game.rotate(1), true);
  game.update(LOCK_DELAY);
  assert.equal(game.lines, 2);
  assert.equal(game.message, "T-Spin Double");
  assert.equal(game.score, 1200);
});

test("scoring rewards back-to-back, combos and perfect clears", () => {
  const scorer = new Scorer();
  assert.equal(scorer.lock(4, "none", 1, false).points, 800);
  assert.equal(scorer.lock(0, "none", 1, false).points, 0);
  assert.equal(scorer.lock(4, "none", 2, false).points, 2400);
  assert.equal(scorer.lock(1, "none", 1, false).points, 150);
  assert.equal(new Scorer().lock(1, "none", 1, true).points, 900);
});

test("gravity speeds up with the level", () => {
  assert.equal(fallInterval(1), 1000);
  for (let level = 2; level <= 20; level++) assert.ok(fallInterval(level) < fallInterval(level - 1));
});

test("a blocked spawn ends the game, and restart clears it", () => {
  const game = gameWith("O");
  game.board.rows[HIDDEN_ROWS - 2][4] = "J";
  game.hold();
  assert.equal(game.phase, "over");
  game.restart();
  assert.equal(game.phase, "playing");
  assert.equal(game.board.isEmpty(), true);
});

test("locking entirely above the visible field ends the game", () => {
  const game = gameWith("O");
  for (let y = HIDDEN_ROWS; y < HEIGHT; y++) game.board.rows[y][4] = "J";
  game.hardDrop();
  assert.equal(game.phase, "over");
});

test("nothing happens while paused", () => {
  const game = gameWith("T");
  game.togglePause();
  const before = { ...game.piece };
  game.update(5000);
  game.hardDrop();
  assert.equal(game.move(1), false);
  assert.deepEqual(game.piece, before);
});
