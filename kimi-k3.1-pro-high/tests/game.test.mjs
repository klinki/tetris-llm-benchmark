import assert from 'node:assert/strict';
import test from 'node:test';
import { BOARD_COLUMNS, BOARD_ROWS, HIDDEN_ROWS } from '../dist/constants.js';
import { Game } from '../dist/game.js';
import { SevenBag } from '../dist/randomizer.js';

function fixedRandom() {
  return 0.42;
}

function emptyRow() {
  return Array(BOARD_COLUMNS).fill(null);
}

test('7-bag contains every piece exactly once in each bag', () => {
  const bag = new SevenBag(fixedRandom);
  const first = Array.from({ length: 7 }, () => bag.next()).sort();
  const second = Array.from({ length: 7 }, () => bag.next()).sort();
  const expected = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
  assert.deepEqual(first, expected);
  assert.deepEqual(second, expected);
});

test('game exposes a five-piece next queue and a legal spawn', () => {
  const game = new Game(fixedRandom);
  assert.equal(game.queue.length, 5);
  assert.equal(game.gameOver, false);
  assert.equal(game.board.length, BOARD_ROWS);
  assert.ok(game.active);
});

test('soft and hard drops award Guideline points', () => {
  const soft = new Game(fixedRandom);
  const startY = soft.active.y;
  assert.equal(soft.softDrop(), true);
  assert.equal(soft.active.y, startY + 1);
  assert.equal(soft.score, 1);

  const hard = new Game(fixedRandom);
  const distance = hard.hardDrop();
  assert.ok(distance > 0);
  assert.equal(hard.score, distance * 2);
});

test('single line clear scores 100 times the current level', () => {
  const game = new Game(fixedRandom);
  game.active = { type: 'T', rotation: 0, x: 3, y: 1 };
  game.board[BOARD_ROWS - 1] = emptyRow().map((_, x) => (x >= 3 && x <= 5 ? null : 'J'));
  const distance = game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100 + distance * 2);
  assert.equal(game.lastAction, 'Single');
});

test('hold is limited to once per placed piece and swaps correctly', () => {
  const game = new Game(fixedRandom);
  const original = game.active.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.held, original);
  assert.equal(game.canHold, false);
  assert.equal(game.holdPiece(), false);
  game.hardDrop();
  assert.equal(game.canHold, true);
  const outgoing = game.active.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.active.type, original);
  assert.equal(game.held, outgoing);
});

test('SRS rotation uses a floor kick when the basic rotation collides', () => {
  const game = new Game(fixedRandom);
  game.active = { type: 'T', rotation: 0, x: 3, y: BOARD_ROWS - 2 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 1);
  assert.equal(game.active.y, BOARD_ROWS - 3);
});

test('ghost piece lands at the same height as a hard drop', () => {
  const game = new Game(fixedRandom);
  const expectedY = game.getGhostPiece().y;
  game.hardDrop();
  const settled = game.board.flat().filter(Boolean);
  assert.equal(settled.length, 4);
  assert.equal(expectedY, BOARD_ROWS - 2);
});

test('gravity follows the level formula and lock delay lasts 500ms', () => {
  const game = new Game(fixedRandom);
  const startY = game.active.y;
  game.update(999);
  assert.equal(game.active.y, startY);
  game.update(1);
  assert.equal(game.active.y, startY + 1);

  game.active = { type: 'T', rotation: 0, x: 3, y: BOARD_ROWS - 2 };
  game.update(499);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  game.update(1);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('a blocked spawn tops out and R-style restart resets the game', () => {
  const game = new Game(fixedRandom);
  game.held = 'T';
  game.board[HIDDEN_ROWS][4] = 'Z';
  game.holdPiece();
  assert.equal(game.gameOver, true);
  game.restart();
  assert.equal(game.gameOver, false);
  assert.equal(game.score, 0);
  assert.equal(game.held, null);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
});
