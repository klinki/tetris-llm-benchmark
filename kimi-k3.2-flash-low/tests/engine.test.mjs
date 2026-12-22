import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../dist/engine.js';
import { COLS, HIDDEN_ROWS } from '../dist/constants.js';

test('7-bag randomizer yields all seven pieces per bag', () => {
  const seen = [];
  const game = new Game();
  for (let i = 0; i < 14; i++) {
    seen.push(game.active.type);
    game.hardDrop();
    for (let y = 0; y < game.board.length; y++) game.board[y].fill(null);
  }
  const bag1 = new Set(seen.slice(0, 7));
  const bag2 = new Set(seen.slice(7, 14));
  assert.equal(bag1.size, 7);
  assert.equal(bag2.size, 7);
});

test('hard drop locks piece and spawns next', () => {
  const game = new Game();
  const first = game.active.type;
  const second = game.queue[0];
  game.hardDrop();
  assert.notEqual(game.active, null);
  assert.equal(game.active.type, second);
  assert.equal(game.board.flat().filter(Boolean).length, 4);
  assert.ok(first);
});

test('ghost piece matches hard drop row', () => {
  const game = new Game();
  const gy = game.ghostY();
  assert.ok(gy > game.active.y);
  assert.ok(game.fits(game.active.type, game.active.rotation, game.active.x, gy));
  assert.ok(!game.fits(game.active.type, game.active.rotation, game.active.x, gy + 1));
});

test('hold swaps once per lock and restores on lock', () => {
  const game = new Game();
  const t1 = game.active.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, t1);
  assert.equal(game.holdPiece(), false);
  game.hardDrop();
  assert.equal(game.canHold, true);
});

test('rotation and wall kick keep piece inside board', () => {
  const game = new Game();
  for (let i = 0; i < 20 && game.move(-1); i++);
  assert.equal(game.rotate(1), true);
  assert.ok(game.fits(game.active.type, game.active.rotation, game.active.x, game.active.y));
});

test('line clear scores and increments lines', () => {
  const game = new Game();
  // Fill bottom row except where I piece will drop vertically? Use flat I in row.
  for (let x = 4; x < COLS; x++) game.board[HIDDEN_ROWS + 19][x] = 'J';
  game.active = { type: 'I', rotation: 0, x: 3, y: HIDDEN_ROWS };
  // Move I so it doesn't clear immediately? Direct setup: fill all but 4 cells and drop I.
  const g2 = new Game();
  for (let x = 4; x < COLS; x++) g2.board[HIDDEN_ROWS + 19][x] = 'L';
  g2.active = { type: 'I', rotation: 0, x: 0, y: HIDDEN_ROWS };
  // I rotation 0 occupies local row 1, so drop to bottom.
  g2.hardDrop();
  assert.equal(g2.lines, 1);
  assert.ok(g2.score >= 100);
});

test('top-out occurs on blocked spawn', () => {
  const game = new Game();
  for (let x = 0; x < COLS - 1; x++) {
    game.board[HIDDEN_ROWS - 1][x] = 'Z';
    game.board[HIDDEN_ROWS][x] = 'Z';
  }
  game.hardDrop();
  assert.equal(game.gameOver, true);
});
