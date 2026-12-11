import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, WIDTH, HEIGHT, PREVIEWS, LOCK_MS, gravityMs } from '../dist/game.js';
import { bags, cells, shapes } from '../dist/pieces.js';

const block = { shape: 'J', star: false };
const floor = HEIGHT - 1;

function emptyGame(shape = 'T') {
  const game = new Game(() => 0.5);
  for (const row of game.board) row.fill(null);
  game.active = { shape, angle: 0, x: 3, y: 0 };
  return game;
}

test('every bag contains exactly one of each shape', () => {
  const stream = bags(Math.random);
  for (let i = 0; i < 50; i++) {
    assert.deepEqual(new Set(shapes.map(() => stream.next().value)), new Set(shapes));
  }
});

test('hold consumes one preview only when empty, and resets on lock', () => {
  const game = new Game();
  const first = game.active.shape;
  const [next, after] = game.next;
  assert.equal(new Set([first, ...game.next]).size, PREVIEWS + 1);
  game.rotate(1);
  assert.ok(game.hold());
  assert.equal(game.active.shape, next);
  assert.equal(game.held, first);
  assert.equal(game.next[0], after);
  assert.equal(game.next.length, PREVIEWS);
  assert.ok(!game.hold());
  game.hardDrop();
  const queue = [...game.next];
  assert.ok(game.hold());
  assert.equal(game.held, after);
  assert.deepEqual(game.next, queue);
  assert.equal(game.active.shape, first);
  assert.equal(game.active.angle, 0);
});

test('each piece rotates in both directions and returns to its starting position', () => {
  for (const shape of shapes) {
    const game = emptyGame(shape);
    const start = { ...game.active };
    for (const turn of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        assert.ok(game.rotate(turn));
        assert.equal(new Set(cells(shape, game.active.angle).map(String)).size, 4);
      }
      assert.deepEqual(game.active, start);
    }
  }
});

test('rotation uses wall and floor kicks, and a blocked turn is atomic', () => {
  const game = emptyGame();
  game.rotate(1);
  while (game.move(-1)) {}
  assert.equal(game.active.x, -1);
  assert.ok(game.rotate(-1));
  assert.equal(game.active.x, 0);
  game.active.y = floor - 1;
  assert.ok(game.rotate(-1));
  assert.equal(game.active.y, floor - 2);

  const bar = emptyGame('I');
  bar.rotate(1);
  while (bar.move(-1)) {}
  assert.equal(bar.active.x, -2);
  assert.ok(bar.rotate(1));
  assert.equal(bar.active.x, 0);

  const stuck = emptyGame();
  stuck.active.y = 5;
  for (const row of stuck.board) row.fill(block);
  for (const [x, y] of cells('T')) stuck.board[y + 5][x + 3] = null;
  const before = { ...stuck.active };
  assert.ok(!stuck.rotate(1));
  assert.deepEqual(stuck.active, before);
});

test('ghost predicts hard drop, with one point for soft and two for hard', () => {
  const game = emptyGame('O');
  game.board[floor - 2][5] = block;
  game.softDrop();
  game.tick(100, true);
  assert.equal(game.active.y, 3);
  assert.equal(game.score, 3);
  const y = game.landingY;
  assert.equal(y, floor - 4);
  game.hardDrop();
  assert.equal(game.score, 3 + 2 * (y - 3));
  assert.equal(game.board[y][4].shape, 'O');
  assert.equal(game.board[y + 1][5].shape, 'O');
});

test('lock delay starts on contact and only the first 15 adjustments reset it', () => {
  const game = emptyGame('O');
  game.active.y = floor - 2;
  game.tick(1000 + LOCK_MS - 1);
  assert.equal(game.board[floor][4], null);
  for (let i = 0; i < 16; i++) {
    game.move(i % 2 ? -1 : 1);
    if (i < 15) game.tick(LOCK_MS - 1);
  }
  assert.equal(game.board[floor][4], null);
  game.tick(1);
  assert.equal(game.board[floor][4].shape, 'O');
});

function prepareFour(game) {
  game.active = { shape: 'I', angle: 1, x: 2, y: HEIGHT - 4 };
  for (let i = HEIGHT - 4; i < HEIGHT; i++) {
    game.board[i].fill(block);
    game.board[i][4] = null;
  }
}

test('consecutive difficult clears award chain and combo bonuses at the current level', () => {
  const game = emptyGame();
  game.lines = 2;
  game.board[floor - 4][0] = block;
  prepareFour(game);
  game.hardDrop();
  assert.equal(game.lines, 6);
  assert.equal(game.score, 800);
  game.board[floor - 4][0] = block;
  prepareFour(game);
  game.hardDrop();
  assert.equal(game.score, 800 + 1200 + 50);
  assert.equal(game.level, 2);
  assert.equal(gravityMs(1), 1000);
  assert.ok(Math.abs(gravityMs(2) - 793) < 0.001);
  assert.ok(gravityMs(30) > 0);
  game.hardDrop();
  assert.equal(game.combo, -1);
  assert.ok(game.backToBack);
});

test('clearing the final blocks awards a perfect clear', () => {
  const game = emptyGame();
  prepareFour(game);
  game.hardDrop();
  assert.equal(game.score, 800 + 2000);
  assert.ok(game.board.flat().every(cell => !cell));
});

test('three occupied corners and a final rotation score a spin', () => {
  const game = emptyGame();
  game.active = { shape: 'T', x: 3, y: floor - 2, angle: 1 };
  game.board[floor - 2][3] = game.board[floor - 2][5] = block;
  game.board[floor][3] = block;
  assert.ok(game.rotate(-1));
  game.hardDrop();
  assert.equal(game.score, 400);
});

test('star deposits cycle, and collecting the third star triggers a bonus and new rows', () => {
  const game = new Game();
  for (let wave = 0; wave < 6; wave++) {
    assert.equal(game.board.length, HEIGHT);
    assert.ok(game.board.every(row => row.length === WIDTH && row.includes(null)));
    assert.equal(game.board.flat().filter(cell => cell?.star).length, 3);
    const stars = game.board.flat().filter(cell => cell?.star);
    for (const row of game.board) row.fill(null);
    for (let i = 0; i < 3; i++) {
      const row = game.board[floor];
      row.fill(block, 0, 6);
      row[1] = stars[i];
      game.active = { shape: 'I', x: 6, y: floor - 1, angle: 0 };
      const { score, level } = game;
      game.hardDrop();
      assert.equal(game.starCount, (i + 1) % 3);
      assert.equal(game.score - score, (900 + 50 * game.combo + (i === 2 ? 1000 : 0)) * level);
    }
  }
});

test('blocked spawn ends the game and rejects subsequent play', () => {
  const game = emptyGame();
  game.next[0] = 'T';
  game.board[0][4] = block;
  game.hardDrop();
  assert.ok(game.over);
  const score = game.score;
  assert.ok(!game.hold() && !game.softDrop() && !game.move(1) && !game.rotate(-1));
  game.hardDrop();
  game.tick(10000);
  assert.equal(game.score, score);
});

test('the opening well can be cleared with a square to collect two stars', () => {
  const game = new Game(() => 0);
  assert.equal(game.active.shape, 'O');
  assert.ok(game.move(-1));
  const drop = game.landingY - game.active.y;
  game.hardDrop();
  assert.equal(game.score, 300 + 2 * drop);
  assert.equal(game.lines, 2);
  assert.equal(game.starCount, 2);
  assert.equal(game.board[floor][1].star, true);
});

test('swapping in a blocked hold piece also ends play', () => {
  const game = emptyGame('I');
  game.held = 'O';
  game.board[0][5] = block;
  game.hold();
  assert.ok(game.over);
});

test('fast gravity lands on the stack and starts a fresh lock delay', () => {
  const game = emptyGame('T');
  game.lines = 140;
  game.board[floor - 4][4] = block;
  const landing = game.landingY;
  const travel = gravityMs(game.level) * landing;
  game.tick(travel + LOCK_MS - 1);
  assert.equal(game.active.y, landing);
  assert.equal(game.board[landing][4], null);
  game.tick(2);
  assert.equal(game.board[landing][4].shape, 'T');
});
