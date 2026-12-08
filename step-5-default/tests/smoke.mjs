import assert from 'node:assert/strict';
import { Game } from '../dist/game/game.js';
import { SevenBagRandomizer } from '../dist/game/seven-bag.js';
import { BOARD_HEIGHT, BOARD_WIDTH, HIDDEN_ROWS, PIECE_TYPES } from '../dist/game/constants.js';

let passed = 0;
function test(name, run) {
  run();
  passed += 1;
  console.log(`✓ ${name}`);
}

function seededRandom(seed = 0x5eed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

function newGame() {
  return new Game({ random: seededRandom() });
}

function setActive(game, type, rotation, x, y) {
  game.active = { type, rotation, x, y };
}

function fillVisibleRow(game, row, except = []) {
  for (let column = 0; column < BOARD_WIDTH; column += 1) {
    game.board[row][column] = except.includes(column) ? null : 'J';
  }
}

test('7-bag randomizer yields every piece once per bag', () => {
  const bag = new SevenBagRandomizer(seededRandom(42));
  const expected = [...PIECE_TYPES].sort();
  for (let bagIndex = 0; bagIndex < 20; bagIndex += 1) {
    const pieces = Array.from({ length: 7 }, () => bag.next());
    assert.equal(new Set(pieces).size, 7);
    assert.deepEqual([...pieces].sort(), expected);
  }
});

test('new game has a full board, queue, active piece and ghost', () => {
  const game = newGame();
  assert.equal(game.board.length, BOARD_HEIGHT);
  assert.ok(game.board.every((row) => row.length === BOARD_WIDTH && row.every((cell) => cell === null)));
  assert.equal(game.queue.length, 7);
  assert.ok(game.active);
  assert.equal(game.visibleRows.length, 20);
  assert.ok(game.ghostY > game.active.y);
  assert.equal(game.status, 'playing');
});

test('pieces stop at walls and the floor', () => {
  const game = newGame();
  setActive(game, 'T', 0, 0, 10);
  assert.equal(game.moveHorizontal(-1), false);
  assert.equal(game.moveHorizontal(1), true);
  assert.equal(game.active.x, 1);

  setActive(game, 'O', 0, 4, 20);
  assert.equal(game.isGrounded(), true);
  assert.equal(game.moveDown(), false);
});

test('SRS I-piece wall kick moves a vertical piece away from the left wall', () => {
  const game = newGame();
  setActive(game, 'I', 1, -2, 5);
  assert.equal(game.collides(game.active), false);
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0);
  assert.equal(game.collides(game.active), false);
});

test('hard drop awards two points per cell and locks immediately', () => {
  const game = newGame();
  setActive(game, 'O', 0, 4, 0);
  const distance = game.hardDrop();
  assert.equal(distance, 20);
  assert.equal(game.score, 40);
  assert.equal(game.board[21][4], 'O');
  assert.equal(game.board[21][5], 'O');
  assert.ok(game.active);
  assert.notEqual(game.active.type, undefined);
});

test('hold swaps once per piece and unlocks after locking', () => {
  const game = newGame();
  const firstType = game.active.type;
  const nextType = game.queue[0];
  assert.equal(game.hold(), true);
  assert.equal(game.held, firstType);
  assert.equal(game.active.type, nextType);
  assert.equal(game.canHold, false);
  assert.equal(game.hold(), false);
  game.hardDrop();
  assert.equal(game.canHold, true);
  const beforeSwap = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.held, beforeSwap);
  assert.equal(game.active.type, firstType);
});

test('a line clear uses Guideline scoring and removes the completed row', () => {
  const game = newGame();
  game.board[20][0] = 'S';
  fillVisibleRow(game, 21, [4]);
  setActive(game, 'I', 1, 2, 18);
  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.equal(game.combo, 0);
  assert.equal(game.board[21][0], 'S');
  assert.equal(game.board[21][4], 'I');
});

test('level advances every ten lines', () => {
  const game = newGame();
  game.lines = 9;
  game.board[20][0] = 'S';
  fillVisibleRow(game, 21, [4]);
  setActive(game, 'I', 1, 2, 18);
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.score, 100);
});

test('a Tetris clear scores 800 and a perfect clear adds its bonus', () => {
  const game = newGame();
  for (let row = 18; row <= 21; row += 1) fillVisibleRow(game, row, [4]);
  setActive(game, 'I', 1, 2, 18);
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800 + 2000);
  assert.equal(game.backToBack, true);
});

test('back-to-back Tetris clears receive the 1.5x bonus', () => {
  const game = newGame();
  game.backToBack = true;
  game.board[17][0] = 'S';
  for (let row = 18; row <= 21; row += 1) fillVisibleRow(game, row, [4]);
  setActive(game, 'I', 1, 2, 18);
  game.hardDrop();
  assert.equal(game.score, 1200);
  assert.equal(game.backToBack, true);
});

test('a rotated T piece in a three-corner slot receives T-spin scoring', () => {
  const game = newGame();
  game.board[19][3] = 'J';
  game.board[19][5] = 'J';
  game.board[21][5] = 'J';
  setActive(game, 'T', 0, 3, 19);
  assert.equal(game.rotate(1), true);
  assert.equal(game.hardDrop(), 0);
  assert.equal(game.score, 400);
});

test('lock delay waits 500ms and caps individual update steps', () => {
  const game = newGame();
  setActive(game, 'O', 0, 4, 20);
  const groundedPiece = game.active;
  for (let index = 0; index < 4; index += 1) game.update(100);
  assert.deepEqual(game.active, groundedPiece);
  game.update(100);
  assert.notDeepEqual(game.active, groundedPiece);
});

test('soft drop accelerates gravity and awards one point per cell', () => {
  const game = newGame();
  setActive(game, 'O', 0, 4, 0);
  game.setSoftDropping(true);
  game.update(50);
  assert.equal(game.active.y, 1);
  assert.equal(game.score, 1);
  game.setSoftDropping(false);
});

test('pause freezes updates and resume restores play', () => {
  const game = newGame();
  setActive(game, 'O', 0, 4, 0);
  game.togglePause();
  game.update(5000);
  assert.equal(game.active.y, 0);
  assert.equal(game.status, 'paused');
  game.togglePause();
  for (let index = 0; index < 10; index += 1) game.update(100);
  assert.equal(game.active.y, 1);
  assert.equal(game.status, 'playing');
});

test('a blocked spawn tops out', () => {
  const game = newGame();
  for (let row = 0; row < HIDDEN_ROWS; row += 1) fillVisibleRow(game, row);
  setActive(game, 'O', 0, 4, 20);
  game.hardDrop();
  assert.equal(game.status, 'gameover');
});

test('locking entirely in the hidden rows is a lock-out', () => {
  const game = newGame();
  setActive(game, 'O', 0, 4, 0);
  game.board[0][0] = 'J';
  game.board[1][1] = 'J';
  fillVisibleRow(game, HIDDEN_ROWS);
  assert.equal(game.isGrounded(), true);
  for (let index = 0; index < 5; index += 1) game.update(100);
  assert.equal(game.status, 'gameover');
});

test('restart resets all transient state', () => {
  const game = newGame();
  game.score = 1234;
  game.lines = 22;
  game.level = 3;
  game.hold();
  game.togglePause();
  game.reset();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.held, null);
  assert.equal(game.status, 'playing');
  assert.equal(game.canHold, true);
});

console.log(`\n${passed} smoke tests passed.`);
