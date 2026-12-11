import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, WIDTH, HEIGHT, LOCK_MS, gravity, shapes, pattern } from '../dist/game.js';

const block = { kind: 'wing', star: false };

function emptyGame(kind = 'crown', x = 4, y = 3) {
  const game = new Game(() => 0.3);
  for (const row of game.board) row.fill(null);
  game.active = { x, y, kind, rotation: 0 };
  game.phase = 'playing';
  return game;
}

test('the starting gap matches the ghost, with a star and one cleared row', () => {
  const game = new Game();
  game.advance(99999);
  assert.equal(game.phase, 'ready');
  assert.equal(game.active.y, 3);
  assert.equal(game.landingY, 16);
  const next = game.queue[0];
  game.act('drop');
  assert.equal(game.score, 26 + 100 + 250);
  assert.equal(game.lines, 1);
  assert.equal(game.active.kind, next);
  assert.equal(game.board.length, HEIGHT);
  assert.ok(game.board.every(row => row.length === WIDTH));
  assert.equal(game.board[17][4].kind, 'crown');
});

test('each bag contains all seven shapes exactly once', () => {
  const game = emptyGame();
  for (let i = 0; i < 10; i++) {
    const bag = [];
    for (let j = 0; j < 7; j++) {
      bag.push(game.active.kind);
      assert.ok(game.queue.length >= 3);
      game.act('drop');
      for (const row of game.board) row.fill(null);
    }
    assert.deepEqual(bag.sort(), Object.keys(shapes).sort());
  }
});

test('hold works once per placement and resets orientation on swap', () => {
  const game = new Game();
  const next = game.queue[0];
  game.act('cw');
  assert.ok(game.act('hold'));
  assert.equal(game.active.kind, next);
  assert.equal(game.held, 'crown');
  assert.equal(game.act('hold'), false);
  game.act('drop');
  const current = game.active.kind;
  const queue = [...game.queue];
  assert.ok(game.act('hold'));
  assert.equal(game.held, current);
  assert.equal(game.active.kind, 'crown');
  assert.equal(game.active.rotation, 0);
  assert.deepEqual(game.queue, queue);
});

test('every shape rotates both ways without drifting in open space', () => {
  for (const kind of Object.keys(shapes)) {
    const game = emptyGame(kind);
    const start = {...game.active};
    for (const action of ['cw', 'ccw']) {
      for (let i = 0; i < 4; i++) assert.ok(game.act(action));
      assert.deepEqual(game.active, start);
    }
  }
});

test('wall and floor kicks keep all tiles in bounds', () => {
  const game = emptyGame('shuttle', 0, HEIGHT - 1);
  assert.equal(game.act('left'), false);
  assert.ok(game.act('cw'));
  assert.equal(game.active.y, HEIGHT - 3);
  assert.ok(game.act('left'));
  assert.ok(game.act('ccw'));
  assert.equal(game.active.x, 0);
  assert.equal(game.active.rotation, 0);
});

test('blocked movement and rotation leave the active shape unchanged', () => {
  const game = emptyGame('shuttle');
  for (const row of game.board) row.fill(block);
  game.board[3].fill(null, 4, 7);
  const original = { ...game.active };
  for (const action of ['cw', 'ccw', 'left', 'right', 'soft']) {
    assert.equal(game.act(action), false);
    assert.deepEqual(game.active, original);
  }
  assert.equal(game.score, 0);
});

test('gravity, soft drop, hard drop and pause', () => {
  const game = emptyGame();
  game.advance(gravity(1) - 1);
  assert.equal(game.active.y, 3);
  game.advance(1);
  assert.equal(game.active.y, 4);
  game.act('soft');
  assert.equal(game.score, 1);
  game.phase = 'paused';
  game.advance(50000);
  assert.equal(game.act('drop'), false);
  assert.equal(game.active.y, 5);
  game.phase = 'playing';
  game.act('drop');
  assert.equal(game.score, 1 + (HEIGHT - 2 - 5) * 2);
  assert.equal(game.locks, 1);
});

test('landing starts lock delay, and moving resets it up to 15 times', () => {
  const game = emptyGame('shuttle', 4, HEIGHT - 2);
  game.advance(gravity(1) + LOCK_MS - 1);
  assert.equal(game.locks, 0);
  for (let i = 0; i < 16; i++) {
    game.act(i % 2 ? 'right' : 'left');
    if (i < 15) game.advance(LOCK_MS - 1);
    assert.equal(game.locks, 0);
  }
  game.advance(1);
  assert.equal(game.locks, 1);
});

test('multi-row clears, combos, speed and level scoring', () => {
  const game = emptyGame('shuttle', 4, HEIGHT - 3);
  game.active.rotation = 1;
  game.lines = 7;
  for (const row of game.board.slice(-3)) {
    row.fill(block);
    row[4] = null;
  }
  game.act('drop');
  assert.equal(game.level, 2);
  assert.ok(gravity(2) < gravity(1));
  assert.equal(game.lines, 10);
  assert.equal(game.score, 900);
  assert.ok(game.board.flat().every(cell => !cell));
  game.active = { x: 4, y: HEIGHT - 1, kind: 'shuttle', rotation: 0 };
  game.board.at(-1).fill(block).fill(null, 4, 7);
  game.act('drop');
  assert.equal(game.score, 900 + (100 + 50) * 2);
  game.act('drop');
  assert.equal(game.combo, 0);
});

test('blocked spawn ends play after a lock or hold', () => {
  for (const action of ['drop', 'hold']) {
    const game = emptyGame();
    game.board[0].fill(block, 3, 9);
    game.act(action);
    assert.equal(game.phase, 'over');
    const score = game.score;
    assert.equal(game.act('drop'), false);
    game.advance(5000);
    assert.equal(game.score, score);
  }
});

test('repeated hard drops top out without overlapping an existing tile', () => {
  const game = new Game(() => 0.6);
  while (game.phase !== 'over' && game.locks < HEIGHT) {
    const { x, kind, rotation } = game.active;
    for (const b of pattern(kind, rotation)) {
      assert.equal(game.board[game.landingY + b.y][x + b.x], null);
    }
    game.act('drop');
  }
  assert.equal(game.phase, 'over');
});
