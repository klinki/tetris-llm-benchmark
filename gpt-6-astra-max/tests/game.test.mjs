import test from "node:test";
import assert from "node:assert/strict";
import { Game, emptyBoard, HEIGHT, HIDDEN_ROWS, WIDTH, LOCK_DELAY, MAX_LOCK_RESETS } from "../dist/game.js";
import { cellsOf, PIECE_TYPES, SHAPES, SevenBag } from "../dist/pieces.js";
import { gravityInterval, scoreClear } from "../dist/scoring.js";

function random(seed = 123) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function fresh() {
  const game = new Game(random());
  game.start();
  return game;
}

function active(game, type, rotation = 0, x = 3, y = 25) {
  game.active = { type, rotation, x, y };
  assert.ok(game.fits(game.active), "test fixture must be a valid piece position");
}

function lineFixture(game, count, perfect = false) {
  game.board = emptyBoard();
  if (!perfect) game.board[25][0] = "Z";
  for (let y = HEIGHT - count; y < HEIGHT; y++) {
    game.board[y].fill("J");
    game.board[y][5] = null;
  }
  active(game, "I", 1, 3, HEIGHT - 4);
}

function spinFixture(game, mini = false, clearLine = true) {
  game.board[37][3] = "J";
  game.board[39][3] = "J";
  game.board[mini ? 39 : 37][5] = "J";
  if (clearLine) {
    game.board[38].fill("J");
    for (const x of [3, 4, 5]) game.board[38][x] = null;
  }
  active(game, "T", 3, 3, 37);
  assert.equal(game.rotate(1), true);
}

test("seven-bag deals every shape exactly once per bag without long droughts", () => {
  const bag = new SevenBag(random());
  const last = new Map();
  for (let b = 0; b < 100; b++) {
    const seven = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual([...seven].sort(), [...PIECE_TYPES].sort());
    seven.forEach((type, index) => {
      const at = b * 7 + index;
      if (last.has(type)) assert.ok(at - last.get(type) <= 13);
      last.set(type, at);
    });
  }
});

test("board rows are independent and the next queue always has five pieces", () => {
  const game = fresh();
  assert.equal(game.board.length, 40);
  game.board[39][0] = "J";
  assert.equal(game.board[38][0], null);
  assert.equal(game.next.length, 5);
  for (let i = 0; i < 5; i++) {
    const expected = game.next[0];
    game.hardDrop();
    assert.equal(game.active.type, expected);
    assert.equal(game.next.length, 5);
  }
});

test("each rotation contains four cells and four turns return to the original geometry", () => {
  for (const type of PIECE_TYPES) {
    const game = fresh();
    active(game, type);
    const initial = cellsOf(game.active);
    for (let i = 0; i < 4; i++) {
      assert.equal(SHAPES[type][i].length, 4);
      assert.equal(new Set(SHAPES[type][i].map(String)).size, 4);
      assert.equal(game.rotate(1), true);
    }
    assert.deepEqual(cellsOf(game.active), initial);
    game.rotate(-1);
    game.rotate(1);
    assert.deepEqual(cellsOf(game.active), initial);
  }
});

test("movement stops at both walls and does not overwrite the stack", () => {
  const game = fresh();
  active(game, "T", 0, 0);
  assert.equal(game.move(-1), false);
  for (let i = 0; i < 20; i++) game.move(1);
  assert.equal(game.active.x, 7);
  const before = { ...game.active };
  assert.equal(game.move(1), false);
  assert.deepEqual(game.active, before);
  game.board[26][6] = "Z";
  assert.equal(game.move(-1), false);
});

for (const type of ["J", "L", "S", "T", "Z"]) {
  test(`${type} uses the JLSTZ left-wall kick`, () => {
    const game = fresh();
    active(game, type, 1, -1);
    assert.equal(game.rotate(-1), true);
    assert.equal(game.active.x, 0);
    assert.equal(game.active.rotation, 0);
  });
}

test("I uses its distinct two-column wall kick", () => {
  const game = fresh();
  active(game, "I", 1, -2);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.x, 0);
  assert.equal(game.active.rotation, 0);
});

test("SRS floor kicks lift T and I pieces by their specified offsets", () => {
  const t = fresh();
  active(t, "T", 0, 4, 38);
  assert.equal(t.rotate(1), true);
  assert.deepEqual(t.active, { type: "T", rotation: 1, x: 3, y: 37 });
  const i = fresh();
  active(i, "I", 0, 3, 38);
  assert.equal(i.rotate(1), true);
  assert.deepEqual(i.active, { type: "I", rotation: 1, x: 4, y: 36 });
});

test("a completely blocked rotation leaves the piece unchanged", () => {
  const game = fresh();
  active(game, "T");
  const before = { ...game.active };
  game.board.forEach((row) => row.fill("J"));
  cellsOf(game.active).forEach(([x, y]) => { game.board[y][x] = null; });
  assert.equal(game.rotate(1), false);
  assert.deepEqual(game.active, before);
});

test("O rotates without shifting its occupied cells", () => {
  const game = fresh();
  active(game, "O", 0, -1, 38);
  const before = cellsOf(game.active);
  game.rotate(1);
  assert.deepEqual(cellsOf(game.active), before);
});

test("gravity starts at one row per second and accelerates with level", () => {
  const game = fresh();
  const y = game.active.y;
  game.update(999);
  assert.equal(game.active.y, y);
  game.update(1);
  assert.equal(game.active.y, y + 1);
  assert.equal(game.score, 0);
  assert.equal(game.elapsed, 1000);
  assert.equal(gravityInterval(1), 1000);
  assert.equal(gravityInterval(2), 793);
  assert.ok(gravityInterval(15) < 10);
  assert.equal(gravityInterval(100), gravityInterval(15));
});

test("held soft drop runs at 20 times gravity and scores only traversed cells", () => {
  const game = fresh();
  const y = game.active.y;
  game.setSoftDrop(true);
  assert.equal(game.active.y, y + 1);
  assert.equal(game.score, 1);
  game.update(100);
  assert.equal(game.active.y, y + 3);
  assert.equal(game.score, 3);
  game.setSoftDrop(false);
  game.update(1000);
  assert.equal(game.active.y, y + 4);
  assert.equal(game.score, 3);
});

test("hard drop matches the ghost, awards two points per row, and locks immediately", () => {
  const game = fresh();
  active(game, "L");
  game.board[37][5] = "J";
  const old = { ...game.active };
  const ghost = game.ghostY();
  assert.ok(game.fits({ ...old, y: ghost }));
  assert.equal(game.fits({ ...old, y: ghost + 1 }), false);
  const distance = game.hardDrop();
  assert.equal(distance, ghost - old.y);
  assert.equal(game.score, distance * 2);
  assert.equal(game.pieces, 1);
  for (const [x, y] of cellsOf({ ...old, y: ghost })) assert.equal(game.board[y][x], "L");
});

test("blocked soft drops award no points and retain the normal lock delay", () => {
  const game = fresh();
  active(game, "O", 0, 3, 38);
  assert.equal(game.softDrop(), false);
  assert.equal(game.score, 0);
  assert.equal(game.pieces, 0);
  game.update(LOCK_DELAY);
  assert.equal(game.pieces, 1);
});

test("lock delay starts at contact, not at the beginning of the update", () => {
  const game = fresh();
  active(game, "O", 0, 3, 37);
  game.update(1000);
  assert.equal(game.active.y, 38);
  assert.equal(game.pieces, 0);
  game.update(499);
  assert.equal(game.pieces, 0);
  game.update(1);
  assert.equal(game.pieces, 1);
});

test("successful grounded moves reset locking at most fifteen times", () => {
  const game = fresh();
  active(game, "O", 0, 3, 38);
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    game.update(400);
    assert.equal(game.move(i % 2 === 0 ? 1 : -1), true);
    assert.equal(game.pieces, 0);
  }
  game.update(400);
  game.move(-1);
  game.update(100);
  assert.equal(game.pieces, 1);
});

test("failed movement cannot extend the lock delay", () => {
  const game = fresh();
  active(game, "O", 0, -1, 38);
  game.update(450);
  for (let i = 0; i < 30; i++) assert.equal(game.move(-1), false);
  game.update(50);
  assert.equal(game.pieces, 1);
});

test("hold works once per piece and a swapped piece has its spawn orientation", () => {
  const game = fresh();
  const original = game.active.type;
  const expected = game.next[0];
  assert.equal(game.hold(), true);
  assert.equal(game.held, original);
  assert.equal(game.active.type, expected);
  assert.equal(game.hold(), false);
  game.hardDrop();
  const outgoing = game.active.type;
  game.rotate(1);
  game.move(-1);
  const queue = [...game.next];
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, original);
  assert.equal(game.active.rotation, 0);
  assert.equal(game.active.x, 3);
  assert.equal(game.held, outgoing);
  assert.deepEqual(game.next, queue);
});

for (const [lines, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
  test(`${lines}-line clear removes full rows and scores ${points} at level 1`, () => {
    const game = fresh();
    lineFixture(game, lines);
    game.hardDrop();
    assert.equal(game.lines, lines);
    assert.equal(game.score, points);
    assert.equal(game.board.length, HEIGHT);
    assert.ok(game.board.every((row) => row.length === WIDTH && row.some((cell) => cell === null)));
    assert.equal(game.board[25 + lines][0], "Z");
  });
}

test("line clears use the previous level, then advance every ten lines", () => {
  const game = fresh();
  game.lines = 9;
  lineFixture(game, 1);
  game.hardDrop();
  assert.equal(game.score, 100);
  assert.equal(game.level, 2);
  assert.equal(game.lines, 10);
});

test("consecutive Tetrises receive back-to-back and combo bonuses", () => {
  const game = fresh();
  lineFixture(game, 4);
  game.hardDrop();
  lineFixture(game, 4);
  game.hardDrop();
  assert.equal(game.score, 800 + 1200 + 50);
  assert.equal(game.combo, 1);
  assert.equal(game.lastClear.backToBack, true);
});

test("empty locks reset combo but preserve back-to-back; ordinary clears break it", () => {
  const game = fresh();
  lineFixture(game, 4);
  game.hardDrop();
  game.board = emptyBoard();
  active(game, "O", 0, 0, 38);
  game.hardDrop();
  assert.equal(game.combo, -1);
  assert.equal(game.backToBack, true);
  lineFixture(game, 1);
  game.hardDrop();
  assert.equal(game.backToBack, false);
  assert.equal(game.combo, 0);
});

test("perfect clears add a bonus, including the back-to-back Tetris bonus", () => {
  const game = fresh();
  lineFixture(game, 4, true);
  game.hardDrop();
  assert.equal(game.score, 2800);
  assert.equal(game.lastClear.perfectClear, true);
  assert.ok(game.board.every((row) => row.every((cell) => cell === null)));
  lineFixture(game, 4, true);
  game.hardDrop();
  assert.equal(game.lastClear.points, 1200 + 3200 + 50);
});

for (const [mini, lines, expected] of [[false, true, 800], [false, false, 400], [true, true, 200], [true, false, 100]]) {
  test(`${mini ? "mini" : "full"} T-spin ${lines ? "single" : "zero"} is recognized after rotation and a zero-distance drop`, () => {
    const game = fresh();
    spinFixture(game, mini, lines);
    assert.equal(game.hardDrop(), 0);
    assert.equal(game.lastClear.spin, mini ? "mini" : "full");
    assert.equal(game.lastClear.points, expected);
  });
}

test("three occupied corners without a final rotation do not count as a T-spin", () => {
  const game = fresh();
  game.board[37][3] = game.board[37][5] = game.board[39][3] = "J";
  active(game, "T", 0, 3, 37);
  game.hardDrop();
  assert.equal(game.lastClear.spin, "none");
});

test("T-spin double/triple and mini-double scoring scales with the level", () => {
  for (const [spin, lines, points] of [["full", 2, 1200], ["full", 3, 1600], ["mini", 2, 400]]) {
    const result = scoreClear({ spin, lines, level: 3, combo: -1, backToBack: false, perfectClear: false });
    assert.equal(result.points, points * 3);
    assert.equal(result.backToBack, true);
  }
});

test("a blocked next spawn ends the game and further commands have no effect", () => {
  const game = fresh();
  game.next[0] = "O";
  game.board[18][4] = "J";
  active(game, "I", 0, 3, 38);
  game.hardDrop();
  assert.equal(game.status, "over");
  assert.equal(game.active, null);
  const snapshot = JSON.stringify(game.board);
  const elapsed = game.elapsed;
  assert.equal(game.move(1), false);
  assert.equal(game.rotate(1), false);
  assert.equal(game.hold(), false);
  game.hardDrop();
  game.update(10000);
  assert.equal(JSON.stringify(game.board), snapshot);
  assert.equal(game.elapsed, elapsed);
});

test("swapping a held piece into an obstructed spawn also tops out", () => {
  const game = fresh();
  active(game, "T", 0, 3, 30);
  game.held = "I";
  game.board[19][3] = "J";
  assert.equal(game.hold(), true);
  assert.equal(game.status, "over");
});

test("full lock-out ends the game; a partially visible piece may survive", () => {
  const above = fresh();
  above.board[20][1] = "J";
  active(above, "O", 0, 0, 18);
  above.hardDrop();
  assert.equal(above.status, "over");
  const partial = fresh();
  partial.board[21][1] = "J";
  active(partial, "O", 0, 0, 19);
  partial.hardDrop();
  assert.equal(partial.status, "playing");
  assert.equal(partial.board[19][1], "O");
});

test("pause freezes timers and commands; resume preserves the remaining lock time", () => {
  const game = fresh();
  active(game, "O", 0, 3, 38);
  game.update(400);
  const before = { ...game.active };
  game.pause();
  game.update(10000);
  game.move(1);
  game.rotate(1);
  game.hold();
  game.hardDrop();
  assert.deepEqual(game.active, before);
  assert.equal(game.elapsed, 400);
  game.resume();
  game.update(100);
  assert.equal(game.pieces, 1);
});

test("restart clears board, hold, score, combos, timers, and input state", () => {
  const game = fresh();
  game.hold();
  game.setSoftDrop(true);
  game.update(500);
  game.hardDrop();
  game.pause();
  game.start();
  assert.equal(game.status, "playing");
  assert.equal(game.score, 0);
  assert.equal(game.elapsed, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.pieces, 0);
  assert.equal(game.level, 1);
  assert.equal(game.held, null);
  assert.equal(game.canHold, true);
  assert.equal(game.combo, -1);
  assert.equal(game.backToBack, false);
  assert.ok(game.board.every((row) => row.every((cell) => cell === null)));
  const y = game.active.y;
  game.update(50);
  assert.equal(game.active.y, y);
});

test("a large update is equivalent to smaller updates, including fast gravity", () => {
  for (const lines of [0, 80, 140]) {
    const single = fresh();
    const stepped = fresh();
    single.lines = stepped.lines = lines;
    single.update(5000);
    for (let i = 0; i < 500; i++) stepped.update(10);
    assert.deepEqual(single.board, stepped.board);
    assert.equal(single.pieces, stepped.pieces);
    assert.deepEqual(single.active, stepped.active);
    assert.ok(Math.abs(single.elapsed - stepped.elapsed) < 0.001);
  }
});

test("seeded games maintain board and queue invariants through many actions", () => {
  for (let seed = 1; seed <= 50; seed++) {
    const rng = random(seed);
    const game = new Game(rng);
    game.start();
    for (let piece = 0; piece < 100 && game.status === "playing"; piece++) {
      if (rng() > 0.7) game.hold();
      for (let move = 0; move < 12; move++) {
        game.rotate(rng() > 0.5 ? 1 : -1);
        game.move(rng() > 0.5 ? 1 : -1);
        game.update(rng() * 40);
      }
      game.hardDrop();
      assert.equal(game.next.length, 5);
      assert.equal(game.board.length, HEIGHT);
      assert.ok(game.board.every((row) => row.length === WIDTH && row.every((cell) => cell === null || PIECE_TYPES.includes(cell))));
      assert.ok(game.score >= 0);
      if (game.active) {
        assert.ok(game.fits(game.active));
        assert.ok(cellsOf(game.active).some(([, y]) => y >= HIDDEN_ROWS - 2));
      }
    }
  }
});
