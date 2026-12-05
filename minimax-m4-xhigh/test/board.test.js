import assert from 'node:assert/strict';
import test from 'node:test';
import { Board } from '../dist/board.js';
import { BOARD_HEIGHT, BOARD_WIDTH } from '../dist/constants.js';
import { fillRow } from './helpers.js';

test('an empty field only blocks at the walls and the floor', () => {
  const board = new Board();
  assert.equal(board.isEmpty(), true);
  assert.equal(board.isBlocked(0, 0), false);
  assert.equal(board.isBlocked(-1, 5), true);
  assert.equal(board.isBlocked(BOARD_WIDTH, 5), true);
  assert.equal(board.isBlocked(0, BOARD_HEIGHT), true);
  assert.equal(board.isBlocked(0, -1), false, 'the space above the field is open');
});

test('a settled piece blocks its cells', () => {
  const board = new Board();
  board.lock([[3, 39], [4, 39]], 'T');
  assert.equal(board.at(3, 39), 'T');
  assert.equal(board.at(4, 39), 'T');
  assert.equal(board.at(5, 39), null);
  assert.equal(board.collides([[4, 39]]), true);
  assert.equal(board.collides([[5, 39]]), false);
  assert.equal(board.isEmpty(), false);
});

test('a full row is cleared and the rows above drop', () => {
  const board = new Board();
  fillRow(board, 39);
  board.lock([[0, 38], [1, 38]], 'I');
  assert.equal(board.clearFullRows(), 1);
  assert.equal(board.at(0, 39), 'I');
  assert.equal(board.at(1, 39), 'I');
  assert.equal(board.at(2, 39), null);
  assert.equal(board.at(0, 38), null);
});

test('four full rows clear at once', () => {
  const board = new Board();
  for (let row = 36; row < 40; row++) fillRow(board, row);
  board.lock([[0, 35]], 'Z');
  assert.equal(board.clearFullRows(), 4);
  assert.equal(board.at(0, 39), 'Z');
  assert.equal(board.isEmpty(), false);
});

test('a row with a gap is left alone', () => {
  const board = new Board();
  fillRow(board, 39, [4]);
  fillRow(board, 38, [0]);
  assert.equal(board.clearFullRows(), 0);
  assert.equal(board.at(4, 39), null);
});

test('reset empties the field', () => {
  const board = new Board();
  fillRow(board, 39);
  board.reset();
  assert.equal(board.isEmpty(), true);
});
