import assert from 'node:assert/strict';
import { test } from 'node:test';

import { SevenBag } from '../dist/game/bag.js';
import { clearLines, collides, createBoard } from '../dist/game/board.js';
import { COLS, HIDDEN_ROWS, ROWS, SPAWN_X, SPAWN_Y } from '../dist/game/constants.js';
import { Game } from '../dist/game/game.js';
import { getCells, PIECE_TYPES } from '../dist/game/pieces.js';
import { scoreClear } from '../dist/game/scoring.js';

/** Constant seed makes the 7-bag shuffle deterministic. */
const random = () => 0.42;
const bottomRow = ROWS - 1;

function newGame() {
  return new Game(random);
}

function place(game, type, rotation, x, y) {
  game.active = { type, rotation, x, y };
}

/** Fills a row with blocks, leaving the given columns empty. */
function fillRow(board, y, empty = []) {
  for (let x = 0; x < COLS; x++) board[y][x] = empty.includes(x) ? 0 : 'J';
}

function isLocked(game) {
  // After a lock the game spawns the next piece above the visible field.
  return game.active.y === SPAWN_Y + 1;
}

test('every piece has four cells in each rotation', () => {
  for (const type of PIECE_TYPES) {
    for (let rotation = 0; rotation < 4; rotation++) {
      const cells = getCells(type, rotation);
      assert.equal(cells.length, 4, `${type} rotation ${rotation}`);
      assert.equal(new Set(cells.map((cell) => `${cell.x},${cell.y}`)).size, 4, `${type} rotation ${rotation}`);
    }
  }
});

test('I piece rotations match the Super Rotation System', () => {
  const key = (rotation) => getCells('I', rotation).map((cell) => `${cell.x},${cell.y}`).sort().join(' ');
  assert.equal(key(0), '0,1 1,1 2,1 3,1');
  assert.equal(key(1), '2,0 2,1 2,2 2,3');
  assert.equal(key(2), '0,2 1,2 2,2 3,2');
  assert.equal(key(3), '1,0 1,1 1,2 1,3');
});

test('7-bag randomizer deals complete bags', () => {
  const bag = new SevenBag(random);
  for (let i = 0; i < 5; i++) {
    assert.deepEqual([...Array(7)].map(() => bag.next()).sort(), [...PIECE_TYPES].sort());
  }
});

test('the first seven pieces dealt form a complete bag', () => {
  const game = newGame();
  assert.equal(game.next.length, 5);
  const dealt = [game.active.type, ...game.next];
  // Only six pieces are visible at spawn; the queue refills with the seventh after the first lock.
  game.hardDrop();
  dealt.push(game.next[4]);
  assert.deepEqual(dealt.sort(), [...PIECE_TYPES].sort());
});

test('pieces spawn above the visible field and drop into view', () => {
  const game = newGame();
  assert.equal(game.active.x, SPAWN_X);
  assert.equal(game.active.y, SPAWN_Y + 1);
  const rows = getCells(game.active.type, 0).map((cell) => game.active.y + cell.y);
  assert.equal(Math.max(...rows), HIDDEN_ROWS);
});

test('gravity follows the Guideline curve: one row per second at level 1', () => {
  const game = newGame();
  const startY = game.active.y;
  game.update(999);
  assert.equal(game.active.y, startY);
  game.update(1);
  assert.equal(game.active.y, startY + 1);
  game.update(3000);
  assert.equal(game.active.y, startY + 4);
});

test('soft drop falls faster and scores one point per row', () => {
  const game = newGame();
  const startY = game.active.y;
  game.startSoftDrop();
  assert.equal(game.active.y, startY + 1);
  game.update(200);
  game.stopSoftDrop();
  assert.equal(game.active.y, startY + 1 + 4);
  game.update(200);
  assert.equal(game.active.y, startY + 5);
  assert.equal(game.stats.score, 5);
});

test('horizontal movement stops at walls', () => {
  const game = newGame();
  place(game, 'O', 0, 3, 10);
  for (let i = 0; i < 4; i++) assert.ok(game.move(1));
  assert.equal(game.move(1), false);
  assert.equal(game.active.x, 7);
  // The O piece sits in the middle columns of its box, so its box reaches one column past the wall.
  for (let i = 0; i < 8; i++) assert.ok(game.move(-1));
  assert.equal(game.move(-1), false);
  assert.equal(game.active.x, -1);
});

test('horizontal movement is blocked by the stack', () => {
  const game = newGame();
  // Only the two columns under the O piece are open in the row below it.
  fillRow(game.board, HIDDEN_ROWS - 1, [4, 5]);
  place(game, 'O', 0, 3, HIDDEN_ROWS - 2);
  assert.equal(game.move(1), false);
  assert.equal(game.move(-1), false);
  assert.equal(game.active.x, 3);
});

test('hard drop scores two points per row and locks the piece', () => {
  const game = newGame();
  place(game, 'T', 0, 3, 0);
  game.hardDrop();
  // The T piece is two rows tall and lands on the floor, 38 rows below where it started.
  assert.equal(game.stats.score, 38 * 2);
  assert.equal(game.board[bottomRow].filter((square) => square === 'T').length, 3);
  assert.ok(isLocked(game));
});

test('ghost piece rests on the stack', () => {
  const game = newGame();
  fillRow(game.board, bottomRow);
  fillRow(game.board, bottomRow - 1, [0, 1]);
  place(game, 'O', 0, 0, 10);
  assert.equal(game.getGhostY(), bottomRow - 3);
});

test('a grounded piece locks after half a second', () => {
  const game = newGame();
  place(game, 'T', 0, 3, bottomRow - 1);
  game.update(499);
  assert.ok(!isLocked(game));
  game.update(1);
  assert.ok(isLocked(game));
});

test('moving a grounded piece resets the lock delay', () => {
  const game = newGame();
  place(game, 'T', 0, 3, bottomRow - 1);
  game.update(400);
  assert.ok(game.move(1));
  game.update(400);
  assert.ok(!isLocked(game));
  game.update(100);
  assert.ok(isLocked(game));
});

test('the lock delay can be reset at most 15 times per piece', () => {
  const game = newGame();
  place(game, 'T', 0, 3, bottomRow - 1);
  for (let i = 0; i < 15; i++) {
    game.update(400);
    assert.ok(game.move(i % 2 === 0 ? 1 : -1), `move ${i}`);
  }
  game.update(100);
  assert.ok(!isLocked(game));

  // The 16th move no longer resets the lock timer, which keeps counting from 100 ms.
  assert.ok(game.move(-1));
  game.update(399);
  assert.ok(!isLocked(game));
  game.update(1);
  assert.ok(isLocked(game));
});

test('wall kicks let a T piece rotate against a wall', () => {
  const game = newGame();
  place(game, 'T', 1, -1, 10);
  assert.equal(collides(game.board, getCells('T', 1), -1, 10), false);
  assert.ok(game.rotate(1));
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0);
  assert.equal(game.active.y, 10);
});

test('wall kicks lift an I piece off the floor when rotating upright', () => {
  const game = newGame();
  place(game, 'I', 0, 3, bottomRow - 1);
  assert.ok(game.rotate(1));
  assert.equal(game.active.rotation, 1);
  assert.equal(game.active.x, 4);
  assert.equal(game.active.y, bottomRow - 3);
  assert.equal(collides(game.board, getCells('I', 1), game.active.x, game.active.y), false);
});

test('rotation without room fails and leaves the piece unchanged', () => {
  const game = newGame();
  place(game, 'I', 0, 3, bottomRow - 1);
  fillRow(game.board, bottomRow - 2);
  fillRow(game.board, bottomRow - 3);
  assert.equal(game.rotate(-1), false);
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.x, 3);
  assert.equal(game.active.y, bottomRow - 1);
});

test('full rows are removed and the rows above drop down', () => {
  const board = createBoard();
  fillRow(board, bottomRow);
  fillRow(board, bottomRow - 1, [5]);
  fillRow(board, bottomRow - 2, [9]);
  board[bottomRow - 5][2] = 'L';
  assert.equal(clearLines(board), 1);
  // The rows above the cleared line dropped one position each, keeping their gaps.
  assert.equal(board[bottomRow].filter((square) => square === 0).length, 1);
  assert.equal(board[bottomRow][5], 0);
  assert.equal(board[bottomRow - 1].filter((square) => square === 0).length, 1);
  assert.equal(board[bottomRow - 1][9], 0);
  assert.equal(board[bottomRow - 4][2], 'L');
  assert.equal(board[0].every((square) => square === 0), true);
});

test('line clears score by the Guideline table and raise the level every ten lines', () => {
  const game = newGame();
  // A leftover block high in the stack keeps these clears from being perfect clears.
  game.board[bottomRow - 20][0] = 'J';
  const tetris = () => {
    for (let y = bottomRow; y > bottomRow - 4; y--) fillRow(game.board, y, [9]);
    place(game, 'I', 1, 7, 0);
    game.hardDrop();
  };
  const hardDropPoints = 36 * 2;

  tetris();
  assert.equal(game.stats.lines, 4);
  assert.equal(game.stats.score, 800 + hardDropPoints);

  // Second Tetris in a row: back-to-back bonus and a combo.
  tetris();
  assert.equal(game.stats.lines, 8);
  assert.equal(game.stats.score, 872 + 1200 + 50 + hardDropPoints);
  assert.equal(game.message.lines.join(' '), 'BACK-TO-BACK TETRIS COMBO ×1');

  // Third Tetris in a row stays back-to-back.
  tetris();
  assert.equal(game.stats.lines, 12);
  assert.equal(game.stats.score, 872 + 1322 + 1200 + 100 + hardDropPoints);
  assert.equal(game.stats.level, 2);
});

test('clearing the whole board awards a perfect clear bonus', () => {
  const game = newGame();
  for (let y = bottomRow; y > bottomRow - 4; y--) fillRow(game.board, y, [9]);
  place(game, 'I', 1, 7, 0);
  game.hardDrop();
  assert.ok(game.board.every((row) => row.every((square) => square === 0)));
  assert.equal(game.stats.score, 800 + 2000 + 36 * 2);
  assert.equal(game.message.lines.at(-1), 'PERFECT CLEAR');
});

test('scoring table: singles, T-spins, back-to-back, combos and perfect clears', () => {
  const clear = (overrides) => scoreClear({ lines: 0, spin: 'none', level: 1, backToBack: false, combo: 0, perfectClear: false, ...overrides });
  assert.equal(clear({ lines: 1 }).points, 100);
  assert.equal(clear({ lines: 1, level: 3 }).points, 300);
  assert.equal(clear({ lines: 2 }).points, 300);
  assert.equal(clear({ lines: 3 }).points, 500);
  assert.equal(clear({ lines: 4 }).points, 800);
  assert.equal(clear({ lines: 4 }).backToBack, true);
  assert.equal(clear({ lines: 4, backToBack: true }).points, 1200);
  assert.equal(clear({ lines: 2, backToBack: true }).points, 300);
  assert.equal(clear({ lines: 2, backToBack: true }).backToBack, false);
  assert.equal(clear({ spin: 'full' }).points, 400);
  assert.equal(clear({ lines: 2, spin: 'full' }).points, 1200);
  assert.equal(clear({ lines: 2, spin: 'full', backToBack: true }).points, 1800);
  assert.equal(clear({ lines: 1, spin: 'mini' }).points, 200);
  assert.equal(clear({ lines: 1, combo: 2 }).points, 200);
  assert.equal(clear({ lines: 1, perfectClear: true }).points, 900);
  assert.equal(clear({ lines: 4, perfectClear: true }).points, 2800);
  assert.equal(clear({ lines: 4, perfectClear: true, backToBack: true }).points, 4400);
  assert.deepEqual(clear({ lines: 2, spin: 'full', backToBack: true, combo: 1 }).label, ['BACK-TO-BACK', 'T-SPIN', 'DOUBLE', 'COMBO ×1']);
  assert.deepEqual(clear({ lines: 0 }).label, []);
});

test('a T-spin double is detected and scores 1200', () => {
  const game = newGame();
  // Slot: an overhang above the right side of a three-wide gap with a one-wide notch below it.
  fillRow(game.board, bottomRow - 2, [2, 3, 4]);
  fillRow(game.board, bottomRow - 1, [2, 3, 4]);
  fillRow(game.board, bottomRow, [3]);
  game.board[bottomRow - 2][4] = 'J';

  // The T piece slides down into the notch pointing right, then turns to point down.
  place(game, 'T', 1, 2, bottomRow - 2);
  assert.ok(game.rotate(1));
  assert.equal(game.active.rotation, 2);
  game.hardDrop();

  assert.equal(game.stats.lines, 2);
  assert.equal(game.stats.score, 1200);
  assert.equal(game.message.lines.join(' '), 'T-SPIN DOUBLE');
});

test('a T piece that was not rotated into the slot scores as a plain double', () => {
  const game = newGame();
  fillRow(game.board, bottomRow - 2, [2, 3, 4]);
  fillRow(game.board, bottomRow - 1, [2, 3, 4]);
  fillRow(game.board, bottomRow, [3]);
  game.board[bottomRow - 2][4] = 'J';
  // Same slot as the T-spin test, but the piece lands there without a rotation as its last action.
  place(game, 'T', 2, 2, bottomRow - 2);
  game.hardDrop();
  assert.equal(game.stats.lines, 2);
  assert.equal(game.stats.score, 300);
  assert.deepEqual(game.message.lines, ['DOUBLE']);
});

test('hold swaps the piece once per drop', () => {
  const game = newGame();
  const first = game.active.type;
  const upcoming = game.next[0];
  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.active.type, upcoming);
  assert.equal(game.canHold, false);

  const second = game.active.type;
  game.holdPiece();
  assert.equal(game.active.type, second);
  assert.equal(game.hold, first);

  game.hardDrop();
  assert.equal(game.canHold, true);
  const third = game.active.type;
  game.holdPiece();
  assert.equal(game.hold, third);
  assert.equal(game.active.type, first);
  assert.equal(game.canHold, false);
});

test('stacking up to the spawn area ends the game, and R restarts', () => {
  const game = newGame();
  // Column 0 stays open so the stack cannot clear and block the spawn position.
  for (let y = SPAWN_Y; y < HIDDEN_ROWS + 2; y++) fillRow(game.board, y, [0]);
  place(game, 'T', 0, 3, bottomRow - 1);
  game.hardDrop();
  assert.equal(game.state, 'gameover');

  game.restart();
  assert.equal(game.state, 'playing');
  assert.equal(game.stats.score, 0);
  assert.equal(game.stats.lines, 0);
  assert.equal(game.stats.level, 1);
  assert.equal(game.hold, null);
  assert.ok(game.board.every((row) => row.every((square) => square === 0)));
  assert.ok(isLocked(game));
});

test('a piece locking entirely above the visible field ends the game', () => {
  const game = newGame();
  // Block the I piece's landing row in the visible field so it can never leave the hidden rows.
  fillRow(game.board, HIDDEN_ROWS, [0, 1, 2, 7, 8, 9]);
  place(game, 'I', 0, SPAWN_X, SPAWN_Y);
  assert.equal(game.active.y, SPAWN_Y);
  game.update(500);
  assert.equal(game.state, 'gameover');
});
