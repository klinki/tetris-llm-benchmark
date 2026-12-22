import test from 'node:test';
import assert from 'node:assert/strict';
import { TetrisGame } from '../dist/engine.js';
import { SevenBag } from '../dist/randomizer.js';
import { COLS, ROWS, PIECE_TYPES, LOCK_DELAY_MS, gravityMsForLevel } from '../dist/constants.js';
import { getCells } from '../dist/tetromino.js';

function mulberry32(seed) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function createGame(seed = 1234) {
  return new TetrisGame(mulberry32(seed));
}

test('7-bag randomizer yields each piece exactly once per bag', () => {
  const bag = new SevenBag(mulberry32(42));
  for (let b = 0; b < 10; b++) {
    const group = Array.from({ length: 7 }, () => bag.next());
    assert.equal(new Set(group).size, 7);
    assert.deepEqual([...group].sort(), [...PIECE_TYPES].sort());
  }
});

test('initial game state has a 10x20 board and a next queue of 5 pieces', () => {
  const game = createGame();
  assert.equal(game.board.length, ROWS);
  assert.ok(game.board.every((row) => row.length === COLS));
  assert.ok(game.nextQueue.length >= 5);
  assert.equal(game.score, 0);
  assert.equal(game.level, 1);
  assert.equal(game.gameOver, false);
});

test('pieces cannot move past the side walls', () => {
  const game = createGame();
  for (let i = 0; i < 20; i++) game.move(-1);
  const minX = Math.min(...getCells(game.active.type, game.active.rotation, game.active.x, game.active.y).map((c) => c.x));
  assert.equal(minX, 0);
  for (let i = 0; i < 30; i++) game.move(1);
  const maxX = Math.max(...getCells(game.active.type, game.active.rotation, game.active.x, game.active.y).map((c) => c.x));
  assert.equal(maxX, COLS - 1);
});

test('SRS wall kick keeps rotations inside the playfield', () => {
  const game = createGame();
  // Force an I piece and place its vertical column flush against the left wall.
  game.active = { type: 'I', rotation: 1, x: -2, y: 5 };
  assert.equal(game.collides('I', 1, -2, 5), false);
  const rotated = game.rotate(1); // I: R -> 2 needs a horizontal kick here
  assert.equal(rotated, true);
  assert.equal(game.active.rotation, 2);
  for (const cell of getCells(game.active.type, game.active.rotation, game.active.x, game.active.y)) {
    assert.ok(cell.x >= 0 && cell.x < COLS, `cell x=${cell.x} out of bounds`);
  }
});

test('ghost piece predicts landing position and hard drop locks there', () => {
  const game = createGame();
  const ghostY = game.getGhostY();
  const cells = getCells(game.active.type, game.active.rotation, game.active.x, ghostY);
  assert.ok(cells.every((c) => c.y < ROWS));
  assert.ok(cells.some((c) => c.y === ROWS - 1 || game.board[c.y + 1][c.x] !== null));

  const beforeScore = game.score;
  game.hardDrop();
  assert.ok(game.score >= beforeScore + 2 * (ghostY - (-1)));
  assert.ok(game.board.flat().some((cell) => cell !== null));
  assert.equal(game.canHold, true);
});

test('Tetris line clear scores Guideline 800 and consecutive Tetris gets back-to-back', () => {
  const game = createGame();
  // Build a 4-row well at column 0 with some junk on row 10 to avoid perfect clear.
  for (let r = ROWS - 4; r < ROWS; r++) {
    for (let c = 1; c < COLS; c++) game.board[r][c] = 'J';
  }
  game.board[5][9] = 'L';

  game.active = { type: 'I', rotation: 1, x: -2, y: 14 };
  game.hardDrop();
  assert.equal(game.lastLock.lines, 4);
  assert.equal(game.lastLock.backToBack, false);
  assert.ok(game.score >= 800);
  assert.equal(game.lines, 4);

  // Second Tetris after clearing the junk so board stays non-empty.
  game.board[3][9] = 'S';
  for (let r = ROWS - 4; r < ROWS; r++) {
    for (let c = 1; c < COLS; c++) game.board[r][c] = 'J';
  }
  game.active = { type: 'I', rotation: 1, x: -2, y: 14 };
  game.hardDrop();
  assert.equal(game.lastLock.lines, 4);
  assert.equal(game.lastLock.backToBack, true);
});

test('hold swaps pieces and is limited to once per lock', () => {
  const game = createGame();
  const firstType = game.active.type;
  const queuedType = game.nextQueue[0];

  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, firstType);
  assert.equal(game.active.type, queuedType);
  assert.equal(game.canHold, false);

  assert.equal(game.hold(), false);

  game.hardDrop();
  assert.equal(game.canHold, true);
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, firstType);
});

test('lock delay locks a grounded piece after 500ms', () => {
  const game = createGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: ROWS - 2 };
  assert.equal(game.isGrounded(), true);

  const pieceRef = game.active;
  game.update(LOCK_DELAY_MS - 50);
  assert.equal(game.active, pieceRef);
  assert.equal(game.active.y, ROWS - 2);

  game.update(60);
  assert.notEqual(game.active, pieceRef);
});

test('gravity moves the piece down according to level speed', () => {
  const game = createGame();
  const y0 = game.active.y;
  game.update(gravityMsForLevel(1) * 2 + 5);
  assert.equal(game.active.y, y0 + 2);
});

test('T-spin detection awards full T-spin via 3-corner rule and rotation', () => {
  const game = createGame();
  // Corners of T box at (x=3, y=17)
  game.board[17][3] = 'J';
  game.board[17][5] = 'L';
  game.board[19][3] = 'S';

  game.active = { type: 'T', rotation: 0, x: 3, y: 17 };
  assert.equal(game.rotate(-1), true);
  assert.equal(game.rotate(1), true);

  game.lockPiece();
  assert.equal(game.lastLock.tspin, 'full');
  assert.ok(game.score >= 400);
});

test('top-out on blocked spawn ends the game and reset restarts cleanly', () => {
  const game = createGame();
  // Fill spawn cells except column 0 so rows are not cleared by the locking piece.
  for (let r = 0; r < 3; r++) {
    for (let c = 1; c < COLS; c++) game.board[r][c] = 'Z';
  }
  game.active = { type: 'O', rotation: 0, x: 0, y: 5 };
  game.lockPiece();
  assert.equal(game.gameOver, true);
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(1), false);

  game.reset();
  assert.equal(game.gameOver, false);
  assert.equal(game.score, 0);
  assert.ok(game.board.flat().every((c) => c === null));
});
