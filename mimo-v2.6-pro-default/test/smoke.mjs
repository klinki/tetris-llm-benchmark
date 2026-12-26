// Headless smoke tests for the game logic (board, pieces, scoring, game rules).
// Run with `npm test` - builds src/ into dist/ and exercises the compiled logic.

import assert from 'node:assert/strict';

import { COLS, HIDDEN_ROWS, ROWS, gravityIntervalMs } from '../dist/constants.js';
import { PIECE_TYPES, SevenBag, cellsOf, kicksFor } from '../dist/pieces.js';
import {
  clearRows,
  collides,
  createGrid,
  detectTSpin,
  fullRows,
  merge,
} from '../dist/board.js';
import { TetrisGame, clearScore } from '../dist/game.js';

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log(`ok   ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL ${name}`);
    console.error(error);
  }
}

const SPAWN = { x: 3, y: HIDDEN_ROWS };

test('7-bag deals every piece exactly once per bag', () => {
  const bag = new SevenBag();
  for (let i = 0; i < 40; i++) {
    const dealt = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual([...dealt].sort(), [...PIECE_TYPES].sort());
  }
});

test('four rotations return every piece to its spawn state', () => {
  for (const type of PIECE_TYPES) {
    for (let r = 0; r < 4; r++) {
      const start = cellsOf(type, r).map(String).sort();
      let cells = cellsOf(type, r);
      for (let i = 0; i < 4; i++) {
        const next = ((r + i + 1) % 4);
        cells = cellsOf(type, next);
      }
      assert.deepEqual(cells.map(String).sort(), start);
    }
  }
});

test('kicks are screen oriented (y grows down)', () => {
  // 0 -> R for JLSTZ: second kick is (-1, +1) in the guideline (y up).
  const kicks = kicksFor('T', 0, 1);
  assert.deepEqual(kicks[0], [0, 0]);
  assert.deepEqual(kicks[2], [-1, -1]);
});

test('SRS rotation kicks a grounded piece off the floor', () => {
  const game = new TetrisGame();
  game.current = { type: 'T', rotation: 0, x: 3, y: ROWS - 2 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.current.rotation, 1);
  assert.equal(game.current.x, 2);
  assert.equal(game.current.y, ROWS - 3);
});

test('rotation in open field keeps the piece in place', () => {
  const game = new TetrisGame();
  game.current = { type: 'J', rotation: 0, x: 3, y: 6 };
  for (let i = 0; i < 4; i++) game.rotate(1);
  assert.equal(game.current.rotation, 0);
  assert.deepEqual([game.current.x, game.current.y], [3, 6]);
});

test('collision detects walls, floor and stack', () => {
  const grid = createGrid();
  const t = cellsOf('T', 0);
  assert.equal(collides(grid, t, -1, 5), true); // left wall
  assert.equal(collides(grid, t, COLS - 2, 5), true); // right wall
  assert.equal(collides(grid, t, 3, ROWS - 1), true); // floor
  assert.equal(collides(grid, t, 3, 5), false);
  grid[6][4] = 'I';
  assert.equal(collides(grid, t, 3, 5), true); // stack
});

test('full rows are cleared and the stack falls', () => {
  const grid = createGrid();
  for (let x = 0; x < COLS; x++) grid[ROWS - 1][x] = 'I';
  grid[ROWS - 2][0] = 'T';
  assert.deepEqual(fullRows(grid), [ROWS - 1]);
  clearRows(grid, [ROWS - 1]);
  assert.equal(grid[ROWS - 1][0], 'T');
  assert.equal(grid[ROWS - 2][0], null);
});

test('hard drop scores two points per row and locks the piece', () => {
  const game = new TetrisGame();
  const distance = game.ghostDistance();
  assert.ok(distance > 0);
  game.hardDrop();
  assert.equal(game.score, distance * 2);
  assert.equal(game.lines, 0);
  assert.equal(game.current.y, HIDDEN_ROWS); // a fresh piece spawned
});

test('hard drop I clears a tetris and scores 800', () => {
  const game = new TetrisGame();
  for (let y = ROWS - 4; y < ROWS; y++) {
    for (let x = 0; x < COLS - 1; x++) grid_fill(game, y, x);
  }
  game.current = { type: 'I', rotation: 1, x: 7, y: HIDDEN_ROWS };
  const distance = game.ghostDistance();
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, distance * 2 + 800);
  assert.equal(game.level, 1);
});

function grid_fill(game, y, x) {
  game.grid[y][x] = 'J';
}

test('soft drop scores one point per row', () => {
  const game = new TetrisGame();
  game.setSoftDrop(true);
  const y0 = game.current.y;
  game.update(120);
  assert.equal(game.current.y, y0 + 2);
  assert.equal(game.score, 2);
});

test('gravity drops the piece at the level interval', () => {
  assert.equal(gravityIntervalMs(1), 1000);
  const game = new TetrisGame();
  const y0 = game.current.y;
  game.update(1001);
  assert.equal(game.current.y, y0 + 1);
  game.update(500);
  assert.equal(game.current.y, y0 + 1); // not yet
  game.update(600);
  assert.equal(game.current.y, y0 + 2);
});

test('ghost piece lands on the floor', () => {
  const game = new TetrisGame();
  assert.equal(game.ghostY(), ROWS - 2);
});

test('guideline scoring table', () => {
  assert.deepEqual(clearScore(1, 'none', 1, false, 0), { score: 100, difficult: false });
  assert.deepEqual(clearScore(2, 'none', 1, false, 0), { score: 300, difficult: false });
  assert.deepEqual(clearScore(3, 'none', 1, false, 0), { score: 500, difficult: false });
  assert.deepEqual(clearScore(4, 'none', 2, false, 0), { score: 1600, difficult: true });
  assert.deepEqual(clearScore(4, 'none', 1, true, 0), { score: 1200, difficult: true });
  assert.deepEqual(clearScore(1, 'full', 1, true, 0), { score: 1200, difficult: true });
  assert.deepEqual(clearScore(2, 'full', 1, false, 0), { score: 1200, difficult: true });
  assert.deepEqual(clearScore(1, 'mini', 3, false, 2), { score: 900, difficult: true });
  assert.deepEqual(clearScore(0, 'full', 1, false, 0), { score: 0, difficult: false });
});

test('T-spin uses the three-corner rule', () => {
  const grid = createGrid();
  // T at rotation 1 (pointing right), box origin (3, 3): corners (3,3) (5,3) (3,5) (5,5).
  const full = createGrid();
  full[3][3] = 'I';
  full[3][5] = 'I';
  full[5][5] = 'I';
  assert.equal(detectTSpin(full, 'T', 1, 3, 3, true), 'full');

  const mini = createGrid();
  mini[3][3] = 'I';
  mini[3][5] = 'I';
  mini[5][3] = 'I';
  assert.equal(detectTSpin(mini, 'T', 1, 3, 3, true), 'mini');

  assert.equal(detectTSpin(grid, 'T', 1, 3, 3, true), 'none');
  assert.equal(detectTSpin(full, 'T', 1, 3, 3, false), 'none');
  assert.equal(detectTSpin(full, 'I', 1, 3, 3, true), 'none');
});

test('T-spin single scores 800 when the last action was a rotation', () => {
  const game = new TetrisGame();
  for (let x = 0; x < COLS; x++) if (x !== 4) game.grid[ROWS - 1][x] = 'I';
  game.grid[ROWS - 3][3] = 'I';
  game.current = { type: 'T', rotation: 2, x: 3, y: ROWS - 3 };
  game.lastActionWasRotation = true;
  game.lockPiece();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 800);
  assert.equal(game.lastTSpin, 'full');
});

test('the same lock without a rotation scores a plain single', () => {
  const game = new TetrisGame();
  for (let x = 0; x < COLS; x++) if (x !== 4) game.grid[ROWS - 1][x] = 'I';
  game.grid[ROWS - 3][3] = 'I';
  game.current = { type: 'T', rotation: 2, x: 3, y: ROWS - 3 };
  game.lastActionWasRotation = false;
  game.lockPiece();
  assert.equal(game.score, 100);
  assert.equal(game.lastTSpin, 'none');
});

test('hold swaps the piece once per drop', () => {
  const game = new TetrisGame();
  const first = game.current.type;
  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.holdUsed, true);
  const second = game.current.type;
  game.holdPiece(); // ignored until the piece locks
  assert.equal(game.hold, first);
  assert.equal(game.current.type, second);
  game.hardDrop(); // drop and lock the second piece
  assert.equal(game.holdUsed, false);
  const third = game.current.type;
  game.holdPiece();
  assert.equal(game.hold, third);
  assert.equal(game.current.type, first);
});

test('lock delay locks the piece after 500ms and resets on move', () => {
  const game = new TetrisGame();
  game.current = { type: 'T', rotation: 0, x: 3, y: ROWS - 2 };
  game.update(300);
  assert.equal(game.current.y, ROWS - 2);
  assert.equal(game.move(-1), true); // resets the lock delay
  game.update(300);
  assert.equal(game.current.y, ROWS - 2); // still the same piece
  game.update(300);
  assert.equal(game.current.y, HIDDEN_ROWS); // locked, a new piece spawned
});

test('a blocked spawn tops the game out', () => {
  const game = new TetrisGame();
  for (let y = HIDDEN_ROWS; y < HIDDEN_ROWS + 3; y++) {
    for (let x = 0; x < COLS; x++) game.grid[y][x] = 'I';
  }
  game.holdPiece();
  assert.equal(game.gameOver, true);
  assert.equal(game.move(1), false);
});

test('restart resets the game', () => {
  const game = new TetrisGame();
  game.score = 1234;
  game.lines = 21;
  game.level = 3;
  game.gameOver = true;
  game.hold = 'T';
  game.restart();
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.gameOver, false);
  assert.equal(game.hold, null);
  assert.equal(game.grid.flat().every((cell) => cell === null), true);
  assert.equal(game.nextPieces().length, 5);
});

test('merge writes the piece into the grid', () => {
  const grid = createGrid();
  merge(grid, cellsOf('O', 0), 3, 5, 'O');
  assert.equal(grid[5][3], 'O');
  assert.equal(grid[5][4], 'O');
  assert.equal(grid[6][3], 'O');
  assert.equal(grid[6][4], 'O');
  assert.equal(grid[5][5], null);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
