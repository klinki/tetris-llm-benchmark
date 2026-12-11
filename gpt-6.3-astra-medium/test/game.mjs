import test from "node:test";
import assert from "node:assert/strict";
import { Game, bag, cells, shapes, height, width } from "../dist/game.js";

test("each bag contains every piece once", () => {
  for (let i = 0; i < 50; i++)
    assert.deepEqual(
      bag().sort(),
      shapes.map((_, i) => i),
    );
});

test("rotations are reversible and kick away from the wall", () => {
  const game = new Game();
  for (const kind of bag()) {
    const start = { kind, x: 5, y: 5, angle: 0 };
    game.active = start;
    assert.ok(game.rotate(1));
    assert.ok(game.rotate(-1));
    assert.deepEqual(game.active, start);
  }
  game.active = { kind: 2, x: 0, y: 5, angle: 1 };
  assert.equal(game.move(-1), false);
  assert.ok(game.rotate(1));
  assert.equal(game.active.x, 1);
});

test("hold is limited to once per placement and swap preserves queue", () => {
  const game = new Game();
  const first = game.active.kind;
  game.hold();
  const second = game.active;
  game.hold();
  assert.equal(game.active, second);
  game.drop();
  const queue = [...game.queue];
  game.hold();
  assert.equal(game.active.kind, first);
  assert.deepEqual(game.queue, queue);
});

test("gravity, soft drop, landing projection and hard drop points", () => {
  const game = new Game();
  const y = game.active.y;
  game.tick(game.interval);
  assert.equal(game.active.y, y + 1);
  game.tick(35, true);
  assert.equal(game.active.y, y + 2);
  const target = game.ghost();
  game.drop();
  for (const [x, y] of cells(target)) assert.ok(game.board[y][x]);
  assert.equal(game.score, 1 + 2 * (target.y - y - 2));
});

test("ground movement refreshes the half-second lock timer", () => {
  const game = new Game();
  game.active = game.ghost();
  game.tick(499);
  game.move(1);
  game.tick(499);
  assert.ok(!game.board.flat().some(Boolean));
  game.tick(1);
  assert.ok(game.board.flat().some(Boolean));
});

test("prism bonus, row removal, level and gravity change", () => {
  const game = new Game();
  const interval = game.interval;
  game.lines = 9;
  game.board[height - 1].fill(1).fill(-1, 0, 2).fill(0, 4, 7);
  game.active = { kind: 2, x: 5, y: height - 1, angle: 0 };
  game.drop();
  assert.equal(game.lines, 10);
  assert.equal(game.score, 600);
  assert.equal(game.level, 2);
  assert.ok(game.interval < interval);
  assert.ok(!game.board.flat().some(Boolean));
});

test("blocked spawn ends play and freezes the board", () => {
  const game = new Game();
  game.active = game.ghost();
  game.board[0] = Array(width).fill(1);
  game.board[0][0] = 0;
  game.drop();
  assert.ok(game.over);
  const state = JSON.stringify(game);
  game.drop();
  game.hold();
  game.tick(1000);
  assert.equal(JSON.stringify(game), state);
});
