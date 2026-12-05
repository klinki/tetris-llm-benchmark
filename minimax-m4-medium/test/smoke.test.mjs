import assert from 'node:assert/strict';
import test from 'node:test';

import { COLS, HIDDEN_ROWS, ROWS, SPAWN_X, SPAWN_Y } from '../dist/constants.js';
import { Tetris, gravitySeconds } from '../dist/game.js';
import { PIECE_TYPES, getCells } from '../dist/pieces.js';
import { Bag, mulberry32 } from '../dist/randomizer.js';

const BOTTOM = ROWS - 1;

/** Fills a row, leaving the listed columns empty. */
function fillRow(game, y, except = []) {
  for (let x = 0; x < COLS; x++) {
    if (!except.includes(x)) game.board.set(x, y, 1);
  }
}

/** Places a piece directly, bypassing the spawn logic. */
function place(game, type, rot, x, y) {
  game.current = { type, rot, x, y };
}

test('7-bag randomizer deals every piece once per bag', () => {
  const bag = new Bag(mulberry32(7));
  for (let round = 0; round < 5; round++) {
    const dealt = Array.from({ length: 7 }, () => bag.next());
    assert.equal(new Set(dealt).size, 7);
  }
});

test('every piece has four cells in every rotation', () => {
  for (const type of PIECE_TYPES) {
    for (let rot = 0; rot < 4; rot++) {
      const cells = getCells(type, rot);
      assert.equal(cells.length, 4);
      assert.equal(new Set(cells.map(([x, y]) => `${x},${y}`)).size, 4);
    }
  }
});

test('a piece spawns in the middle at the top of the field', () => {
  const game = new Tetris(1);
  assert.equal(game.current.x, SPAWN_X);
  assert.equal(game.current.y, SPAWN_Y);
  assert.equal(game.status, 'playing');
  assert.equal(game.queue.length, 5);
});

test('gravity moves the piece down one row per interval', () => {
  const game = new Tetris(1);
  const start = game.current.y;
  game.update(gravitySeconds(1) / 2);
  assert.equal(game.current.y, start);
  game.update(gravitySeconds(1) / 2 + 0.01);
  assert.equal(game.current.y, start + 1);
});

test('gravity gets faster with every level', () => {
  for (let level = 1; level < 20; level++) {
    assert.ok(gravitySeconds(level + 1) < gravitySeconds(level));
  }
});

test('pieces cannot leave the playfield sideways', () => {
  const game = new Tetris(1);
  place(game, 'T', 0, SPAWN_X, SPAWN_Y);
  for (let i = 0; i < 20; i++) game.move(-1);
  assert.equal(game.current.x, 0);
  for (let i = 0; i < 20; i++) game.move(1);
  assert.equal(game.current.x, COLS - 3);
});

test('rotating four times returns the piece to its spawn orientation', () => {
  const game = new Tetris(1);
  place(game, 'J', 0, SPAWN_X, SPAWN_Y);
  for (let i = 0; i < 4; i++) assert.ok(game.rotate(1));
  assert.equal(game.current.rot, 0);
  assert.deepEqual(game.current, { type: 'J', rot: 0, x: SPAWN_X, y: SPAWN_Y });
});

test('counter-clockwise rotation undoes clockwise rotation', () => {
  const game = new Tetris(1);
  place(game, 'S', 0, SPAWN_X, SPAWN_Y);
  game.rotate(1);
  const clockwise = { ...game.current };
  game.rotate(-1);
  assert.equal(game.current.rot, 0);
  assert.equal(game.current.x, clockwise.x);
  assert.equal(game.current.y, clockwise.y);
});

test('the O piece does not move when rotated', () => {
  const game = new Tetris(1);
  place(game, 'O', 0, SPAWN_X, SPAWN_Y);
  game.rotate(1);
  assert.deepEqual(game.current, { type: 'O', rot: 1, x: SPAWN_X, y: SPAWN_Y });
});

test('wall kicks let the I piece rotate against the left wall', () => {
  const game = new Tetris(1);
  place(game, 'I', 1, -2, 10); // vertical, hugging column 0
  assert.ok(game.rotate(1));
  assert.equal(game.current.rot, 2);
  assert.equal(game.current.x, 0);
});

test('the ghost piece shows the hard drop landing row', () => {
  const game = new Tetris(1);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  assert.equal(game.ghostY(), BOTTOM - 1);
});

test('hard drop locks the piece and scores two points per row', () => {
  const game = new Tetris(1);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  game.hardDrop();
  assert.equal(game.score, 2 * (BOTTOM - 1 - SPAWN_Y));
  assert.notEqual(game.board.get(SPAWN_X, BOTTOM), 0);
  assert.equal(game.current.y, SPAWN_Y); // the next piece has spawned
});

test('soft drop scores one point per row', () => {
  const game = new Tetris(1);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  game.softDropping = true;
  game.update(0.05);
  assert.equal(game.current.y, SPAWN_Y + 1);
  assert.equal(game.score, 1);
});

test('a piece locks only after the lock delay has passed', () => {
  const game = new Tetris(1);
  place(game, 'O', 0, 3, BOTTOM - 1); // resting on the floor
  game.update(0.4);
  assert.equal(game.board.get(4, BOTTOM), 0);
  game.update(0.2);
  assert.notEqual(game.board.get(4, BOTTOM), 0);
});

test('moving while resting resets the lock delay, up to 15 times', () => {
  const game = new Tetris(1);
  place(game, 'O', 0, 3, BOTTOM - 1);
  for (let i = 0; i < 15; i++) {
    game.update(0.4);
    assert.ok(game.move(i % 2 === 0 ? 1 : -1));
  }
  assert.equal(game.board.get(4, BOTTOM), 0);
  assert.equal(game.board.get(5, BOTTOM), 0);
  assert.equal(game.current.type, 'O');

  // The allowance is used up, so the next moves no longer delay the lock.
  game.update(0.4);
  assert.ok(game.move(1));
  game.update(0.4);
  assert.notEqual(game.board.get(6, BOTTOM), 0);
});

test('a single line clear scores 100 points', () => {
  const game = new Tetris(1);
  game.board.set(0, 30, 1); // keeps the board from being a perfect clear
  fillRow(game, BOTTOM, [3, 4, 5, 6]);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  game.hardDrop();
  assert.equal(game.status, 'clearing');
  assert.deepEqual(game.clearingRows, [BOTTOM]);
  game.update(0.25);
  assert.equal(game.status, 'playing');
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100 + 2 * (BOTTOM - 1 - SPAWN_Y));
  assert.equal(game.board.get(0, BOTTOM), 0);
});

test('a tetris scores 800 points and sets back-to-back', () => {
  const game = new Tetris(1);
  game.board.set(5, 30, 1);
  for (let y = BOTTOM - 3; y <= BOTTOM; y++) fillRow(game, y, [0]);
  place(game, 'I', 1, -2, SPAWN_Y); // vertical in column 0
  game.hardDrop();
  assert.equal(game.clearingRows.length, 4);
  game.update(0.25);
  assert.equal(game.lines, 4);
  assert.equal(game.backToBack, true);
  assert.equal(game.score, 800 + 2 * (BOTTOM - 3 - SPAWN_Y));
});

test('back-to-back tetrises are worth 1.5 times as much', () => {
  const game = new Tetris(1);
  for (let round = 0; round < 2; round++) {
    game.board.set(5, 30, 1);
    for (let y = BOTTOM - 3; y <= BOTTOM; y++) fillRow(game, y, [0]);
    place(game, 'I', 1, -2, SPAWN_Y);
    game.hardDrop();
    game.update(0.25);
  }
  // 800 + 1200 for the two tetrises, 50 for the combo, plus both hard drops.
  assert.equal(game.score, 800 + 1200 + 50 + 2 * 2 * (BOTTOM - 3 - SPAWN_Y));
});

test('consecutive line clears build a combo', () => {
  const game = new Tetris(1);
  const drops = [];
  for (let round = 0; round < 2; round++) {
    game.board.set(0, 30, 1);
    fillRow(game, BOTTOM, [3, 4, 5, 6]);
    place(game, 'I', 0, SPAWN_X, SPAWN_Y);
    const before = game.score;
    game.hardDrop();
    drops.push(game.score - before - 2 * (BOTTOM - 1 - SPAWN_Y));
    game.update(0.25);
  }
  assert.deepEqual(drops, [100, 150]); // 100 for the line, 50 for the combo
  assert.equal(game.combo, 1);
});

test('clearing the whole board awards a perfect clear bonus', () => {
  const game = new Tetris(1);
  fillRow(game, BOTTOM, [3, 4, 5, 6]);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  game.hardDrop();
  game.update(0.25);
  assert.equal(game.score, 100 + 800 + 2 * (BOTTOM - 1 - SPAWN_Y));
});

test('the level rises after every ten lines', () => {
  const game = new Tetris(1);
  for (let round = 0; round < 10; round++) {
    fillRow(game, BOTTOM, [3, 4, 5, 6]);
    place(game, 'I', 0, SPAWN_X, SPAWN_Y);
    game.hardDrop();
    game.update(0.25);
  }
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test('hold swaps the piece and is allowed once per piece', () => {
  const game = new Tetris(1);
  const first = game.current.type;
  const second = game.queue[0];
  const third = game.queue[1];
  assert.ok(game.hold());
  assert.equal(game.held, first);
  assert.equal(game.current.type, second);
  assert.equal(game.hold(), false);
  assert.equal(game.current.type, second);

  game.hardDrop(); // locks `second`, `third` spawns
  assert.equal(game.current.type, third);
  assert.ok(game.hold());
  assert.equal(game.current.type, first);
  assert.equal(game.held, third);
});

test('a rotation into three corners is a T-spin', () => {
  const game = new Tetris(1);
  game.board.set(6, BOTTOM - 2, 1);
  game.board.set(6, BOTTOM, 1);
  game.board.set(4, BOTTOM, 1);
  place(game, 'T', 0, 4, BOTTOM - 2);
  assert.ok(game.rotate(1));
  assert.equal(game.current.rot, 1);
  game.hardDrop();
  assert.equal(game.score, 400);
});

test('the game ends when a new piece cannot spawn', () => {
  const game = new Tetris(1);
  fillRow(game, HIDDEN_ROWS - 1, [9]);
  fillRow(game, HIDDEN_ROWS, [9]);
  place(game, 'O', 0, 3, BOTTOM - 1);
  game.hardDrop();
  assert.equal(game.status, 'over');
});

test('the game ends when a piece locks above the visible field', () => {
  const game = new Tetris(1);
  fillRow(game, HIDDEN_ROWS - 1, [4, 5, 9]);
  game.board.set(4, HIDDEN_ROWS, 1);
  game.board.set(5, HIDDEN_ROWS, 1);
  place(game, 'O', 0, 3, HIDDEN_ROWS - 2);
  game.hardDrop();
  assert.equal(game.status, 'over');
});

test('restart clears the board and the score', () => {
  const game = new Tetris(1);
  game.hardDrop();
  game.restart();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.status, 'playing');
  assert.ok(game.board.isEmpty());
});
