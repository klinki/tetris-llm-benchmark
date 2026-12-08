import test from "node:test";
import assert from "node:assert/strict";

import { Bag } from "../dist/bag.js";
import { Board, COLS, HIDDEN_ROWS, ROWS } from "../dist/board.js";
import { Game, LOCK_DELAY_MS, MAX_LOCK_RESETS, NEXT_QUEUE_SIZE } from "../dist/game.js";
import { PIECE_TYPES, ROTATIONS, pieceCells, spawnPiece } from "../dist/piece.js";
import {
  detectTSpin,
  gravityIntervalMs,
  levelForLines,
  lineClearPoints,
} from "../dist/scoring.js";

/** Small deterministic PRNG so bag/game tests never depend on Math.random. */
function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newGame(seed = 1) {
  return new Game(mulberry32(seed));
}

function dropToFloor(game) {
  while (game.softDrop()) {
    // keep falling
  }
}

test("every tetromino has four cells in each rotation", () => {
  for (const type of PIECE_TYPES) {
    assert.equal(ROTATIONS[type].length, 4);
    for (const cells of ROTATIONS[type]) assert.equal(cells.length, 4);
  }
});

test("7-bag randomizer deals each piece exactly once per bag", () => {
  const bag = new Bag(mulberry32(42));
  for (let round = 0; round < 10; round += 1) {
    const dealt = Array.from({ length: 7 }, () => bag.next()).sort();
    assert.deepEqual(dealt, [...PIECE_TYPES].sort());
  }
});

test("pieces spawn centered inside the hidden buffer", () => {
  for (const type of PIECE_TYPES) {
    const piece = spawnPiece(type, COLS, HIDDEN_ROWS);
    const cells = pieceCells(piece);
    assert.ok(cells.every((cell) => cell.x >= 0 && cell.x < COLS));
    assert.ok(cells.every((cell) => cell.y >= 0 && cell.y < HIDDEN_ROWS));
  }
});

test("the board blocks walls and floor but not the space above the buffer", () => {
  const board = new Board();
  assert.equal(board.isBlocked(-1, 0), true);
  assert.equal(board.isBlocked(COLS, 0), true);
  assert.equal(board.isBlocked(0, ROWS), true);
  assert.equal(board.isBlocked(0, -1), false);
  assert.equal(board.isBlocked(0, 0), false);
});

test("full rows are removed and the stack shifts down", () => {
  const board = new Board();
  const bottom = ROWS - 1;
  for (let x = 0; x < COLS; x += 1) board.grid[bottom][x] = "T";
  board.grid[bottom - 1][0] = "I";

  const cleared = board.clearLines();
  assert.deepEqual(cleared, [bottom]);
  assert.equal(board.grid[bottom][0], "I");
  assert.equal(board.grid[bottom][1], null);
});

test("guideline gravity accelerates with level", () => {
  assert.equal(gravityIntervalMs(1), 1000);
  assert.ok(gravityIntervalMs(2) < gravityIntervalMs(1));
  assert.ok(gravityIntervalMs(5) < gravityIntervalMs(2));
  assert.ok(gravityIntervalMs(100) >= 16);
});

test("levels advance every ten lines", () => {
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(25), 3);
});

test("line clear scoring follows the guideline", () => {
  assert.equal(lineClearPoints(1, 1, "none", false, 0), 100);
  assert.equal(lineClearPoints(2, 1, "none", false, 0), 300);
  assert.equal(lineClearPoints(3, 1, "none", false, 0), 500);
  assert.equal(lineClearPoints(4, 1, "none", false, 0), 800);
  assert.equal(lineClearPoints(4, 2, "none", false, 0), 1600);
  assert.equal(lineClearPoints(1, 1, "full", false, 0), 800);
  assert.equal(lineClearPoints(2, 1, "full", false, 0), 1200);
  assert.equal(lineClearPoints(3, 1, "full", false, 0), 1600);
  assert.equal(lineClearPoints(1, 1, "mini", false, 0), 200);
  assert.equal(lineClearPoints(0, 1, "full", false, 0), 400);
  assert.equal(lineClearPoints(4, 1, "none", true, 0), 1200, "back-to-back tetris");
  assert.equal(lineClearPoints(2, 1, "none", true, 0), 300, "b2b only boosts difficult clears");
  assert.equal(lineClearPoints(1, 1, "none", false, 1), 150, "combo bonus");
});

test("t-spin detection uses the three-corner rule", () => {
  const t = { type: "T", rotation: 0, x: 5, y: 5 };
  const blocked = new Set(["5,5", "5,7", "7,7"]);
  const isBlocked = (x, y) => blocked.has(`${x},${y}`);

  assert.equal(detectTSpin(t, false, isBlocked), "none", "rotation must be the last action");
  assert.equal(detectTSpin(t, true, isBlocked), "mini", "front corner is open");
  blocked.add("7,5");
  assert.equal(detectTSpin(t, true, isBlocked), "full");
  assert.equal(detectTSpin({ ...t, type: "L" }, true, isBlocked), "none");
});

test("a new game starts with a piece and a full next queue", () => {
  const game = newGame();
  assert.equal(game.state, "playing");
  assert.ok(game.current);
  assert.equal(game.nextQueue.length, NEXT_QUEUE_SIZE);
  assert.equal(game.score, 0);
  assert.equal(game.level, 1);
});

test("pieces stop at the walls", () => {
  const game = newGame();
  while (game.moveLeft()) {
    // slide to the wall
  }
  assert.equal(game.moveLeft(), false);
  while (game.moveRight()) {
    // slide to the other wall
  }
  assert.equal(game.moveRight(), false);
});

test("soft drop moves the piece down and scores one point per cell", () => {
  const game = newGame();
  const y = game.current.y;
  assert.equal(game.softDrop(), true);
  assert.equal(game.current.y, y + 1);
  assert.equal(game.score, 1);
});

test("hard drop lands the piece, locks it and scores two points per cell", () => {
  const game = newGame();
  const type = game.current.type;
  const distance = game.ghostY() - game.current.y;
  game.hardDrop();
  assert.equal(game.score, distance * 2);
  assert.equal(game.board.grid.flat().filter((cell) => cell === type).length, 4);
  assert.ok(game.current, "a new piece spawns after the lock");
});

test("ghost sits exactly where the piece would land", () => {
  const game = newGame();
  const ghost = game.ghostY();
  assert.ok(ghost > game.current.y);
  assert.equal(game.board.collides(pieceCells({ ...game.current, y: ghost })), false);
  assert.equal(game.board.collides(pieceCells({ ...game.current, y: ghost + 1 })), true);
});

test("rotation kicks off the wall using SRS offsets", () => {
  const game = newGame();
  game.current = { type: "I", rotation: 1, x: 7, y: 2 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.current.rotation, 2);
  assert.equal(game.current.x, 6);
});

test("hold swaps pieces once per drop", () => {
  const game = newGame();
  const first = game.current.type;
  const upcoming = game.nextQueue[0];

  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.current.type, upcoming);
  const currentType = game.current.type;

  game.holdPiece();
  assert.equal(game.current.type, currentType, "second hold is ignored until the piece locks");

  game.hardDrop();
  game.holdPiece();
  assert.equal(game.current.type, first);
});

test("lock delay gives the player time before locking", () => {
  const game = newGame();
  dropToFloor(game);
  const piece = game.current;

  game.update(LOCK_DELAY_MS - 50);
  assert.equal(game.current, piece);

  game.update(60);
  assert.notEqual(game.current, piece);
});

test("lock delay resets are limited", () => {
  const game = newGame();
  dropToFloor(game);
  const piece = game.current;

  for (let i = 0; i < MAX_LOCK_RESETS; i += 1) {
    const moved = i % 2 === 0 ? game.moveLeft() : game.moveRight();
    assert.equal(moved, true);
    game.update(100);
  }

  // The reset budget is exhausted, so this move no longer clears the lock timer.
  game.moveLeft();
  game.update(LOCK_DELAY_MS);
  assert.notEqual(game.current, piece);
});

test("clearing a line removes it and awards guideline points", () => {
  const game = newGame();
  for (let x = 1; x < COLS; x += 1) game.board.grid[ROWS - 1][x] = "T";
  game.current = { type: "I", rotation: 1, x: -2, y: 10 };

  const distance = game.ghostY() - game.current.y;
  game.hardDrop();

  assert.equal(game.lines, 1);
  assert.equal(game.score, distance * 2 + 100);
});

test("game over when the spawn area is blocked", () => {
  const game = newGame();
  for (let y = 0; y < HIDDEN_ROWS; y += 1) {
    for (let x = 3; x <= 6; x += 1) game.board.grid[y][x] = "T";
  }
  game.hardDrop();
  assert.equal(game.state, "gameover");
  assert.equal(game.current, null);
});

test("reset starts a fresh game after game over", () => {
  const game = newGame();
  game.score = 500;
  game.state = "gameover";
  game.reset();
  assert.equal(game.state, "playing");
  assert.equal(game.score, 0);
  assert.ok(game.current);
  assert.equal(game.nextQueue.length, NEXT_QUEUE_SIZE);
});
