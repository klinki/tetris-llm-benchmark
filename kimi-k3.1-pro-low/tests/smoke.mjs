import assert from 'node:assert/strict';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HIDDEN_ROWS,
  PIECE_TYPES,
  Tetris,
  VISIBLE_ROWS,
  shapeCells,
} from '../dist/game.js';

const game = new Tetris(() => 0.42);
assert.equal(game.board.length, VISIBLE_ROWS + HIDDEN_ROWS);
assert.ok(game.board.every((row) => row.length === BOARD_WIDTH));
assert.equal(game.queue.length, 6);
assert.ok(PIECE_TYPES.includes(game.active.type));

// Every bag contains each tetromino exactly once.
const firstBag = [game.active.type, ...game.queue.slice(0, 6)];
assert.equal(new Set(firstBag).size, 7);

// All shapes retain four minos through all SRS rotation states.
for (const type of PIECE_TYPES) {
  for (const rotation of [0, 1, 2, 3]) assert.equal(shapeCells(type, rotation).length, 4);
}

// Movement, hard drop, ghost projection, and line storage.
const startX = game.active.x;
assert.equal(game.move(-1), true);
assert.equal(game.active.x, startX - 1);
assert.equal(game.move(1), true);
assert.ok(game.ghostY >= game.active.y);
const droppedType = game.active.type;
const droppedY = game.ghostY;
game.hardDrop();
assert.equal(game.score, droppedY * 2);
assert.ok(game.board.flat().includes(droppedType));

// Hold is limited to once per active piece and restores correctly.
const current = game.active.type;
game.hold();
assert.equal(game.held, current);
assert.equal(game.canHold, false);
const afterHold = game.active.type;
game.hold();
assert.equal(game.active.type, afterHold);
game.hardDrop();
game.hold();
assert.equal(game.active.type, current);

// A prepared bottom row clears and applies Guideline single-line scoring.
const linesGame = new Tetris(() => 0.5);
linesGame.active = { type: 'I', rotation: 1, x: 6, y: 17 };
for (let x = 0; x < BOARD_WIDTH - 1; x += 1) linesGame.board[BOARD_HEIGHT - 1][x] = 'J';
// Force an I into the rightmost column, then hard-drop it.
linesGame.active = { type: 'I', rotation: 0, x: 6, y: 18 };
linesGame.board = Array.from({ length: BOARD_HEIGHT }, () => Array(BOARD_WIDTH).fill(null));
for (let x = 0; x < BOARD_WIDTH - 4; x += 1) linesGame.board[BOARD_HEIGHT - 1][x] = 'J';
linesGame.active = { type: 'I', rotation: 0, x: 6, y: 20 };
linesGame.hardDrop();
assert.equal(linesGame.lines, 1);
assert.equal(linesGame.score, 100);
assert.equal(linesGame.board[BOARD_HEIGHT - 1].filter(Boolean).length, 0);

// Wall kicks allow a T to rotate at the left boundary.
const kickGame = new Tetris(() => 0.5);
kickGame.active = { type: 'T', rotation: 1, x: -1, y: 4 };
assert.equal(kickGame.rotate(-1), true);
assert.equal(kickGame.active.x, 0);
assert.equal(kickGame.active.rotation, 0);

// A completely blocked spawn tops out.
const overGame = new Tetris(() => 0.5);
for (let y = 0; y < 3; y += 1) overGame.board[y].fill('Z');
overGame.hardDrop();
assert.equal(overGame.gameOver, true);
const scoreAtEnd = overGame.score;
overGame.hardDrop();
assert.equal(overGame.score, scoreAtEnd);
overGame.restart();
assert.equal(overGame.gameOver, false);
assert.equal(overGame.score, 0);

// Gravity and lock delay eventually lock a piece without input.
const gravityGame = new Tetris(() => 0.5);
const typeBeforeGravity = gravityGame.active.type;
for (let index = 0; index < 100 && !gravityGame.board.flat().includes(typeBeforeGravity); index += 1) {
  gravityGame.update(1000);
}
assert.ok(gravityGame.board.flat().includes(typeBeforeGravity));

console.log('All headless Tetris smoke tests passed.');
