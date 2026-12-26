// Headless logic smoke tests for the compiled game in dist/.
// Run via `npm test` (which builds first). No test framework needed.
import assert from 'node:assert/strict';
import { TetrisGame, COLS, ROWS, PIECE_TYPES, gravitySecondsPerRow } from '../dist/tetris.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

// --- 7-bag randomizer -------------------------------------------------------
test('7-bag: every bag of 7 contains each piece exactly once', () => {
  const game = new TetrisGame(7);
  const drawn = [game.active.type];
  for (let i = 0; i < 13; i++) {
    game.hardDrop();
    drawn.push(game.active.type);
    // Clear the stack so the test pieces never top out.
    for (const row of game.board) row.fill(null);
  }
  for (let bag = 0; bag < 2; bag++) {
    const slice = drawn.slice(bag * 7, bag * 7 + 7);
    assert.deepEqual([...slice].sort(), [...PIECE_TYPES].sort());
  }
  assert.equal(game.nextQueue.length, 5);
});

// --- spawn, ghost, movement ---------------------------------------------------
test('piece spawns inside the board and ghost lands on the floor', () => {
  const game = new TetrisGame(1);
  assert.ok(game.active, 'active piece exists');
  assert.ok(!game.gameOver);
  const floorY = game.ghostY();
  assert.ok(floorY >= game.active.y);
  // ghost piece must be grounded: one more row down would collide
  assert.ok(game.collides(game.active.type, game.active.rotation, game.active.x, floorY + 1));
  assert.ok(!game.collides(game.active.type, game.active.rotation, game.active.x, floorY));
});

test('moving into the wall is rejected', () => {
  const game = new TetrisGame(2);
  let guard = 0;
  while (game.move(-1) && guard++ < 20) { /* slide left */ }
  const before = game.active.x;
  assert.equal(game.move(-1), false);
  assert.equal(game.active.x, before);
  const cells = game.cellsFor(game.active.type, game.active.rotation, game.active.x, game.active.y);
  assert.ok(Math.min(...cells.map(([x]) => x)) >= 0);
});

test('four clockwise rotations return to the spawn orientation', () => {
  const game = new TetrisGame(3);
  // use a T in free space so no wall kicks interfere
  game.queue.unshift('T');
  game.spawnNext();
  const { x, y } = game.active;
  for (let i = 0; i < 4; i++) assert.ok(game.rotate(1));
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.x, x);
  assert.equal(game.active.y, y);
});

test('SRS wall kick: vertical I at the left wall rotates into the field', () => {
  const game = new TetrisGame(4);
  game.queue.unshift('I');
  game.spawnNext();
  game.active.rotation = 1; // vertical I, cells in column x+2
  game.active.x = -2; // cells hug the left wall (column 0)
  game.active.y = 20;
  assert.ok(game.rotate(1), 'kick rotation should succeed');
  assert.equal(game.active.rotation, 2);
  const cells = game.cellsFor(game.active.type, 2, game.active.x, game.active.y);
  assert.ok(cells.every(([x]) => x >= 0 && x < COLS));
});

// --- gravity, soft drop, lock delay ------------------------------------------
test('gravity moves the piece down over time', () => {
  const game = new TetrisGame(5);
  const y0 = game.active.y;
  game.update(1100, false); // level 1 gravity is 1 row/second
  assert.ok(game.active.y > y0, `expected fall from ${y0}, got ${game.active.y}`);
});

test('soft drop is faster than gravity and scores 1 point per cell', () => {
  const game = new TetrisGame(6);
  const y0 = game.active.y;
  game.update(60, true); // 20x speed: 50ms per row at level 1
  assert.ok(game.active.y > y0);
  assert.ok(game.score >= 1, 'soft drop awards points');
});

test('lock delay: grounded piece locks after 500ms, not immediately', () => {
  const game = new TetrisGame(8);
  game.active.y = game.ghostY(); // rest on the floor
  const first = game.active.type;
  game.update(400, false);
  assert.equal(game.active.type, first, 'still falling after 400ms');
  game.update(200, false);
  assert.notEqual(game.active, null);
  assert.ok(game.pieces >= 1, 'piece locked once 500ms elapsed');
});

test('hard drop locks instantly and scores 2 points per cell', () => {
  const game = new TetrisGame(9);
  const drop = game.ghostY() - game.active.y;
  game.hardDrop();
  assert.equal(game.pieces, 1);
  assert.ok(game.score >= 2 * drop);
});

// --- line clears & scoring -----------------------------------------------------
function wellGame(rowsFilled) {
  // Bottom `rowsFilled` rows filled except column 9, plus a stray block
  // so no perfect-clear bonus interferes with the expected scores.
  const game = new TetrisGame(11);
  for (let r = 0; r < rowsFilled; r++) {
    const y = ROWS - 1 - r;
    for (let x = 0; x < COLS - 1; x++) game.board[y][x] = 'J';
  }
  game.board[20][0] = 'J';
  game.queue.unshift('I');
  game.spawnNext();
  game.active.rotation = 1; // vertical I in column x+2
  game.active.x = COLS - 3; // -> column 9, the well
  game.active.y = ROWS - 4; // cells at rows ROWS-4..ROWS-1
  return game;
}

test('single line clear scores 100 x level', () => {
  const game = wellGame(1);
  game.hardDrop(); // already at the bottom: no drop points
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
});

test('tetris (4 lines) scores 800 x level', () => {
  const game = wellGame(4);
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
});

test('T-spin (no lines) scores 400 x level', () => {
  const game = new TetrisGame(14);
  game.queue.unshift('T');
  game.spawnNext();
  // Final pose: T pointing up at (3, 37); fill three of its box corners,
  // including both top (front) corners, then rotate into place and lock.
  game.board[37][3] = 'J';
  game.board[37][5] = 'J';
  game.board[39][3] = 'J';
  game.active.x = 3;
  game.active.y = 37;
  game.active.rotation = 1;
  assert.ok(game.rotate(-1));
  assert.equal(game.active.rotation, 0);
  game.hardDrop(); // already grounded: drop distance 0
  assert.equal(game.lines, 0);
  assert.equal(game.score, 400);
});

test('level rises every 10 lines', () => {
  const game = wellGame(1);
  game.lines = 9;
  assert.equal(game.level, 1);
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test('guideline gravity speeds up with level', () => {
  assert.ok(Math.abs(gravitySecondsPerRow(1) - 1) < 1e-9);
  assert.ok(gravitySecondsPerRow(5) < gravitySecondsPerRow(2));
  assert.ok(gravitySecondsPerRow(10) < gravitySecondsPerRow(5));
});

// --- hold ----------------------------------------------------------------------
test('hold swaps pieces once per drop and re-arms after locking', () => {
  const game = new TetrisGame(12);
  const first = game.active.type;
  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.canHold, false);
  const second = game.active.type;
  game.holdPiece(); // refused until the piece locks
  assert.equal(game.active.type, second);
  assert.equal(game.hold, first);
  game.hardDrop();
  assert.equal(game.canHold, true);
  game.holdPiece(); // now allowed
  assert.equal(game.active.type, first);
});

// --- top-out -------------------------------------------------------------------
test('blocked spawn ends the game (top-out)', () => {
  const game = new TetrisGame(13);
  // Fill the spawn rows solid, then force the next spawn.
  for (let y = 15; y < 20; y++) game.board[y].fill('J');
  game.spawnNext();
  assert.equal(game.gameOver, true);
});

console.log(`\n${passed} smoke tests passed`);
