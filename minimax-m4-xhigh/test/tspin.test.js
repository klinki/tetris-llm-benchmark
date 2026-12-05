import assert from 'node:assert/strict';
import test from 'node:test';
import { Board } from '../dist/board.js';
import { detectTSpin, LAST_KICK } from '../dist/tspin.js';

/** A T at column 3, row 37: its corners are (3,37), (5,37), (3,39) and (5,39). */
const piece = (rotation) => ({ type: 'T', rotation, x: 3, y: 37 });

test('a T whose last move was not a turn is never a T-spin', () => {
  const board = new Board();
  board.lock([[3, 37], [3, 39], [5, 39]], 'O');
  assert.equal(detectTSpin(board, piece(2), false, 0), 'none');
});

test('three filled corners with both front corners filled is a full T-spin', () => {
  const board = new Board();
  board.lock([[3, 37], [3, 39], [5, 39]], 'O');
  // Pointing down, the T faces the two filled corners on the bottom row.
  assert.equal(detectTSpin(board, piece(2), true, 0), 'full');
});

test('three filled corners with one front corner filled is a mini T-spin', () => {
  const board = new Board();
  board.lock([[3, 37], [3, 39], [5, 39]], 'O');
  // Pointing up, only the top-left corner it faces is filled.
  assert.equal(detectTSpin(board, piece(0), true, 0), 'mini');
});

test('a turn that only fitted with the last kick counts in full', () => {
  const board = new Board();
  board.lock([[3, 37], [3, 39], [5, 39]], 'O');
  assert.equal(detectTSpin(board, piece(0), true, LAST_KICK), 'full');
});

test('two filled corners are not a T-spin', () => {
  const board = new Board();
  board.lock([[3, 39], [5, 39]], 'O');
  assert.equal(detectTSpin(board, piece(2), true, 0), 'none');
});

test('only a T can be a T-spin', () => {
  const board = new Board();
  board.lock([[3, 37], [3, 39], [5, 39]], 'O');
  const other = { type: 'L', rotation: 2, x: 3, y: 37 };
  assert.equal(detectTSpin(board, other, true, 0), 'none');
});
