import assert from 'node:assert/strict';
import { gravityForLevel, TetrisGame } from '../dist/engine.js';
import { COLS, ROWS, SHAPES } from '../dist/pieces.js';

function seeded(seed) {
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function gameWith(type, random = seeded(42)) {
  const game = new TetrisGame({}, random);
  game.active = { type, rotation: 0, x: 3, y: -1 };
  return game;
}

// Seven-bag fairness: the next seven pieces contain each tetromino exactly once.
{
  const game = new TetrisGame({}, seeded(7));
  const first = game.active.type;
  const bag = [first, ...game.next];
  for (let i = 0; i < 6; i++) {
    game.hardDrop();
    bag.push(game.active.type);
  }
  assert.equal(new Set(bag).size, 7, `bag contained ${bag.join(',')}`);
}

// Gravity follows the Guideline curve and accelerates with level.
{
  assert.equal(gravityForLevel(1), 1);
  assert.ok(gravityForLevel(10) < gravityForLevel(1));
}

// Movement cannot cross walls or into occupied cells.
{
  const game = gameWith('O');
  for (let i = 0; i < 20; i++) game.move(-1);
  assert.equal(game.active.x, 0);
  assert.equal(game.move(-1), false);
  game.board[0][1] = 'T';
  assert.equal(game.move(1), false);
  game.board[0][1] = null;
  assert.equal(game.move(1), true);
}

// Rotation, including O's no-op.
{
  const game = gameWith('T');
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 1);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 0);
  game.active = { type: 'O', rotation: 0, x: 3, y: 0 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 0);
}

// Ghost piece and hard drop land on the floor with the correct drop score.
{
  const game = gameWith('I');
  game.active = { type: 'I', rotation: 0, x: 3, y: -1 };
  assert.equal(game.ghostY(), 18);
  const before = game.score;
  game.hardDrop();
  assert.equal(game.score, before + 2 * 19);
  assert.ok(game.board[19].slice(3, 7).every(cell => cell === 'I'));
  assert.equal(game.canHold, true);
}

// Hold swaps once per piece, then becomes available after locking.
{
  const game = gameWith('T');
  const original = game.active.type;
  const upcoming = game.next[0];
  game.holdPiece();
  assert.equal(game.hold, original);
  assert.equal(game.active.type, upcoming);
  assert.equal(game.canHold, false);
  game.holdPiece();
  assert.equal(game.active.type, upcoming);
  game.hardDrop();
  assert.equal(game.canHold, true);
  const second = game.active.type;
  game.holdPiece();
  assert.equal(game.active.type, original);
  assert.equal(game.hold, second);
}

// Clearing a single line removes it and scores at the current level.
{
  const game = gameWith('O');
  game.board[19] = Array(COLS).fill('J');
  game.board[19][4] = null;
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.equal(game.board[19].filter(Boolean).length, 2);
  assert.equal(game.combo, 0);
}

// Four-line clear scores a Tetris and increments the level at ten lines.
{
  const game = gameWith('I');
  for (let y = 16; y < 20; y++) {
    game.board[y] = Array(COLS).fill('J');
    game.board[y][5] = null;
  }
  game.active = { type: 'I', rotation: 1, x: 3, y: -1 };
  game.lines = 9;
  const before = game.score;
  game.hardDrop();
  assert.equal(game.lines, 13);
  assert.equal(game.level, 2);
  assert.equal(game.score - before, 800 + 34);
  assert.equal(game.lastClear, 'Tetris');
  assert.equal(game.backToBack, true);
}

// Pause freezes gravity and input, and restart resets all session state.
{
  const game = gameWith('T');
  game.togglePause();
  const y = game.active.y;
  game.update(5000);
  assert.equal(game.active.y, y);
  assert.equal(game.move(1), false);
  game.togglePause();
  game.update(16);
  game.restart();
  assert.equal(game.status, 'playing');
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.hold, null);
  assert.ok(game.board.every(row => row.every(cell => cell === null)));
}

// Lock delay gives the player 500ms, then locks automatically.
{
  const game = gameWith('T');
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.update(400);
  assert.equal(game.active.type, 'O');
  game.update(150);
  assert.notEqual(game.active.type, 'O');
}

// Locking above the visible field ends the game.
{
  let over = false;
  const game = new TetrisGame({ onGameOver: () => { over = true; } }, seeded(1));
  for (let y = 0; y < ROWS; y++) game.board[y] = Array(COLS).fill('Z');
  game.active = { type: 'I', rotation: 0, x: 3, y: -2 };
  game.hardDrop();
  assert.equal(over, true);
  assert.equal(game.status, 'gameover');
}

// Board dimensions and shape data are consistent.
{
  assert.equal(COLS, 10);
  assert.equal(ROWS, 20);
  for (const rotations of Object.values(SHAPES)) {
    assert.equal(rotations.length, 4);
    for (const matrix of rotations) assert.equal(matrix.flat().reduce((a, b) => a + b, 0), 4);
  }
}

console.log('All Tetris logic tests passed.');
