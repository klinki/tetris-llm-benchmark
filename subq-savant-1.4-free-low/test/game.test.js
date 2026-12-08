import assert from 'node:assert/strict';
import test from 'node:test';

import { Bag } from '../dist/bag.js';
import { Board } from '../dist/board.js';
import { Game } from '../dist/game.js';
import { PIECE_TYPES, ROTATIONS } from '../dist/pieces.js';

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('7-bag deals every piece once per bag', () => {
  const bag = new Bag(seededRandom(42));
  for (let bagIndex = 0; bagIndex < 3; bagIndex++) {
    const drawn = new Set();
    for (let i = 0; i < 7; i++) drawn.add(bag.next());
    assert.equal(drawn.size, 7);
    for (const type of PIECE_TYPES) assert.ok(drawn.has(type), `bag is missing ${type}`);
  }
});

test('every rotation state of every piece has four cells', () => {
  for (const type of PIECE_TYPES) {
    for (const matrix of ROTATIONS[type]) {
      const cells = matrix.flat().filter(Boolean).length;
      assert.equal(cells, 4, `${type} rotation has ${cells} cells`);
    }
  }
});

test('board detects collisions with walls, floor and locked cells', () => {
  const board = new Board();
  const matrix = ROTATIONS.O[0];
  assert.equal(board.collides(matrix, -1, 0), true, 'left wall');
  assert.equal(board.collides(matrix, 9, 0), true, 'right wall');
  assert.equal(board.collides(matrix, 0, 19), true, 'floor');
  assert.equal(board.collides(matrix, 0, 0), false);
  board.grid[0][0] = 'I';
  assert.equal(board.collides(matrix, 0, 0), true, 'locked cell');
});

test('locking a piece clears completed lines', () => {
  const board = new Board();
  for (let x = 0; x < board.width; x++) board.grid[19][x] = 'J';
  board.grid[19][0] = null;
  const { cleared } = board.lock(ROTATIONS.O[0], 0, 18, 'O');
  assert.deepEqual(cleared, [19]);
  assert.equal(board.grid[19][0], 'O');
  assert.equal(board.grid[19][1], 'O');
  assert.equal(board.grid[19].slice(2).every((cell) => cell === null), true);
  assert.equal(board.grid[18].every((cell) => cell === null), true);
});

test('gravity moves the active piece down', () => {
  const game = new Game({ random: seededRandom(1) });
  const start = game.active.y;
  game.update(1000);
  assert.equal(game.active.y, start + 1);
});

test('hard drop locks the piece and spawns the next one', () => {
  const game = new Game({ random: seededRandom(2) });
  const first = game.active.type;
  const next = game.nextQueue[0];
  game.hardDrop();
  assert.equal(game.active.type, next);
  assert.ok(game.score > 0);
  assert.ok(game.board.grid.flat().includes(first));
});

test('hold swaps once per piece', () => {
  const game = new Game({ random: seededRandom(3) });
  const first = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.holdType, first);
  assert.equal(game.hold(), false);
  game.hardDrop();
  assert.equal(game.hold(), true);
});

test('clearing four lines scores a tetris', () => {
  const game = new Game({ random: seededRandom(4) });
  for (let y = 16; y < 20; y++) {
    for (let x = 0; x < game.board.width; x++) {
      if (x !== 3) game.board.grid[y][x] = 'J';
    }
  }
  game.active = { type: 'I', matrix: ROTATIONS.I[1], rotation: 1, x: 1, y: 0 };
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.ok(game.score >= 800, `expected at least 800 points, got ${game.score}`);
});

test('rotation succeeds against the left wall using wall kicks', () => {
  const game = new Game({ random: seededRandom(5) });
  game.active = { type: 'T', matrix: ROTATIONS.T[0], rotation: 0, x: -1, y: 5 };
  assert.equal(game.rotate(1), true);
  assert.ok(game.active.x >= -1);
});

test('game ends when a piece cannot spawn', () => {
  const game = new Game({ random: seededRandom(6) });
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 9; x++) game.board.grid[y][x] = 'I';
  }
  game.hardDrop();
  assert.equal(game.gameOver, true);
});

test('restart clears the board and score', () => {
  const game = new Game({ random: seededRandom(7) });
  game.hardDrop();
  game.score = 999;
  game.reset();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.gameOver, false);
  assert.equal(game.board.grid.flat().every((cell) => cell === null), true);
});
