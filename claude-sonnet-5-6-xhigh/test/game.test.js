import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Bag } from '../dist/bag.js';
import { COLS, ROWS, SKYLINE } from '../dist/board.js';
import { PIECE_TYPES } from '../dist/pieces.js';
import { gravityInterval, scoreLock } from '../dist/rules.js';
import { fill, newGame } from './helpers.js';

const position = ({ piece }) => [piece.rotation, piece.x, piece.y];

test('every bag of seven holds each piece once', () => {
  const bag = new Bag();
  for (let i = 0; i < 50; i++) {
    const set = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(set.sort(), [...PIECE_TYPES].sort());
  }
});

test('peeking does not consume pieces', () => {
  const bag = new Bag();
  const upcoming = bag.peek(10);
  assert.deepEqual(Array.from({ length: 10 }, () => bag.next()), upcoming);
});

test('pieces spawn centred and step into view', () => {
  assert.deepEqual(position(newGame('T')), [0, 3, SKYLINE - 1]);
  assert.deepEqual(position(newGame('I')), [0, 3, SKYLINE - 1]);
  assert.deepEqual(position(newGame('O')), [0, 4, SKYLINE - 1]);
});

test('walls stop sideways movement', () => {
  const game = newGame('O');
  while (game.shift(-1));
  assert.equal(game.piece.x, 0);
  while (game.shift(1));
  assert.equal(game.piece.x, COLS - 2);
});

test('four rotations in open space return every piece to where it started', () => {
  for (const type of PIECE_TYPES) {
    for (const direction of [1, -1]) {
      const game = newGame(type);
      const start = position(game);
      for (let i = 0; i < 4; i++) assert.ok(game.rotate(direction));
      assert.deepEqual(position(game), start, type);
    }
  }
});

test('an I piece kicks off the wall', () => {
  const game = newGame('I');
  game.rotate(1);
  while (game.shift(-1));
  assert.equal(game.piece.x, -2);
  assert.ok(game.rotate(1));
  assert.equal(game.piece.x, 0);
});

test('hard drop scores two per row and locks at the ghost position', () => {
  const game = newGame('O');
  const distance = game.ghostY() - game.piece.y;
  game.hardDrop();
  assert.equal(game.score, 2 * distance);
  assert.equal(game.board.get(4, ROWS - 1), 'O');
});

test('soft drop is twenty times gravity and scores one per row', () => {
  const game = newGame('T');
  const start = game.piece.y;
  game.softDrop = true;
  game.update(gravityInterval(1) / 20);
  assert.equal(game.piece.y, start + 1);
  assert.equal(game.score, 1);
});

test('pressing soft drop does not spend time banked at normal speed', () => {
  const game = newGame('T');
  game.update(900);
  const start = game.piece.y;
  game.softDrop = true;
  game.update(1);
  assert.equal(game.piece.y, start + 1);
});

test('gravity follows the Guideline curve', () => {
  assert.equal(gravityInterval(1), 1000);
  assert.equal(Math.round(gravityInterval(2)), 793);
  assert.ok(gravityInterval(15) < 10);
});

/** Puts a floor right under a newly spawned O piece, so that it has landed. */
function shelve(game) {
  for (let x = 1; x < COLS; x++) game.board.set(x, SKYLINE + 1, 'I');
}
/** Every position used below covers column 4 with the O piece. */
const isLocked = (game) => game.board.get(4, SKYLINE) !== null;

test('a landed piece locks after half a second', () => {
  const game = newGame('O');
  shelve(game);
  game.update(499);
  assert.ok(!isLocked(game));
  game.update(1);
  assert.ok(isLocked(game));
});

test('moving restarts the lock delay, but only fifteen times', () => {
  const game = newGame('O');
  shelve(game);
  game.update(400);
  for (let move = 1; move <= 15; move++) {
    assert.ok(game.shift(move % 2 ? -1 : 1));
    assert.ok(!isLocked(game), `locked early at move ${move}`);
    if (move < 15) game.update(400);
  }
  game.update(1);
  assert.ok(isLocked(game));
});

test('falling to a new lowest row restores the lock resets', () => {
  const game = newGame('O');
  shelve(game);
  game.update(100);
  for (let move = 1; move <= 15; move++) game.shift(move % 2 ? -1 : 1);
  // Open a gap under the piece so it can fall further.
  for (let x = 1; x < COLS; x++) {
    game.board.set(x, SKYLINE + 1, null);
    game.board.set(x, SKYLINE + 3, 'I');
  }
  game.update(1000);
  game.update(1000);
  assert.equal(game.piece.y, SKYLINE + 1, 'landed without locking at once');
  game.update(499);
  assert.equal(game.board.get(4, SKYLINE + 1), null);
  game.update(1);
  assert.equal(game.board.get(4, SKYLINE + 1), 'O');
});

test('hold swaps once per piece', () => {
  const game = newGame('T', 'I', 'O');
  game.hold();
  assert.equal(game.held, 'T');
  assert.equal(game.piece.type, 'I');
  game.hold();
  assert.equal(game.piece.type, 'I', 'second hold is ignored');
  game.hardDrop();
  game.hold();
  assert.equal(game.piece.type, 'T');
  assert.equal(game.held, 'O');
});

test('clearing lines shifts the stack and raises the level every ten', () => {
  const game = newGame('I');
  game.lines = 9;
  fill(game.board, '#.........', '###....###');
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.board.get(0, ROWS - 1), 'I');
  assert.equal(game.board.get(1, ROWS - 1), null);
});

test('T-spin double', () => {
  const game = newGame('T');
  fill(game.board, '...#......', '###...####', '####.#####');
  game.piece = { type: 'T', rotation: 1, x: 3, y: ROWS - 3 };
  assert.ok(game.rotate(1));
  game.hardDrop();
  assert.equal(game.lastAward.tSpin, 'full');
  assert.equal(game.lastAward.lines, 2);
  assert.equal(game.score, 1200);
});

test('T-spin triple through the fifth SRS kick', () => {
  const game = newGame('T');
  fill(game.board, '##........', '#.........', '#.########', '#..#######', '#.########');
  game.piece = { type: 'T', rotation: 0, x: 1, y: ROWS - 5 };
  assert.ok(game.rotate(1));
  assert.deepEqual(position(game), [1, 0, ROWS - 3]);
  game.hardDrop();
  assert.equal(game.lastAward.tSpin, 'full');
  assert.equal(game.lastAward.lines, 3);
  assert.equal(game.score, 1600);
});

test('mini T-spin single against the wall', () => {
  const game = newGame('T');
  fill(game.board, '.#########');
  game.piece = { type: 'T', rotation: 0, x: 0, y: ROWS - 3 };
  assert.ok(game.rotate(1));
  game.hardDrop();
  assert.equal(game.lastAward.tSpin, 'mini');
  assert.equal(game.lastAward.lines, 1);
});

test('a T piece that only dropped into place is not a T-spin', () => {
  const game = newGame('T');
  fill(game.board, '...#......', '###...####', '####.#####');
  game.piece = { type: 'T', rotation: 2, x: 3, y: ROWS - 3 };
  game.hardDrop();
  assert.equal(game.lastAward.tSpin, 'none');
});

test('back-to-back, combo and perfect clear bonuses', () => {
  const quad = { lines: 4, tSpin: 'none', perfectClear: false, level: 2 };
  const first = scoreLock(quad, { combo: -1, backToBack: false });
  assert.equal(first.award.points, 1600);

  const second = scoreLock(quad, first.chain);
  assert.equal(second.award.points, (1200 + 50) * 2);

  const idle = scoreLock({ ...quad, lines: 0 }, second.chain);
  assert.deepEqual(idle.chain, { combo: -1, backToBack: true });

  const single = scoreLock({ ...quad, lines: 1 }, idle.chain);
  assert.equal(single.chain.backToBack, false);

  const perfect = scoreLock({ ...quad, perfectClear: true }, idle.chain);
  assert.equal(perfect.award.points, (1200 + 3200) * 2);
});

test('a blocked spawn ends the game, and reset starts over', () => {
  const game = newGame('O');
  for (let y = SKYLINE + 1; y < ROWS; y++) {
    game.board.set(4, y, 'I');
    game.board.set(5, y, 'I');
  }
  game.hardDrop();
  assert.equal(game.phase, 'over');

  game.reset();
  assert.equal(game.phase, 'playing');
  assert.equal(game.score, 0);
  assert.ok(game.board.isEmpty());
});

test('locking entirely above the skyline ends the game', () => {
  const game = newGame('O');
  for (let y = SKYLINE; y < ROWS; y++) game.board.set(4, y, 'I');
  game.piece.y = SKYLINE - 2;
  game.hardDrop();
  assert.equal(game.phase, 'over');
});

test('nothing moves while paused', () => {
  const game = newGame('T');
  const start = position(game);
  game.togglePause();
  game.update(5000);
  assert.equal(game.shift(1), false);
  game.hardDrop();
  assert.deepEqual(position(game), start);
});
