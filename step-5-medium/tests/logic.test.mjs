import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, HEIGHT, WIDTH } from '../dist/game.js';
import { PIECE_TYPES, cells, kicks, nextRotation } from '../dist/pieces.js';

function emptyGame(seed = 42) { return new Game(seed); }

function clearBoard(game) {
  game.board = Array.from({ length: HEIGHT }, () => Array(WIDTH).fill(null));
}

test('board starts empty with an active piece and a full queue', () => {
  const game = emptyGame();
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  assert.ok(PIECE_TYPES.includes(game.active.type));
  assert.equal(game.queue.length, 20);
});

test('seven-bag randomizer emits every piece exactly once per bag', () => {
  const game = emptyGame(123);
  const sequence = [];
  for (let i = 0; i < 42; i++) {
    sequence.push(game.active.type);
    game.hardDrop();
    clearBoard(game);
  }
  for (let start = 0; start < sequence.length; start += 7) {
    assert.deepEqual(sequence.slice(start, start + 7).sort(), [...PIECE_TYPES].sort());
  }
});

test('identical seeds produce identical sequences', () => {
  const a = emptyGame(999);
  const b = emptyGame(999);
  assert.deepEqual(a.queue, b.queue);
  assert.equal(a.active.type, b.active.type);
});

test('pieces move but cannot leave the walls', () => {
  const game = emptyGame();
  clearBoard(game);
  game.active = { type: 'O', rotation: 0, x: 0, y: 2 };
  assert.equal(game.move(-1), false);
  assert.equal(game.active.x, 0);
  assert.equal(game.move(1), true);
  game.active.x = WIDTH - 2;
  assert.equal(game.move(1), false);
});

test('all pieces have four cells in all four rotation states', () => {
  for (const type of PIECE_TYPES) {
    for (let rotation = 0; rotation < 4; rotation++) {
      assert.equal(cells({ type, rotation, x: 0, y: 0 }).length, 4);
      assert.equal(nextRotation(rotation, 1), (rotation + 1) % 4);
      assert.equal(nextRotation(rotation, -1), (rotation + 3) % 4);
      assert.equal(kicks(type, rotation, nextRotation(rotation, 1)).length, type === 'O' ? 1 : 5);
    }
  }
});

test('SRS floor kick permits rotating a flat I piece at the floor', () => {
  const game = emptyGame();
  clearBoard(game);
  game.active = { type: 'I', rotation: 0, x: 3, y: 18 };
  assert.equal(game.collides(game.active), false);
  assert.equal(game.rotate(1), true);
  assert.equal(game.collides(game.active), false);
  assert.equal(game.active.rotation, 1);
});

test('hard drop lands at the ghost position and locks immediately', () => {
  const game = emptyGame();
  clearBoard(game);
  game.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  const ghost = game.ghost();
  game.hardDrop();
  assert.equal(game.board[ghost.y][4], 'O');
  assert.equal(game.board[ghost.y + 1][4], 'O');
  assert.equal(game.board[0][4], null);
  assert.ok(game.score > 0);
});

test('clearing four lines awards a Tetris and increases the level', () => {
  const game = emptyGame();
  clearBoard(game);
  for (let y = HEIGHT - 4; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH - 1; x++) game.board[y][x] = 'S';
  }
  // Start at level 3 so scoring multiplies by the current level.
  game.lines = 20;
  game.level = 3;
  game.active = { type: 'I', rotation: 1, x: 7, y: 16 };
  game.hardDrop();
  assert.equal(game.lines, 24);
  assert.equal(game.level, 3);
  assert.equal(game.board.flat().filter(Boolean).length, 0);
  assert.ok(game.score >= 2400);
  assert.match(game.lastClear, /TETRIS/);
});

test('hold can be used once per piece and swaps the next spawn', () => {
  const game = emptyGame();
  clearBoard(game);
  const first = game.active.type;
  const upNext = game.queue[0];
  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.active.type, upNext);
  game.holdPiece();
  assert.equal(game.hold, upNext);
  assert.equal(game.active.type, first);
});

test('gravity and lock delay advance only while playing', () => {
  const game = emptyGame();
  clearBoard(game);
  game.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  const y = game.active.y;
  game.tick(200);
  assert.equal(game.active.y, y);
  for (let i = 0; i < 40; i++) game.tick(200);
  assert.ok(game.active.y > y);
  game.togglePause();
  const elapsed = game.elapsed;
  game.tick(1000);
  assert.equal(game.elapsed, elapsed);
});

test('top-out occurs when the next spawn is blocked', () => {
  const game = emptyGame();
  clearBoard(game);
  game.board[0][4] = 'T';
  game.active = { type: 'O', rotation: 0, x: 4, y: -1 };
  game.holdPiece();
  assert.equal(game.status, 'over');
  assert.equal(game.active, null);
  game.tick(1000);
  assert.equal(game.status, 'over');
  game.restart();
  assert.equal(game.status, 'playing');
});

test('soft drop earns one point per cell', () => {
  const game = emptyGame();
  clearBoard(game);
  game.active = { type: 'T', rotation: 0, x: 3, y: 0 };
  const y = game.active.y;
  game.softDrop();
  assert.equal(game.active.y, y + 1);
  assert.equal(game.score, 1);
});
