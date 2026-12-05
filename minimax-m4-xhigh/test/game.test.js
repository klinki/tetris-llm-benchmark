import assert from 'node:assert/strict';
import test from 'node:test';
import { Tetris } from '../dist/game.js';
import { pieceCells } from '../dist/piece.js';
import { gravityIntervalMs } from '../dist/scoring.js';
import { PIECE_TYPES } from '../dist/tetrominoes.js';
import { fillRow, rngDealingFirst, seededRng } from './helpers.js';

/** How long a piece takes to fall one row at the starting level. */
const ROW_MS = gravityIntervalMs(1);
const SOFT_DROP_ROW_MS = ROW_MS / 20;

/** A game whose T stands in a slot that only a T-spin turn fits into. */
function gameInTSpinSlot() {
  const game = new Tetris(rngDealingFirst('T'));
  fillRow(game.board, 39, [4]); // the bottom row has a one-cell gap
  game.board.lock([[3, 37]], 'O'); // an overhang above the gap
  game.rotateClockwise(); // stand the T on end beside the overhang
  game.update(17 * ROW_MS); // let gravity carry it into the slot
  return game;
}

test('a new game starts with a centred piece at the top of the visible field', () => {
  const game = new Tetris(rngDealingFirst('T'));
  assert.equal(game.status, 'playing');
  assert.equal(game.piece.type, 'T');
  assert.equal(game.piece.rotation, 0);
  assert.deepEqual(pieceCells(game.piece), [[4, 20], [3, 21], [4, 21], [5, 21]]);
  assert.equal(game.scorer.score, 0);
  assert.equal(game.hold, null);
});

test('the next queue holds three pieces and hands them out in order', () => {
  const game = new Tetris(rngDealingFirst('T'));
  const queue = [...game.queue];
  assert.equal(queue.length, 3);

  game.hardDrop();
  assert.equal(game.piece.type, queue[0]);
  assert.deepEqual(game.queue.slice(0, 2), queue.slice(1));
  assert.equal(game.queue.length, 3);
});

test('the first seven pieces are one of every shape', () => {
  const game = new Tetris(seededRng(7));
  const dealt = [];
  for (let i = 0; i < 7; i++) {
    dealt.push(game.piece.type);
    game.hardDrop();
  }
  assert.deepEqual([...dealt].sort(), [...PIECE_TYPES].sort());
});

test('a hard drop lands the piece, scores two points a row and locks it', () => {
  const game = new Tetris(rngDealingFirst('T'));
  const rows = game.ghost().y - game.piece.y;
  assert.equal(rows, 18);

  game.hardDrop();
  assert.equal(game.scorer.score, 2 * rows);
  assert.deepEqual(
    [game.board.at(3, 39), game.board.at(4, 39), game.board.at(5, 39), game.board.at(4, 38)],
    ['T', 'T', 'T', 'T'],
  );
  assert.notEqual(game.piece.type, undefined);
});

test('the ghost shows where the piece will land', () => {
  const game = new Tetris(rngDealingFirst('T'));
  assert.equal(game.ghost().y, 38);

  game.board.lock([[4, 30]], 'O');
  assert.equal(game.ghost().y, 28);
});

test('a piece stops at the walls', () => {
  const game = new Tetris(rngDealingFirst('T'));
  while (game.moveLeft());
  assert.equal(game.piece.x, 0);
  while (game.moveRight());
  assert.equal(game.piece.x, 7);
});

test('a piece cannot move into a settled block', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.board.lock([[2, 21]], 'O');
  assert.equal(game.moveLeft(), false);
  assert.equal(game.piece.x, 3);
});

test('a turn against the wall kicks the piece back inside', () => {
  const game = new Tetris(rngDealingFirst('I'));
  while (game.moveRight());
  assert.equal(game.piece.x, 6);

  game.rotateClockwise(); // upright, in column 8
  while (game.moveRight());
  assert.equal(game.piece.x, 7);

  // Lying down again would need column 10, so the turn shifts it one column left.
  assert.equal(game.rotateClockwise(), true);
  assert.equal(game.piece.rotation, 2);
  assert.equal(game.piece.x, 6);
});

test('four quarter turns bring a piece back to its spawn orientation', () => {
  const game = new Tetris(rngDealingFirst('T'));
  const start = { ...game.piece };
  for (let i = 0; i < 4; i++) assert.equal(game.rotateClockwise(), true);
  assert.deepEqual(game.piece, start);

  assert.equal(game.rotateCounterClockwise(), true);
  assert.equal(game.piece.rotation, 3);
});

test('gravity moves a piece down one row per interval', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.update(ROW_MS - 1);
  assert.equal(game.piece.y, 20);
  game.update(1);
  assert.equal(game.piece.y, 21);
  game.update(2 * ROW_MS);
  assert.equal(game.piece.y, 23);
});

test('soft drop falls twenty times faster and scores a point a row', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.setSoftDrop(true);
  game.update(SOFT_DROP_ROW_MS);
  assert.equal(game.piece.y, 21);
  assert.equal(game.scorer.score, 1);

  game.update(3 * SOFT_DROP_ROW_MS);
  assert.equal(game.piece.y, 24);
  assert.equal(game.scorer.score, 4);
});

test('a piece on the ground waits out the lock delay', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.update(18 * ROW_MS); // lands on the floor
  assert.equal(game.board.isEmpty(), true);

  game.update(499);
  assert.equal(game.board.isEmpty(), true);

  game.update(1);
  assert.equal(game.board.at(4, 39), 'T');
});

test('moving on the ground restarts the lock delay', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.update(18 * ROW_MS);
  game.update(400);
  assert.equal(game.moveLeft(), true);

  game.update(400);
  assert.equal(game.board.isEmpty(), true, 'the delay restarted, so 800ms is not enough');
  game.update(100);
  assert.equal(game.board.isEmpty(), false);
});

test('the lock delay can only be restarted fifteen times', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.update(18 * ROW_MS);

  for (let i = 0; i < 15; i++) {
    assert.equal(game.moveLeft(), true);
    assert.equal(game.moveRight(), true);
  }
  assert.equal(game.board.isEmpty(), true);

  game.update(1);
  assert.equal(game.board.isEmpty(), false, 'the resets are used up, so the piece locks at once');
});

test('falling to a new lowest row refreshes the lock delay', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.board.lock([[5, 30]], 'I'); // a ledge under the right arm of the T
  game.update(8 * ROW_MS); // lands on the ledge
  assert.equal(game.piece.y, 28);

  game.update(400); // spends most of its lock delay there
  assert.equal(game.moveLeft(), true); // slides off the ledge
  game.update(10 * ROW_MS); // falls to the floor, ten rows lower
  assert.equal(game.piece.y, 38);
  assert.equal(game.board.at(3, 39), null);

  game.update(499);
  assert.equal(game.board.at(3, 39), null, 'a full lock delay is available again');
  game.update(1);
  assert.equal(game.board.at(3, 39), 'T');
});

test('hold parks the piece, and only once per piece', () => {
  const game = new Tetris(rngDealingFirst('T'));
  const [next] = game.queue;

  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, 'T');
  assert.equal(game.piece.type, next);
  assert.equal(game.holdAvailable, false);
  assert.equal(game.holdPiece(), false);
  assert.equal(game.piece.type, next);

  game.hardDrop();
  assert.equal(game.holdAvailable, true);
  game.rotateClockwise();
  assert.equal(game.holdPiece(), true);
  assert.equal(game.piece.type, 'T');
  assert.equal(game.piece.rotation, 0, 'the held shape comes back in its spawn orientation');
});

test('clearing a row scores a single', () => {
  const game = new Tetris(rngDealingFirst('I'));
  fillRow(game.board, 39, [3, 4, 5, 6]);
  game.board.lock([[0, 38]], 'O'); // keeps the field from ending up empty
  const rows = game.ghost().y - game.piece.y;

  game.hardDrop();
  assert.equal(game.scorer.lines, 1);
  assert.equal(game.scorer.score, 2 * rows + 100);
  assert.equal(game.board.at(0, 39), 'O', 'the block above dropped into the cleared row');
});

test('clearing the last row is a perfect clear', () => {
  const game = new Tetris(rngDealingFirst('I'));
  fillRow(game.board, 39, [3, 4, 5, 6]);
  const rows = game.ghost().y - game.piece.y;

  game.hardDrop();
  assert.equal(game.board.isEmpty(), true);
  assert.equal(game.scorer.score, 2 * rows + 100 + 800);
});

test('a T turned into a slot scores a T-spin single', () => {
  const game = gameInTSpinSlot();
  assert.equal(game.piece.y, 37);
  assert.equal(game.rotateClockwise(), true);

  game.update(500); // the lock delay runs out
  assert.equal(game.scorer.lines, 1);
  assert.equal(game.scorer.score, 800);
});

test('a hard drop straight after the turn still counts as a T-spin', () => {
  const game = gameInTSpinSlot();
  assert.equal(game.rotateClockwise(), true);

  game.hardDrop();
  assert.equal(game.scorer.lines, 1);
  assert.equal(game.scorer.score, 800);
});

test('a piece that cannot spawn ends the game', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.hardDrop();

  const cells = [];
  for (const column of [3, 4, 5]) {
    for (const row of [20, 21]) cells.push([column, row]);
  }
  game.board.lock(cells, 'O'); // wall off the spawn area

  game.update(600); // the falling piece locks, and the next one has nowhere to appear
  assert.equal(game.status, 'over');
});

test('a paused game ignores time and input', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.togglePause();
  assert.equal(game.status, 'paused');

  game.update(5000);
  game.moveLeft();
  game.hardDrop();
  assert.equal(game.piece.y, 20);
  assert.equal(game.piece.x, 3);

  game.togglePause();
  game.update(ROW_MS);
  assert.equal(game.piece.y, 21);
});

test('stacking to the top ends the game', () => {
  const game = new Tetris(seededRng(3));
  for (let i = 0; i < 200 && game.status === 'playing'; i++) game.hardDrop();
  assert.equal(game.status, 'over');
});

test('restart clears the field and the score', () => {
  const game = new Tetris(rngDealingFirst('T'));
  game.hardDrop();
  game.holdPiece();
  game.hardDrop();
  assert.equal(game.board.isEmpty(), false);

  game.restart();
  assert.equal(game.status, 'playing');
  assert.equal(game.board.isEmpty(), true);
  assert.equal(game.scorer.score, 0);
  assert.equal(game.scorer.lines, 0);
  assert.equal(game.hold, null);
  assert.equal(game.holdAvailable, true);
  assert.equal(game.piece.rotation, 0);
  assert.equal(game.piece.y, game.piece.type === 'I' ? 19 : 20);
});
