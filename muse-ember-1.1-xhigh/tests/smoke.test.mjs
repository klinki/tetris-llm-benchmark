/**
 * Headless logic smoke tests for the Tetris engine.
 * Run with: npm test
 */
import assert from "node:assert/strict";
import {
  TetrisGame,
  BOARD_WIDTH,
  BOARD_HEIGHT,
  HIDDEN_ROWS,
  TOTAL_ROWS,
  LOCK_DELAY_MS,
  gravitySecondsPerRow,
} from "../dist/game.js";
import { getCells, getMatrix, PIECE_COLORS, PIECE_TYPES } from "../dist/tetromino.js";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

const bottom = TOTAL_ROWS - 1;
const visBottom = HIDDEN_ROWS + BOARD_HEIGHT - 1;

test("board is 10x20 visible with a hidden buffer", () => {
  const game = new TetrisGame({ seed: 1 });
  assert.equal(game.board.length, TOTAL_ROWS);
  assert.equal(game.board[0].length, BOARD_WIDTH);
  assert.equal(visBottom - HIDDEN_ROWS + 1, 20);
  assert.ok(game.active, "a piece spawns on reset");
  assert.equal(game.gameOver, false);
});

test("every shape has a distinct colour", () => {
  const colors = PIECE_TYPES.map((t) => PIECE_COLORS[t]);
  assert.equal(new Set(colors).size, 7);
});

test("7-bag randomizer deals each piece once per bag", () => {
  const game = new TetrisGame({ seed: 42 });
  // Drain a deterministic number of pieces via the queue.
  const seen = [game.active.type, ...game.getNext(13)];
  assert.equal(seen.length, 14);
  for (let bag = 0; bag < 2; bag++) {
    const slice = seen.slice(bag * 7, bag * 7 + 7);
    assert.deepEqual([...slice].sort(), [...PIECE_TYPES].sort());
  }
});

test("seeded games are deterministic", () => {
  const a = new TetrisGame({ seed: 7 });
  const b = new TetrisGame({ seed: 7 });
  assert.equal(a.active.type, b.active.type);
  assert.deepEqual(a.getNext(10), b.getNext(10));
});

test("pieces cannot move through walls", () => {
  const game = new TetrisGame({ seed: 3 });
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  for (let i = 0; i < 10; i++) game.move(-1);
  assert.equal(game.active.x, 0);
  for (let i = 0; i < 10; i++) game.move(1);
  assert.equal(game.active.x, BOARD_WIDTH - 2);
});

test("SRS rotation cycles through four orientations", () => {
  const mats = [0, 1, 2, 3].map((r) => getMatrix("T", r).flat().join(""));
  assert.equal(new Set(mats).size, 4);
  const game = new TetrisGame({ seed: 5 });
  game.active = { type: "T", rotation: 0, x: 3, y: HIDDEN_ROWS + 5 };
  const before = game.active.rotation;
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, (before + 1) % 4);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, before);
});

test("wall kick rotates a piece away from the wall", () => {
  const game = new TetrisGame({ seed: 5 });
  // Vertical I flush against the left wall; rotating to horizontal
  // must kick it right instead of failing / clipping into the wall.
  game.active = { type: "I", rotation: 1, x: -2, y: HIDDEN_ROWS + 5 };
  assert.equal(game.collides("I", 1, -2, game.active.y), false);
  const rotated = game.rotate(1);
  assert.equal(rotated, true);
  assert.equal(game.collides(game.active.type, game.active.rotation, game.active.x, game.active.y), false);
  for (const [cx] of getCells(game.active.type, game.active.rotation)) {
    assert.ok(game.active.x + cx >= 0, "piece stays inside the field");
  }
});

test("ghost piece lands on the floor", () => {
  const game = new TetrisGame({ seed: 9 });
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  const ghostY = game.getGhostY();
  assert.ok(ghostY > game.active.y);
  // 2-tall O resting on the floor occupies the last two rows.
  assert.equal(ghostY + 1, bottom);
});

test("hard drop locks the piece, scores 2/cell, and spawns the next", () => {
  const game = new TetrisGame({ seed: 11 });
  const firstType = game.active.type;
  const scoreBefore = game.score;
  const dropped = game.hardDrop();
  assert.ok(dropped > 0);
  assert.ok(game.score >= scoreBefore + dropped * 2);
  assert.equal(game.piecesPlaced, 1);
  assert.ok(game.active, "next piece spawned");
  assert.notEqual(game.canHold, undefined);
  assert.equal(game.canHold, true, "hold re-enabled after a lock");
  const lockedCells = game.board.flat().filter((c) => c === firstType).length;
  assert.equal(lockedCells, 4, "piece written to the board");
});

test("soft drop awards 1 point per cell", () => {
  const game = new TetrisGame({ seed: 13 });
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  game.setSoftDrop(true);
  const before = game.score;
  assert.equal(game.moveDown(), true);
  assert.equal(game.score, before + 1);
  game.setSoftDrop(false);
});

test("line clear removes the row and scores a single", () => {
  const game = new TetrisGame({ seed: 17 });
  // Bottom row filled except columns 4-5, where an O piece will land.
  for (let x = 0; x < BOARD_WIDTH; x++) {
    if (x !== 4 && x !== 5) game.board[bottom][x] = "J";
  }
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  game.hardDrop();
  assert.equal(game.lastClear.lines, 1);
  assert.equal(game.lines, 1);
  assert.ok(game.lastClear.points >= 100, "single scores at least 100 x level");
  assert.ok(game.board[bottom].every((c) => c === null) || game.board[bottom].includes("O"));
});

test("tetris + back-to-back scoring", () => {
  const game = new TetrisGame({ seed: 19 });
  const doTetris = () => {
    // Four rows filled except column 0, vertical I fills them.
    for (let r = 1; r <= 4; r++) {
      for (let x = 1; x < BOARD_WIDTH; x++) game.board[bottom - r + 1][x] = "L";
    }
    game.active = { type: "I", rotation: 1, x: -2, y: HIDDEN_ROWS };
    game.hardDrop();
    return game.lastClear;
  };
  const first = doTetris();
  assert.equal(first.lines, 4);
  assert.equal(first.tetris, true);
  // 800 base + 2000 perfect-clear bonus at level 1.
  assert.equal(first.points, 800 + 2000);
  const second = doTetris();
  assert.equal(second.backToBack, true, "second consecutive tetris is back-to-back");
  assert.ok(second.points > first.points, "b2b tetris scores more");
});

test("hold swaps pieces once per turn", () => {
  const game = new TetrisGame({ seed: 23 });
  const first = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, first);
  assert.equal(game.canHold, false);
  const afterHold = game.active.type;
  assert.equal(game.hold(), false, "cannot hold twice before locking");
  assert.equal(game.active.type, afterHold);
  // Hold again after locking; it should swap back to the held piece.
  game.hardDrop();
  assert.equal(game.canHold, true);
  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece !== null, true);
});

test("t-spin (no lines) scores 400 via the 3-corner rule", () => {
  const game = new TetrisGame({ seed: 53 });
  // Occupy all four corners of the T's 3x3 bounding box at (3, bottom-2).
  const top = bottom - 2;
  for (const [cx, cy] of [[3, top], [5, top], [3, bottom], [5, bottom]]) {
    game.board[cy][cx] = "I";
  }
  game.active = { type: "T", rotation: 0, x: 3, y: top };
  assert.equal(game.isGrounded(), true);
  assert.equal(game.rotate(1), true, "rotation succeeds inside the slot");
  game.hardDrop();
  assert.equal(game.lastClear.tspin, true);
  assert.equal(game.lastClear.lines, 0);
  assert.equal(game.lastClear.points, 400);
});

test("gravity pulls the piece down over time, lock delay locks it", () => {
  const game = new TetrisGame({ seed: 29 });
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  const y0 = game.active.y;
  game.update(game.gravityMs() + 1);
  assert.ok(game.active.y > y0, "piece fell one row after one gravity interval");

  // Grounded now (drop to ghost), then lock delay must elapse.
  game.active.y = game.getGhostY();
  const placedBefore = game.piecesPlaced;
  game.update(LOCK_DELAY_MS - 50);
  assert.equal(game.piecesPlaced, placedBefore, "not locked before lock delay");
  assert.ok(game.active, "same piece still falling");
  game.move(1); // successful move while grounded resets lock delay
  game.update(LOCK_DELAY_MS - 50);
  assert.equal(game.piecesPlaced, placedBefore, "move reset the lock delay");
  game.update(LOCK_DELAY_MS + 50);
  assert.equal(game.piecesPlaced, placedBefore + 1, "locked after lock delay without reset");
});

test("guideline gravity speeds up with level", () => {
  assert.equal(gravitySecondsPerRow(1), 1);
  assert.ok(gravitySecondsPerRow(2) < gravitySecondsPerRow(1));
  assert.ok(gravitySecondsPerRow(10) < gravitySecondsPerRow(5));
  const game = new TetrisGame({ seed: 31 });
  game.lines = 10;
  game.level = 2;
  assert.ok(game.gravityMs() < 1000);
});

test("level increases every 10 lines", () => {
  const game = new TetrisGame({ seed: 37 });
  for (let x = 0; x < BOARD_WIDTH; x++) {
    if (x !== 4 && x !== 5) game.board[bottom][x] = "Z";
  }
  game.active = { type: "O", rotation: 0, x: 4, y: HIDDEN_ROWS };
  game.lines = 9;
  game.level = 1;
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test("top-out when spawn is blocked", () => {
  const game = new TetrisGame({ seed: 45 });
  // Block the O piece's spawn footprint (columns 4-5, hidden rows),
  // then hold it into play: the blocked spawn must end the game.
  game.board[HIDDEN_ROWS - 2][4] = "I";
  game.board[HIDDEN_ROWS - 2][5] = "I";
  game.holdPiece = "O";
  game.canHold = true;
  game.hold();
  assert.equal(game.active.type, "O");
  assert.equal(game.gameOver, true, "blocked spawn ends the game");
});

test("restart clears the board and score", () => {
  const game = new TetrisGame({ seed: 47 });
  game.hardDrop();
  game.hardDrop();
  assert.ok(game.piecesPlaced >= 1);
  game.reset();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.piecesPlaced, 0);
  assert.equal(game.gameOver, false);
  assert.ok(game.active);
  assert.ok(game.board.every((row) => row.every((c) => c === null)));
});

console.log(`\n${passed} smoke tests passed`);
