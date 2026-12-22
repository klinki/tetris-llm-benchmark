import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Bag } from '../dist/bag.js';
import { Board, BUFFER_HEIGHT, HEIGHT, WIDTH } from '../dist/board.js';
import { Game, LOCK_DELAY, MAX_LOCK_RESETS } from '../dist/game.js';
import { PIECE_TYPES } from '../dist/pieces.js';
import { Scoring } from '../dist/scoring.js';

const piece = (type, x, y, rotation = 0) => ({ type, x, y, rotation });

/** Fills the bottom rows from strings, where '#' is a block. */
function fill(board, rows) {
  rows.forEach((row, i) => [...row].forEach((c, x) => {
    if (c === '#') board.set(x, HEIGHT - rows.length + i, 'J');
  }));
}

test('each bag holds all seven pieces', () => {
  const bag = new Bag();
  for (let i = 0; i < 20; i++) {
    const seven = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(seven.sort(), [...PIECE_TYPES].sort());
  }
});

test('walls stop movement and four rotations return to the start', () => {
  for (let i = 0; i < 7; i++) {
    const game = new Game();
    const start = { ...game.active };
    for (let r = 0; r < 4; r++) assert.ok(game.rotate(1));
    assert.deepEqual(game.active, start);
    while (game.move(-1));
    assert.equal(game.move(-1), false);
  }
});

test('I piece wall kicks off the left wall', () => {
  const game = new Game();
  game.active = piece('I', -2, 25, 1); // vertical, in column 0
  assert.ok(game.rotate(1));
  assert.equal(game.active.x, 0);
});

test('hard drop scores two per cell and locks', () => {
  const game = new Game();
  const distance = game.ghost.y - game.active.y;
  game.hardDrop();
  assert.equal(game.scoring.score, distance * 2);
  assert.equal(game.board.isEmpty(), false);
});

test('hold swaps once per piece', () => {
  const game = new Game();
  const first = game.active.type;
  game.hold();
  assert.equal(game.held, first);
  const second = game.active.type;
  game.hold();
  assert.equal(game.active.type, second);
  game.hardDrop();
  game.hold();
  assert.equal(game.active.type, first);
});

test('lock delay is reset by moves, but only a limited number of times', () => {
  const game = new Game();
  game.active = game.ghost;
  game.update(LOCK_DELAY - 1);
  assert.ok(game.board.isEmpty());
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    assert.ok(game.board.isEmpty());
    game.move(i % 2 ? 1 : -1);
    game.update(1);
  }
  assert.equal(game.board.isEmpty(), false);
});

test('gravity follows the level curve', () => {
  const game = new Game();
  const { y } = game.active;
  game.update(999);
  assert.equal(game.active.y, y);
  game.update(1);
  assert.equal(game.active.y, y + 1);
});

test('full rows are cleared and the rest shifts down', () => {
  const board = new Board();
  fill(board, ['#.........', '##########']);
  assert.equal(board.clearLines(), 1);
  assert.equal(board.get(0, HEIGHT - 1), 'J');
  assert.equal(board.get(1, HEIGHT - 1), null);
});

test('T-Spin double is detected', () => {
  const game = new Game();
  fill(game.board, [
    '###.......',
    '##...#####',
    '###.######',
  ]);
  game.active = piece('T', 2, HEIGHT - 3, 1);
  assert.ok(game.rotate(1));
  game.update(LOCK_DELAY);
  assert.equal(game.scoring.lines, 2);
  assert.equal(game.message, 'T-Spin Double');
  assert.equal(game.scoring.score, 1200);
});

test('back-to-back, combo and perfect clear scoring', () => {
  const scoring = new Scoring();
  scoring.addLock(4, 'none', false);
  assert.equal(scoring.score, 800);
  scoring.addLock(4, 'none', false);
  assert.equal(scoring.score, 800 + 1200 + 50);
  const perfect = new Scoring();
  perfect.addLock(1, 'none', true);
  assert.equal(perfect.score, 900);
});

test('level rises every ten lines and speeds gravity up', () => {
  const scoring = new Scoring();
  const slow = scoring.gravityInterval;
  for (let i = 0; i < 3; i++) scoring.addLock(4, 'none', false);
  assert.equal(scoring.level, 2);
  assert.ok(scoring.gravityInterval < slow);
});

test('a blocked spawn ends the game', () => {
  const game = new Game();
  for (let y = BUFFER_HEIGHT - 2; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH - 1; x++) game.board.set(x, y, 'J');
  }
  game.hold();
  assert.equal(game.status, 'over');
  assert.equal(game.move(1), false);
});
