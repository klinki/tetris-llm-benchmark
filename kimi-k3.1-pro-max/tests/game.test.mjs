import test from 'node:test';
import assert from 'node:assert/strict';

import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HIDDEN_ROWS,
  LOCK_DELAY,
  NEXT_QUEUE_SIZE,
  TOTAL_ROWS,
  SevenBag,
  TetrisGame,
  createEmptyBoard,
  gravityForLevel,
  scoreForClear,
} from '../dist/game.js';
import { cellsFor, createPiece, PIECE_TYPES } from '../dist/pieces.js';

const makeGame = () => new TetrisGame(() => 0.371);

function prepareSingleLine(game) {
  game.board = createEmptyBoard();
  const bottom = TOTAL_ROWS - 1;
  for (let x = 0; x < BOARD_WIDTH - 1; x += 1) game.board[bottom][x] = 'J';
  game.active = { type: 'I', rotation: 1, x: 7, y: TOTAL_ROWS - 4 };
  game.lastAction = null;
}

function prepareTetris(game) {
  game.board = createEmptyBoard();
  for (let y = TOTAL_ROWS - 4; y < TOTAL_ROWS; y += 1) {
    for (let x = 0; x < BOARD_WIDTH - 1; x += 1) game.board[y][x] = 'J';
  }
  game.active = { type: 'I', rotation: 1, x: 7, y: TOTAL_ROWS - 4 };
  game.lastAction = null;
}

test('board has ten columns, twenty visible rows, and two hidden spawn rows', () => {
  const board = createEmptyBoard();
  assert.equal(BOARD_WIDTH, 10);
  assert.equal(BOARD_HEIGHT, 20);
  assert.equal(HIDDEN_ROWS, 2);
  assert.equal(board.length, TOTAL_ROWS);
  assert.ok(board.every((row) => row.length === BOARD_WIDTH && row.every((cell) => cell === null)));
});

test('7-bag randomizer deals every piece exactly once per bag', () => {
  const bag = new SevenBag(() => 0.613);
  const dealt = Array.from({ length: 35 }, () => bag.take());
  for (let start = 0; start < dealt.length; start += 7) {
    assert.deepEqual([...dealt.slice(start, start + 7)].sort(), [...PIECE_TYPES].sort());
  }
});

test('a new game starts with a piece, five previews, and an empty hold', () => {
  const game = makeGame();
  assert.ok(game.active);
  assert.equal(game.queue.length, NEXT_QUEUE_SIZE);
  assert.equal(game.held, null);
  assert.equal(game.canHold, true);
  assert.equal(game.gameOver, false);
  assert.equal(game.collides(game.active), false);
});

test('movement is bounded by the playfield walls', () => {
  const game = makeGame();
  game.active = createPiece('T', 0, 4);
  assert.equal(game.moveLeft(), false);
  assert.equal(game.active.x, 0);
  assert.equal(game.moveRight(), true);
  assert.equal(game.active.x, 1);
  game.active = { type: 'I', rotation: 1, x: 7, y: 4 };
  assert.equal(game.moveRight(), false);
});

test('SRS rotation applies a wall kick when the first position is blocked', () => {
  const game = makeGame();
  game.active = { type: 'T', rotation: 1, x: -1, y: 4 };
  assert.equal(game.collides(game.active), false);
  assert.equal(game.rotateClockwise(), true);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0);
  assert.equal(game.collides(game.active), false);
});

test('ghost piece lands exactly where hard drop locks the tetromino', () => {
  const game = makeGame();
  const active = game.active;
  const initialY = active.y;
  const ghost = game.getGhostPiece();
  assert.ok(ghost.y > initialY);
  const expectedCells = cellsFor(ghost);
  const distance = game.hardDrop();
  assert.equal(distance, ghost.y - initialY);
  assert.equal(game.score, distance * 2);
  for (const { x, y } of expectedCells) assert.equal(game.board[y][x], active.type);
});

test('hold is limited to once per piece and swapping does not consume the queue', () => {
  const game = makeGame();
  const first = game.active.type;
  const second = game.queue[0];
  assert.equal(game.holdPiece(), true);
  assert.equal(game.held, first);
  assert.equal(game.active.type, second);
  assert.equal(game.canHold, false);
  assert.equal(game.holdPiece(), false);
  game.hardDrop();
  assert.equal(game.canHold, true);
  const outgoing = game.active.type;
  const queueBeforeSwap = [...game.queue];
  assert.equal(game.holdPiece(), true);
  assert.equal(game.active.type, first);
  assert.equal(game.held, outgoing);
  assert.deepEqual(game.queue, queueBeforeSwap);
});

test('soft drop awards one point per cell, including held soft-drop gravity', () => {
  const game = makeGame();
  game.active = createPiece('T', 3, 3);
  assert.equal(game.softDrop(), true);
  assert.equal(game.active.y, 4);
  assert.equal(game.score, 1);
  game.setSoftDrop(true);
  game.update(50);
  assert.equal(game.active.y, 5);
  assert.equal(game.score, 2);
});

test('normal gravity follows the level table', () => {
  const game = makeGame();
  game.active = createPiece('T', 3, 3);
  const before = game.active.y;
  game.update(gravityForLevel(1) - 1);
  assert.equal(game.active.y, before);
  game.update(1);
  assert.equal(game.active.y, before + 1);
});

test('grounded pieces lock only after the 500ms lock delay', () => {
  const game = makeGame();
  const grounded = createPiece('T', 3, TOTAL_ROWS - 2);
  game.active = grounded;
  game.update(LOCK_DELAY - 1);
  assert.equal(game.active, grounded);
  game.update(1);
  assert.notEqual(game.active, grounded);
  assert.ok(game.board[TOTAL_ROWS - 1].includes('T'));
});

test('a single line uses Guideline scoring and ten lines advance the level', () => {
  const game = makeGame();
  game.lines = 9;
  prepareSingleLine(game);
  assert.equal(game.lockPiece(), 1);
  assert.equal(game.score, 100);
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.board[TOTAL_ROWS - 1].filter(Boolean).length, 1);
});

test('four-line clears score a Tetris and enable back-to-back bonus scoring', () => {
  const game = makeGame();
  prepareTetris(game);
  assert.equal(game.lockPiece(), 4);
  assert.equal(game.score, 800);
  assert.equal(game.lines, 4);
  assert.equal(game.backToBack, true);
  assert.equal(scoreForClear(4, 1, null, true), 1200);
  assert.equal(scoreForClear(2, 3), 900);
});

test('pause freezes gravity, elapsed time, and player actions', () => {
  const game = makeGame();
  const before = { ...game.active };
  game.togglePause();
  game.update(5000);
  assert.deepEqual(game.active, before);
  assert.equal(game.elapsed, 0);
  assert.equal(game.moveLeft(), false);
  game.resume();
  game.update(1000);
  assert.equal(game.active.y, before.y + 1);
});

test('a blocked spawn tops out and rejects further input', () => {
  const game = makeGame();
  const nextPiece = createPiece(game.queue[0]);
  for (const { x, y } of cellsFor(nextPiece)) game.board[y][x] = 'J';
  game.lockPiece();
  assert.equal(game.gameOver, true);
  assert.equal(game.lastEvent.kind, 'gameover');
  assert.equal(game.moveLeft(), false);
  assert.equal(game.hardDrop(), 0);
  const score = game.score;
  game.update(10000);
  assert.equal(game.score, score);
});

test('restart resets transient state but preserves board dimensions', () => {
  const game = makeGame();
  game.hardDrop();
  game.holdPiece();
  game.togglePause();
  game.restart();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.held, null);
  assert.equal(game.paused, false);
  assert.equal(game.gameOver, false);
  assert.equal(game.board.length, TOTAL_ROWS);
  assert.equal(game.queue.length, NEXT_QUEUE_SIZE);
});
