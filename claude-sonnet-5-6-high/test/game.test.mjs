// Headless smoke tests for the game logic, run against the compiled output.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bag } from '../dist/bag.js';
import { COLUMNS, HIDDEN_ROWS, LOCK_DELAY, ROWS } from '../dist/config.js';
import { Game } from '../dist/game.js';
import { Input } from '../dist/input.js';
import { PIECE_TYPES, cellsOf } from '../dist/pieces.js';
import { scoreLock } from '../dist/scoring.js';

/** A game whose active piece is replaced with the given one. */
function gameWith(type, position = {}) {
  const game = new Game(() => 0.5);
  game.active = { type, rotation: 0, x: 3, y: HIDDEN_ROWS, ...position };
  return game;
}

/** Fills the bottom rows from a picture: '#' is a block, anything else is empty. */
function fill(game, picture) {
  picture.forEach((line, index) => {
    [...line].forEach((mark, x) => {
      if (mark === '#') game.board.set(x, ROWS - picture.length + index, 'L');
    });
  });
}

test('every bag of seven holds each piece once', () => {
  const bag = new Bag();
  for (let i = 0; i < 20; i++) {
    const seven = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(seven.sort(), [...PIECE_TYPES].sort());
  }
});

test('four rotations bring every piece back to its spawn shape', () => {
  for (const type of PIECE_TYPES) {
    const game = gameWith(type);
    const spawn = { ...game.active };
    for (let i = 0; i < 4; i++) assert.ok(game.rotate(1));
    assert.deepEqual(game.active, spawn);
    assert.equal(cellsOf(type, 1).length, 4);
  }
});

test('walls stop movement', () => {
  const game = gameWith('O');
  while (game.move(-1));
  assert.equal(game.active.x, 0);
  while (game.move(1));
  assert.equal(game.active.x, COLUMNS - 2);
});

test('rotation kicks away from a wall', () => {
  const game = gameWith('I', { rotation: 1, x: -2 });
  assert.ok(game.board.fits(game.active));
  assert.ok(game.rotate(1));
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0);
});

test('hard drop lands on the floor and scores two points per row', () => {
  const game = gameWith('O', { x: 0 });
  const distance = game.ghostY - game.active.y;
  game.hardDrop();
  assert.equal(game.score, 2 * distance);
  assert.equal(game.board.get(0, ROWS - 1), 'O');
  assert.equal(game.board.get(1, ROWS - 2), 'O');
});

test('a vertical I clears four rows, and a perfect clear is awarded', () => {
  const game = gameWith('I', { rotation: 1, x: -2 });
  fill(game, Array(4).fill('.#########'));
  const distance = game.ghostY - game.active.y;
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.ok(game.board.isEmpty());
  assert.equal(game.score, 2 * distance + 800 + 2000);
});

test('a T twisted into a slot scores a T-spin double', () => {
  const game = gameWith('T', { rotation: 1, x: 0, y: ROWS - 3 });
  fill(game, ['#.........', '...#######', '#.########']);
  assert.ok(game.rotate(1));
  game.hardDrop();
  assert.equal(game.lines, 2);
  assert.match(game.message, /T-Spin Double/);
  assert.equal(game.score, 1200);
});

test('scoring rewards back-to-back clears and combos, scaled by level', () => {
  const base = { tSpin: 'none', level: 2, perfectClear: false, combo: -1, backToBack: false };
  const first = scoreLock({ ...base, lines: 4 });
  assert.equal(first.points, 1600);

  const second = scoreLock({ ...base, ...first, lines: 4 });
  assert.equal(second.points, (1200 + 50) * 2);

  const single = scoreLock({ ...base, ...second, lines: 1 });
  assert.equal(single.backToBack, false);

  const miss = scoreLock({ ...base, ...second, lines: 0 });
  assert.equal(miss.combo, -1);
  assert.equal(miss.backToBack, true);
});

test('hold swaps once per drop', () => {
  const game = new Game();
  const first = game.active.type;
  const second = game.queue[0];
  game.hold();
  assert.equal(game.held, first);
  assert.equal(game.active.type, second);
  game.hold();
  assert.equal(game.active.type, second);
  game.hardDrop();
  game.hold();
  assert.equal(game.active.type, first);
});

test('gravity pulls the piece down and it locks after the delay', () => {
  const game = gameWith('O');
  game.update(1000);
  assert.equal(game.active.y, HIDDEN_ROWS + 1);

  game.active.y = ROWS - 2;
  game.update(LOCK_DELAY - 1);
  assert.equal(game.board.get(4, ROWS - 1), null);
  game.update(1);
  assert.equal(game.board.get(4, ROWS - 1), 'O');
});

test('moving restarts the lock delay only fifteen times', () => {
  const game = gameWith('O', { y: ROWS - 2 });
  let moves = 0;
  while (game.board.isEmpty()) {
    game.update(LOCK_DELAY - 1);
    if (game.board.isEmpty()) assert.ok(game.move(moves++ % 2 ? -1 : 1));
  }
  assert.equal(moves, 15);
});

test('soft drop scores one point per row', () => {
  const game = gameWith('O');
  game.setSoftDrop(true);
  game.update(0);
  assert.equal(game.active.y, HIDDEN_ROWS + 1);
  assert.equal(game.score, 1);
});

test('a blocked spawn ends the game and restart clears it', () => {
  const game = new Game();
  for (let y = HIDDEN_ROWS - 2; y < ROWS; y++) {
    for (let x = 1; x < COLUMNS; x++) game.board.set(x, y, 'L');
  }
  game.hold();
  assert.ok(game.over);
  assert.equal(game.move(1), false);

  game.restart();
  assert.equal(game.over, false);
  assert.ok(game.board.isEmpty());
  assert.equal(game.score, 0);
});

test('a held direction repeats after a delay and yields to the newer key', () => {
  const actions = [];
  const input = new Input((action) => actions.push(action));
  input.press('ArrowLeft', 'left');
  input.update(100);
  assert.deepEqual(actions, ['left']);
  input.update(80);
  assert.equal(actions.length, 2);

  input.press('ArrowRight', 'right');
  input.release('ArrowRight');
  actions.length = 0;
  input.update(200);
  assert.ok(actions.length > 0 && actions.every((action) => action === 'left'));

  input.release('ArrowLeft');
  actions.length = 0;
  input.update(500);
  assert.deepEqual(actions, []);
});
