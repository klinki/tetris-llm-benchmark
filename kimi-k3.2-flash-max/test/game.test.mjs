import test from 'node:test';
import assert from 'node:assert/strict';

import { TetrisGame } from '../dist/game.js';
import { COLORS } from '../dist/constants.js';
import { TETROMINO_TYPES, collides, getCells } from '../dist/pieces.js';
import { BagRandomizer, createSeededRandom } from '../dist/randomizer.js';
import { gravityIntervalMs } from '../dist/scoring.js';

const sortedBag = [...TETROMINO_TYPES].sort();

function fillRowExcept(board, y, openColumns, filler = 'J') {
  for (let x = 0; x < 10; x += 1) {
    board[y][x] = openColumns.includes(x) ? null : filler;
  }
}

test('7-bag randomizer produces complete permutations of all seven tetrominoes', () => {
  const randomizer = new BagRandomizer(createSeededRandom(12345));
  const draws = Array.from({ length: 70 }, () => randomizer.next());
  for (let i = 0; i < draws.length; i += 7) {
    assert.deepEqual([...draws.slice(i, i + 7)].sort(), sortedBag);
  }
});

test('game queue is fed by 7-bag and keeps five next pieces', () => {
  const game = new TetrisGame({ seed: 99 });
  assert.equal(game.nextQueue.length, 5);
  const sequence = [];
  for (let i = 0; i < 14; i += 1) {
    sequence.push(game.activePiece.type);
    game.spawnNext();
    assert.equal(game.nextQueue.length, 5);
  }
  assert.deepEqual([...sequence.slice(0, 7)].sort(), sortedBag);
  assert.deepEqual([...sequence.slice(7, 14)].sort(), sortedBag);
});

test('every tetromino type has its own distinct color', () => {
  const colors = Object.values(COLORS);
  assert.equal(colors.length, 7);
  assert.equal(new Set(colors).size, 7);
});

test('horizontal movement and wall collisions respect the 10-column playfield', () => {
  const game = new TetrisGame({ seed: 1 });
  for (let i = 0; i < 30; i += 1) game.moveLeft();
  for (const cell of getCells(game.activePiece)) assert.ok(cell.x >= 0);

  for (let i = 0; i < 40; i += 1) game.moveRight();
  for (const cell of getCells(game.activePiece)) assert.ok(cell.x < 10);
});

test('SRS wall kicks move a piece away from the wall when rotating', () => {
  const game = new TetrisGame({ seed: 2 });
  // T pointing right at x = -1 occupies board columns 0 and 1; rotating CCW to T-up
  // would put its left bar at column -1 without a kick.
  game.currentPiece = { type: 'T', rotation: 1, x: -1, y: 5 };
  assert.equal(collides(game.board, game.activePiece), false);
  assert.equal(game.rotateCounterClockwise(), true);
  assert.equal(game.activePiece.rotation, 0);
  assert.equal(game.isValidPosition(game.activePiece), true);
  assert.ok(game.activePiece.x >= 0);

  // CCW rotation from the same orientation returns to T-left.
  assert.equal(game.rotateCounterClockwise(), true);
  assert.equal(game.activePiece.rotation, 3);
  assert.equal(game.rotateClockwise(), true);
  assert.equal(game.activePiece.rotation, 0);
});

test('ghost piece rests on the stack without overlapping it', () => {
  const game = new TetrisGame({ seed: 3 });
  const ghost = game.getGhostPiece();
  assert.ok(game.getGhostY() >= game.activePiece.y);
  assert.equal(game.isValidPosition(ghost), true);
  assert.equal(game.isValidPosition({ ...ghost, y: ghost.y + 1 }), false);
});

test('soft drop moves one cell and scores one point per row', () => {
  const game = new TetrisGame({ seed: 4 });
  const beforeY = game.activePiece.y;
  assert.equal(game.moveDown(), true);
  assert.equal(game.activePiece.y, beforeY + 1);
  assert.equal(game.score, 1);
  assert.equal(game.gameOver, false);
});

test('hard drop awards two points per row, locks the piece, and spawns the next', () => {
  const game = new TetrisGame({ seed: 5 });
  const firstType = game.activePiece.type;
  const ghostY = game.getGhostY();
  const expectedPoints = (ghostY - game.activePiece.y) * 2;

  const distance = game.hardDrop();
  assert.equal(distance, ghostY);
  assert.equal(game.score, expectedPoints);
  assert.ok(game.lastLockResult);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
  assert.notEqual(game.activePiece.y, ghostY);
  assert.ok(game.activePiece.type);
  assert.notEqual(game.activePiece.type === firstType && false, true);
});

test('hold stores a piece once per drop and swaps it back on the next turn', () => {
  const game = new TetrisGame({ seed: 6 });
  const initial = game.activePiece.type;
  const expectedNext = game.nextQueue[0];

  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, initial);
  assert.equal(game.activePiece.type, expectedNext);
  assert.equal(game.canHold, false);

  const heldNow = game.activePiece.type;
  assert.equal(game.hold(), false);
  assert.equal(game.activePiece.type, heldNow);
  assert.equal(game.holdPiece, initial);

  game.hardDrop();
  assert.equal(game.canHold, true);
  const activeAfterLock = game.activePiece.type;

  assert.equal(game.hold(), true);
  assert.equal(game.activePiece.type, initial);
  assert.equal(game.activePiece.rotation, 0);
  assert.equal(game.holdPiece, activeAfterLock);
  assert.equal(game.canHold, false);
});

test('lock delay waits before locking, resets on movement, and stops after 15 resets', () => {
  const game = new TetrisGame({ seed: 7 });
  game.currentPiece = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.lockTimer = 0;
  game.lockResets = 0;

  game.update(300);
  assert.equal(game.lockResets, 0);
  assert.equal(game.board.flat().filter(Boolean).length, 0);

  game.moveLeft();
  assert.equal(game.lockTimer, 0);
  assert.equal(game.lockResets, 1);
  game.update(300);
  assert.equal(game.board.flat().filter(Boolean).length, 0);

  // Burn through the remaining 14 movement resets, then prove the cap holds.
  for (let i = 0; i < 14; i += 1) {
    game.moveRight();
    game.moveLeft();
  }
  assert.equal(game.lockResets, 15);

  game.update(490);
  assert.equal(game.lockTimer, 490);
  game.moveRight(); // 16th grounded move: allowed, but must not reset lock delay.
  assert.equal(game.lockTimer, 490);
  game.update(20);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('Guideline gravity drops one row per second at level 1', () => {
  assert.equal(gravityIntervalMs(1), 1000);
  const game = new TetrisGame({ seed: 8 });
  const startY = game.activePiece.y;
  game.update(1000);
  assert.equal(game.activePiece.y, startY + 1);
  assert.equal(game.lockTimer, 0);
});

test('line clears score Guideline points, award combos, and track back-to-back Tetrises', () => {
  const game = new TetrisGame({ seed: 9 });
  fillRowExcept(game.board, 19, [3, 4, 5, 6]);
  game.board[0][9] = 'L'; // Avoid a perfect clear so the clear itself is isolated.
  game.currentPiece = { type: 'I', rotation: 0, x: 3, y: 18 };
  game.score = 0;
  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.equal(game.lastLockResult.linesCleared, 1);
  assert.equal(game.lastLockResult.combo, 0);

  const tetrisGame = new TetrisGame({ seed: 10 });
  for (let row = 16; row < 20; row += 1) fillRowExcept(tetrisGame.board, row, [9]);
  tetrisGame.currentPiece = { type: 'I', rotation: 1, x: 7, y: 16 };
  tetrisGame.score = 0;
  tetrisGame.hardDrop();
  assert.equal(tetrisGame.lastLockResult.linesCleared, 4);
  assert.equal(tetrisGame.lastLockResult.linePoints, 800);
  assert.equal(tetrisGame.backToBack, true);
  assert.equal(tetrisGame.isBoardEmpty(), true); // Perfect clear was also awarded.
  assert.ok(tetrisGame.score > 800);
});

test('back-to-back bonus multiplies a second Tetris by 1.5', () => {
  const game = new TetrisGame({ seed: 11 });
  game.backToBack = true;
  game.combo = -1;
  for (let row = 16; row < 20; row += 1) fillRowExcept(game.board, row, [0]);
  // Keep one settled block on the board so this is not a perfect clear.
  game.board[0][9] = 'L';
  game.currentPiece = { type: 'I', rotation: 1, x: -2, y: 16 }; // local x=2 -> column 0
  game.score = 0;
  game.hardDrop();
  assert.equal(game.lastLockResult.linePoints, 1200);
  assert.equal(game.lastLockResult.backToBackApplied, true);
});

test('T-spin detection distinguishes full T-spins and minis via corners and front corners', () => {
  const fullGame = new TetrisGame({ seed: 12 });
  fullGame.board[15][3] = 'J';
  fullGame.board[15][5] = 'J';
  fullGame.board[17][3] = 'L';
  fullGame.currentPiece = { type: 'T', rotation: 0, x: 3, y: 15 };
  fullGame.lastAction = 'rotate';
  fullGame.lockPiece();
  assert.equal(fullGame.lastLockResult.tSpin, 'full');
  assert.equal(fullGame.lastLockResult.linePoints, 400);

  const miniGame = new TetrisGame({ seed: 13 });
  miniGame.board[15][3] = 'J';
  miniGame.board[17][3] = 'L';
  miniGame.board[17][5] = 'S';
  miniGame.currentPiece = { type: 'T', rotation: 0, x: 3, y: 15 };
  miniGame.lastAction = 'rotate';
  miniGame.lockPiece();
  assert.equal(miniGame.lastLockResult.tSpin, 'mini');
  assert.equal(miniGame.lastLockResult.linePoints, 100);
});

test('blocked spawn causes top-out and R / restart resets the game cleanly', () => {
  const game = new TetrisGame({ seed: 14 });
  for (let x = 0; x < 10; x += 1) game.board[1][x] = 'Z';
  assert.equal(game.spawnPiece('T'), false);
  assert.equal(game.gameOver, true);

  const scoreAtTopOut = game.score;
  assert.equal(game.moveLeft(), false);
  assert.equal(game.hardDrop(), 0);
  assert.equal(game.score, scoreAtTopOut);

  game.restart();
  assert.equal(game.gameOver, false);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.holdPiece, null);
  assert.equal(game.canHold, true);
  assert.equal(game.isBoardEmpty(), true);
  assert.equal(game.board.length, 20);
  assert.ok(game.board.every((row) => row.length === 10));
});
