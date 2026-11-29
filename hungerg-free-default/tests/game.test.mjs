import test from 'node:test';
import assert from 'node:assert/strict';
import { TetrisGame } from '../dist/game.js';

function freshGame() {
  const game = new TetrisGame(() => 0.42);
  game.start();
  return game;
}

function fillRow(game, y, gaps = []) {
  game.board[y] = game.board[y].map((_, x) => (gaps.includes(x) ? null : 'J'));
}

function prepareTetris(game) {
  // Keep one block elsewhere so this is a Tetris, not a perfect clear.
  game.board[0][0] = 'J';
  for (let y = 16; y <= 19; y += 1) fillRow(game, y, [3]);
  game.active = { type: 'I', rotation: 1, x: 1, y: 16 };
  game.lastActionWasRotation = false;
}

test('starting a game spawns a piece and keeps five previews', () => {
  const game = freshGame();
  assert.equal(game.phase, 'playing');
  assert.ok(game.active);
  assert.equal(game.queue.length, 5);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
});

test('hold swaps once per piece and is restored on the next spawn', () => {
  const game = freshGame();
  const first = game.active.type;
  const queued = game.queue[0];
  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, first);
  assert.equal(game.active.type, queued);
  assert.equal(game.canHold, false);
  assert.equal(game.holdPiece(), false);
  game.hardDrop();
  assert.equal(game.canHold, true);
});

test('the O piece accepts rotation without changing its footprint', () => {
  const game = freshGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.type, 'O');
  assert.equal(game.collides(game.active), false);
});

test('hard drop lands the ghost piece and awards two points per cell', () => {
  const game = freshGame();
  game.active = { type: 'T', rotation: 0, x: 3, y: 0 };
  const ghostY = game.ghostY();
  const distance = game.hardDrop();
  assert.equal(distance, ghostY);
  assert.equal(game.score, ghostY * 2);
  assert.ok(game.active, 'the next piece should spawn');
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('soft drop moves one cell and awards one point', () => {
  const game = freshGame();
  const startY = game.active.y;
  game.setSoftDropping(true);
  game.update(30);
  assert.equal(game.active.y, startY + 1);
  assert.equal(game.score, 1);
});

test('gravity advances a piece after one second at level one', () => {
  const game = freshGame();
  const startY = game.active.y;
  game.update(999);
  assert.equal(game.active.y, startY);
  game.update(1);
  assert.equal(game.active.y, startY + 1);
});

test('a grounded piece locks after the 500ms lock delay', () => {
  const game = freshGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  const next = game.queue[0];
  game.update(499);
  assert.ok(game.active);
  game.update(1);
  assert.equal(game.active.type, next);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
});

test('a successful grounded movement resets lock delay', () => {
  const game = freshGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  const next = game.queue[0];
  game.update(400);
  assert.equal(game.moveHorizontal(-1), true);
  assert.equal(game.lockCounter, 0);
  game.update(400);
  assert.ok(game.active);
  game.update(100);
  assert.equal(game.active.type, next);
});

test('SRS floor kick lifts a T piece into a valid rotation', () => {
  const game = freshGame();
  game.active = { type: 'T', rotation: 0, x: 4, y: 18 };
  assert.equal(game.rotate(1), true);
  assert.deepEqual(game.active, { type: 'T', rotation: 1, x: 3, y: 17 });
  assert.equal(game.lastRotationKick, 2);
});

test('SRS left-wall kick shifts a vertical I piece right', () => {
  const game = freshGame();
  game.active = { type: 'I', rotation: 1, x: -2, y: 2 };
  assert.equal(game.rotate(1), true);
  assert.deepEqual(game.active, { type: 'I', rotation: 2, x: 0, y: 2 });
  assert.equal(game.lastRotationKick, 2);
});

test('rotation is rejected when every wall kick is blocked', () => {
  const game = freshGame();
  game.board = game.board.map((row) => row.map(() => 'J'));
  game.board[2][4] = null;
  game.board[3][3] = null;
  game.board[3][4] = null;
  game.board[3][5] = null;
  game.active = { type: 'T', rotation: 0, x: 3, y: 2 };
  assert.equal(game.collides(game.active), false);
  assert.equal(game.rotate(1), false);
  assert.equal(game.active.rotation, 0);
});

test('a four-line clear scores 800 and starts back-to-back', () => {
  const game = freshGame();
  prepareTetris(game);
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.level, 1);
  assert.equal(game.score, 800);
  assert.equal(game.backToBack, true);
});

test('a back-to-back Tetris applies the 1.5x multiplier', () => {
  const game = freshGame();
  prepareTetris(game);
  game.hardDrop();
  prepareTetris(game);
  game.hardDrop();
  assert.equal(game.lines, 8);
  assert.equal(game.score, 2050);
  assert.equal(game.backToBack, true);
});

test('a single line clear scores 100 and advances the combo', () => {
  const game = freshGame();
  game.board[0][0] = 'J';
  fillRow(game, 19, [4, 5]);
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.hardDrop();
  assert.equal(game.score, 100);
  assert.equal(game.combo, 0);

  fillRow(game, 19, [4, 5]);
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.hardDrop();
  assert.equal(game.score, 250);
  assert.equal(game.combo, 1);
});

test('clearing ten lines raises the level', () => {
  const game = freshGame();
  game.lines = 9;
  game.board[0][0] = 'J';
  fillRow(game, 19, [4, 5]);
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test('a perfect clear awards its Guideline bonus', () => {
  const game = freshGame();
  for (let y = 16; y <= 19; y += 1) fillRow(game, y, [3]);
  game.active = { type: 'I', rotation: 1, x: 1, y: 16 };
  game.hardDrop();
  assert.equal(game.score, 800 + 2000);
  assert.ok(game.board.every((row) => row.every((cell) => cell === null)));
});

test('a last-kick rotation into a T-slot recognizes a full T-spin double', () => {
  const game = freshGame();
  game.board[0][9] = 'J';
  game.board[4][8] = 'J';
  game.board[5][8] = 'J';
  game.board[5][9] = 'J';
  fillRow(game, 2, [9]);
  fillRow(game, 3, [8, 9]);
  game.active = { type: 'T', rotation: 0, x: 7, y: 0 };
  assert.equal(game.rotate(-1), true);
  assert.deepEqual(game.active, { type: 'T', rotation: 3, x: 8, y: 2 });
  assert.equal(game.lastRotationKick, 4);
  game.hardDrop();
  assert.equal(game.lines, 2);
  assert.equal(game.score, 1200);
  assert.equal(game.backToBack, true);
});

test('a blocked spawn tops out immediately', () => {
  const game = freshGame();
  game.board[1][3] = 'J';
  game.board[1][4] = 'J';
  game.board[1][5] = 'J';
  game.board[1][6] = 'J';
  game.spawnPiece();
  assert.equal(game.phase, 'gameover');
});

test('pause freezes gravity and resume continues it', () => {
  const game = freshGame();
  const y = game.active.y;
  game.togglePause();
  game.update(5000);
  assert.equal(game.active.y, y);
  game.togglePause();
  game.update(1000);
  assert.equal(game.active.y, y + 1);
});

test('restart clears score, board, hold, and queues', () => {
  const game = freshGame();
  game.holdPiece();
  game.hardDrop();
  game.start();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.hold, null);
  assert.equal(game.canHold, true);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  assert.equal(game.phase, 'playing');
});
