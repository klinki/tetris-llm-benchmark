import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bag } from '../dist/bag.js';
import { Board, COLUMNS, TOTAL_ROWS } from '../dist/board.js';
import { Game, LOCK_DELAY, MAX_LOCK_RESETS } from '../dist/game.js';
import { PIECE_TYPES, rotationCandidates, shapeOf } from '../dist/pieces.js';
import { gravityInterval, Scoring } from '../dist/scoring.js';

const FLOOR = TOTAL_ROWS - 1;

/** Fills the bottom rows from a drawing where "#" is a block. */
function fillBottom(board, drawing) {
  drawing.forEach((line, index) => {
    const y = TOTAL_ROWS - drawing.length + index;
    [...line].forEach((char, x) => { board.rows[y][x] = char === '#' ? 'J' : null; });
  });
}

/** Game whose current piece is replaced with the given one. */
function gameWith(type, position = {}) {
  const game = new Game();
  game.piece = { type, rotation: 0, x: 3, y: 19, ...position };
  return game;
}

const blockCount = (game) => game.board.rows.flat().filter(Boolean).length;

test('bag deals every piece once per seven', () => {
  const bag = new Bag();
  for (let round = 0; round < 20; round++) {
    const dealt = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(dealt.sort(), [...PIECE_TYPES]);
  }
});

test('peeking does not change the order of pieces', () => {
  const bag = new Bag();
  const expected = [...bag.peek(10)];
  assert.deepEqual(Array.from({ length: 10 }, () => bag.next()), expected);
});

test('four rotations return each piece to its spawn state', () => {
  for (const type of PIECE_TYPES) {
    for (const direction of [1, -1]) {
      const start = { type, rotation: 0, x: 3, y: 20 };
      let piece = start;
      for (let i = 0; i < 4; i++) [piece] = rotationCandidates(piece, direction);
      assert.deepEqual(piece, start);
    }
  }
  const upright = [...shapeOf('I', 1)].sort((a, b) => a[1] - b[1]);
  assert.deepEqual(upright, [[2, 0], [2, 1], [2, 2], [2, 3]]);
});

test('wall kicks match the SRS tables', () => {
  const kicks = (type, rotation, direction) =>
    rotationCandidates({ type, rotation, x: 0, y: 0 }, direction).map(({ x, y }) => [x + 0, y + 0]);
  assert.deepEqual(kicks('T', 0, 1), [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]);
  assert.deepEqual(kicks('T', 0, -1), [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]);
  assert.deepEqual(kicks('I', 0, 1), [[0, 0], [-2, 0], [1, 0], [-2, 1], [1, -2]]);
  assert.deepEqual(kicks('I', 0, -1), [[0, 0], [-1, 0], [2, 0], [-1, -2], [2, 1]]);
});

test('a vertical piece kicks off the wall', () => {
  const game = gameWith('T', { rotation: 1, x: -1, y: 30 });
  game.rotate(1);
  assert.equal(game.piece.rotation, 2);
  assert.equal(game.piece.x, 0);
});

test('pieces stop at the walls', () => {
  const game = gameWith('T');
  for (let i = 0; i < 20; i++) game.move(-1);
  assert.equal(game.piece.x, 0);
  for (let i = 0; i < 20; i++) game.move(1);
  assert.equal(game.piece.x, COLUMNS - 3);
});

test('clears full rows and shifts the rest down', () => {
  const board = new Board();
  fillBottom(board, ['#.........', '##########', '.#........', '##########']);
  assert.equal(board.clearLines(), 2);
  assert.equal(board.rows.length, TOTAL_ROWS);
  assert.equal(board.rows[FLOOR][1], 'J');
  assert.equal(board.rows[FLOOR - 1][0], 'J');
  assert.equal(board.rows.flat().filter(Boolean).length, 2);
});

test('hard drop scores two points per row and locks', () => {
  const game = gameWith('O');
  game.hardDrop();
  assert.equal(game.scoring.score, 19 * 2);
  assert.equal(game.board.rows[FLOOR][4], 'O');
  assert.equal(game.board.rows[FLOOR][5], 'O');
});

test('soft drop is twenty times faster and scores one point per row', () => {
  const game = gameWith('T');
  game.update(900);
  game.setSoftDrop(true);
  game.update(0);
  assert.equal(game.piece.y, 20, 'collected gravity time gives one row only');
  game.update(150);
  assert.equal(game.piece.y, 23);
  assert.equal(game.scoring.score, 4);
});

test('a tetris clears four lines, back-to-back is worth more', () => {
  const scoring = new Scoring();
  scoring.addLock(4, 'none', false);
  assert.equal(scoring.score, 800);
  scoring.addLock(0, 'none', false);
  scoring.addLock(4, 'none', false);
  assert.equal(scoring.score, 800 + 1200);
  scoring.addLock(1, 'none', false);
  assert.equal(scoring.score, 2000 + 100 + 50, 'single with a combo of one');
  scoring.addLock(0, 'none', false);
  scoring.addLock(4, 'none', false);
  assert.equal(scoring.score, 2150 + 800, 'the single broke back-to-back');
});

test('level rises every ten lines and speeds up gravity', () => {
  const scoring = new Scoring();
  for (let i = 0; i < 10; i++) scoring.addLock(1, 'none', false);
  assert.equal(scoring.level, 2);
  assert.equal(gravityInterval(1), 1000);
  assert.ok(Math.abs(gravityInterval(2) - 793) < 0.001);
  assert.ok(gravityInterval(100) > 0);
});

test('perfect clear', () => {
  const game = gameWith('I', { y: FLOOR - 1 });
  fillBottom(game.board, ['###....###']);
  game.hardDrop();
  assert.equal(game.scoring.score, 100 + 800);
  assert.ok(game.board.isEmpty());
});

test('T-spin double is detected only after a rotation', () => {
  const cavity = ['##........', '#...######', '##.#######'];
  const spun = gameWith('T', { rotation: 1, x: 1, y: FLOOR - 2 });
  fillBottom(spun.board, cavity);
  spun.board.rows[FLOOR - 2][3] = 'J';
  spun.board.rows[FLOOR - 2][1] = null;
  spun.board.rows[FLOOR - 2][0] = null;
  spun.rotate(1);
  assert.equal(spun.piece.rotation, 2);
  spun.hardDrop();
  assert.equal(spun.scoring.score, 1200);
  assert.equal(spun.scoring.message, 'T-Spin Double');

  const dropped = gameWith('T', { rotation: 2, x: 1, y: FLOOR - 2 });
  fillBottom(dropped.board, cavity);
  dropped.hardDrop();
  assert.equal(dropped.scoring.score, 300);
});

test('a landed piece locks after the lock delay, moving restarts it', () => {
  const game = gameWith('O', { y: FLOOR - 1 });
  game.update(LOCK_DELAY - 1);
  assert.equal(blockCount(game), 0);
  game.lowestY = FLOOR - 1;
  game.hasLanded = true;
  game.move(1);
  game.update(LOCK_DELAY - 1);
  assert.equal(blockCount(game), 0);
  game.update(1);
  assert.equal(blockCount(game), 4);
});

test('lock delay cannot be restarted forever', () => {
  const game = gameWith('O', { y: FLOOR - 2 });
  game.update(1000);
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    assert.equal(blockCount(game), 0);
    game.move(i % 2 ? 1 : -1);
    game.update(1);
  }
  assert.equal(blockCount(game), 4);
});

test('hold swaps once per piece', () => {
  const game = new Game();
  const first = game.piece.type;
  const [second, third] = game.next;
  game.hold();
  assert.equal(game.held, first);
  assert.equal(game.piece.type, second);
  game.hold();
  assert.equal(game.piece.type, second);
  game.hardDrop();
  assert.equal(game.piece.type, third);
  game.hold();
  assert.equal(game.piece.type, first);
  assert.equal(game.held, third);
});

test('pause freezes the game', () => {
  const game = new Game();
  game.togglePause();
  const { piece } = game;
  game.update(5000);
  game.move(1);
  game.hardDrop();
  assert.equal(game.piece, piece);
  game.togglePause();
  game.move(1);
  assert.notEqual(game.piece, piece);
});

test('stacking to the top ends the game, restart works only then', () => {
  const game = new Game();
  game.hardDrop();
  game.restart();
  assert.equal(blockCount(game), 4, 'restart is ignored while playing');
  for (let i = 0; i < 100 && game.status === 'playing'; i++) game.hardDrop();
  assert.equal(game.status, 'over');
  game.restart();
  assert.equal(game.status, 'playing');
  assert.equal(game.scoring.score, 0);
  assert.equal(blockCount(game), 0);
});
