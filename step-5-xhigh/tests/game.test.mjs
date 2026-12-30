import test from "node:test";
import assert from "node:assert/strict";
import { TetrisGame, gravityForLevel } from "../dist/game.js";
import { PIECES, kicksFor } from "../dist/pieces.js";

const emptyBoard = () => Array.from({ length: 20 }, () => Array(10).fill(null));
const seeded = () => new TetrisGame(() => 0.37);

function place(game, type, rotation, x, y) {
  game.board = emptyBoard();
  game.board[0][0] = "L"; // Prevent perfect-clear bonuses in scoring fixtures.
  game.active = { type, rotation, x, y };
}

function tetrisFixture(game) {
  game.board = emptyBoard();
  game.board[0][0] = "L";
  for (let y = 16; y < 20; y++) {
    for (let x = 0; x < 9; x++) game.board[y][x] = "J";
  }
  game.active = { type: "I", rotation: 1, x: 7, y: 16 };
}

test("seven-bag randomizer produces each piece once per bag", () => {
  const game = seeded();
  game.start();
  const sequence = [];
  for (let i = 0; i < 70; i++) {
    sequence.push(game.active.type);
    game.board = emptyBoard();
    game.active.y = 18;
    game.hardDrop();
  }
  for (let start = 0; start < sequence.length; start += 7) {
    assert.deepEqual([...new Set(sequence.slice(start, start + 7))].sort(), ["I", "J", "L", "O", "S", "T", "Z"]);
  }
  assert.equal(game.next.length, 5);
});

test("movement respects walls and rotation is reversible", () => {
  const game = seeded();
  game.start();
  game.active = { type: "T", rotation: 0, x: 0, y: 5 };
  assert.equal(game.move(-1), false);
  assert.equal(game.move(1), true);
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 1);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 0);
});

test("I piece uses SRS wall kicks at the left wall", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  game.active = { type: "I", rotation: 1, x: -2, y: 5 };
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.x, 0);
  assert.ok(kicksFor("I", 1, 0).length >= 4);
  assert.ok(PIECES.I.rotations.length === 4);
});

test("ghost, soft drop, and hard drop use the correct distances", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  game.active = { type: "O", rotation: 0, x: 4, y: 0 };
  assert.equal(game.ghostY(), 18);
  assert.equal(game.softDrop(), true);
  assert.equal(game.score, 1);
  game.hardDrop();
  assert.equal(game.score, 35); // 1 soft drop + 17 remaining cells * 2.
  assert.equal(game.board[18][4], "O");
  assert.equal(game.board[19][5], "O");
  assert.ok(game.active);
});

test("hold swaps pieces and is limited to once per drop", () => {
  const game = seeded();
  game.start();
  const first = game.active.type;
  const next = game.next[0];
  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, first);
  assert.equal(game.active.type, next);
  assert.equal(game.holdPiece(), false);
  game.hardDrop();
  const second = game.active.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.active.type, first);
  assert.equal(game.hold, second);
});

test("lock delay waits 500ms and then spawns the next piece", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  game.active = { type: "O", rotation: 0, x: 4, y: 18 };
  game.tick(499);
  assert.equal(game.active.type, "O");
  assert.equal(game.board[18][4], null);
  game.tick(1);
  assert.equal(game.board[18][4], "O");
  assert.equal(game.board[19][4], "O");
});

test("gravity falls faster at higher levels", () => {
  assert.ok(gravityForLevel(2) < gravityForLevel(1));
  assert.ok(gravityForLevel(10) < gravityForLevel(2));
  assert.ok(gravityForLevel(30) >= 16.67);
});

test("tetris awards 800 points at level one", () => {
  const game = seeded();
  game.start();
  tetrisFixture(game);
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
  assert.equal(game.lastClear.kind, "tetris");
  assert.equal(game.lastClear.lines, 4);
  assert.equal(game.board.flat().filter(Boolean).length, 1);
});

test("back-to-back tetrises and combo apply Guideline bonuses", () => {
  const game = seeded();
  game.start();
  tetrisFixture(game);
  game.hardDrop();
  tetrisFixture(game);
  game.hardDrop();
  assert.equal(game.score, 800 + 1250);
  assert.equal(game.lastClear.combo, 1);
  assert.equal(game.lastClear.backToBack, true);
  assert.equal(game.backToBack, true);
});

test("back-to-back chain survives a placement with no line clear", () => {
  const game = seeded();
  game.start();
  tetrisFixture(game);
  game.hardDrop();
  assert.equal(game.backToBack, true);
  game.hardDrop();
  assert.equal(game.lastClear.lines, 0);
  assert.equal(game.backToBack, true);
});

test("line clears advance level every ten lines", () => {
  const game = seeded();
  game.start();
  game.lines = 9;
  game.board = emptyBoard();
  game.board[0][0] = "L";
  for (let x = 0; x < 8; x++) game.board[19][x] = "J";
  game.active = { type: "O", rotation: 0, x: 8, y: 18 };
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test("perfect clear adds its Guideline bonus", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  for (let y = 18; y < 20; y++) {
    for (let x = 0; x < 8; x++) game.board[y][x] = "J";
  }
  game.active = { type: "O", rotation: 0, x: 8, y: 18 };
  game.hardDrop();
  assert.equal(game.lastClear.perfectClear, true);
  assert.equal(game.score, 1500); // Double (300) + perfect clear (1200).
});

test("blocked spawn ends the game and restart resets state", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  game.board[0] = Array(10).fill("Z");
  game.board[1] = Array(10).fill("Z");
  game.board[0][4] = null;
  game.board[0][5] = null;
  game.board[1][4] = null;
  game.board[1][5] = null;
  game.active = { type: "O", rotation: 0, x: 4, y: 18 };
  game.hardDrop();
  assert.equal(game.status, "over");
  assert.equal(game.active, null);
  game.start();
  assert.equal(game.status, "playing");
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.hold, null);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
});

test("pause freezes gameplay and resume continues it", () => {
  const game = seeded();
  game.start();
  assert.equal(game.pause(), true);
  game.tick(1000);
  game.hardDrop();
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  assert.equal(game.resume(), true);
  game.hardDrop();
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test("T-spin rotation earns spin scoring", () => {
  const game = seeded();
  game.start();
  game.board = emptyBoard();
  // A T-slot: the T rotates into a notch surrounded on three corners.
  for (let x = 0; x < 10; x++) {
    if (x !== 4) game.board[19][x] = "J";
  }
  game.board[17][3] = "J";
  game.active = { type: "T", rotation: 1, x: 2, y: 16 };
  assert.equal(game.rotate(1), true);
  game.hardDrop();
  assert.equal(game.lastClear.kind, "tspin-single");
  assert.equal(game.lastClear.lines, 1);
});
