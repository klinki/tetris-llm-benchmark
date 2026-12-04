import test from "node:test";
import assert from "node:assert/strict";
import { Bag } from "../dist/bag.js";
import { Board } from "../dist/board.js";
import { COLS, ROWS } from "../dist/constants.js";
import { PIECES, PIECE_TYPES } from "../dist/pieces.js";
import { gravityIntervalMs, levelForLines, scoreClear } from "../dist/scoring.js";
import { getKicks } from "../dist/srs.js";
import { fillRow, seeded } from "./helpers.mjs";

const sorted = (cells) => [...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

test("every tetromino fills four cells inside its box in each rotation", () => {
  for (const type of PIECE_TYPES) {
    const piece = PIECES[type];
    assert.equal(piece.rotations.length, 4);
    for (const cells of piece.rotations) {
      assert.equal(cells.length, 4, type);
      for (const [row, col] of cells) {
        assert.ok(row >= 0 && row < piece.size && col >= 0 && col < piece.size, type);
      }
    }
  }
});

test("rotation states follow the Super Rotation System", () => {
  assert.deepEqual(sorted(PIECES.T.rotations[0]), [[0, 1], [1, 0], [1, 1], [1, 2]]);
  assert.deepEqual(sorted(PIECES.T.rotations[1]), [[0, 1], [1, 1], [1, 2], [2, 1]]);
  assert.deepEqual(sorted(PIECES.T.rotations[2]), [[1, 0], [1, 1], [1, 2], [2, 1]]);
  assert.deepEqual(sorted(PIECES.T.rotations[3]), [[0, 1], [1, 0], [1, 1], [2, 1]]);
  assert.deepEqual(sorted(PIECES.I.rotations[0]), [[1, 0], [1, 1], [1, 2], [1, 3]]);
  assert.deepEqual(sorted(PIECES.I.rotations[1]), [[0, 2], [1, 2], [2, 2], [3, 2]]);
  assert.deepEqual(sorted(PIECES.J.rotations[1]), [[0, 1], [0, 2], [1, 1], [2, 1]]);
  assert.deepEqual(sorted(PIECES.L.rotations[3]), [[0, 0], [0, 1], [1, 1], [2, 1]]);
  assert.deepEqual(sorted(PIECES.S.rotations[2]), [[1, 1], [1, 2], [2, 0], [2, 1]]);
  assert.deepEqual(sorted(PIECES.Z.rotations[1]), [[0, 2], [1, 1], [1, 2], [2, 1]]);
  assert.deepEqual(sorted(PIECES.O.rotations[3]), sorted(PIECES.O.rotations[0]));
});

test("every piece has its own Guideline colour", () => {
  assert.deepEqual(
    PIECE_TYPES.map((type) => PIECES[type].color),
    ["#00FFFF", "#FFFF00", "#800080", "#00FF00", "#FF0000", "#0000FF", "#FF7F00"],
  );
});

test("the bag deals every tetromino once per group of seven", () => {
  const bag = new Bag(seeded(42));
  for (let round = 0; round < 10; round++) {
    const group = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual([...group].sort(), [...PIECE_TYPES].sort());
  }
});

test("peeking at the queue does not deal anything", () => {
  const bag = new Bag(seeded(7));
  const upcoming = bag.peek(5);
  assert.deepEqual(bag.peek(5), upcoming);
  for (const type of upcoming) assert.equal(bag.next(), type);
});

test("walls and the floor block, the space above the field does not", () => {
  const board = new Board();
  assert.equal(board.isBlocked(-1, 0), false);
  assert.equal(board.isBlocked(0, -1), true);
  assert.equal(board.isBlocked(0, COLS), true);
  assert.equal(board.isBlocked(ROWS, 0), true);
  assert.equal(board.isBlocked(ROWS - 1, 0), false);
});

test("clearing lines drops the stack above them", () => {
  const board = new Board();
  fillRow(board, ROWS - 1);
  fillRow(board, ROWS - 2);
  board.place([[0, 2]], ROWS - 3, 0, 3);
  board.place([[0, 7]], ROWS - 4, 0, 4);

  assert.equal(board.clearLines(), 2);
  assert.equal(board.get(ROWS - 1, 2), 3);
  assert.equal(board.get(ROWS - 2, 7), 4);
  assert.equal(board.get(ROWS - 1, 0), 0);
  assert.equal(board.isEmpty(), false);
});

test("wall kick tables match the Super Rotation System", () => {
  assert.deepEqual(getKicks("T", 0, 1), [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]);
  assert.deepEqual(getKicks("T", 1, 0), [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]);
  assert.deepEqual(getKicks("T", 2, 3), [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]);
  assert.deepEqual(getKicks("I", 0, 1), [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]);
  assert.deepEqual(getKicks("I", 3, 0), [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]);
  assert.deepEqual(getKicks("O", 0, 3), [[0, 0]]);
});

test("gravity and levels follow the Guideline curve", () => {
  assert.equal(gravityIntervalMs(1), 1000);
  assert.ok(gravityIntervalMs(2) < gravityIntervalMs(1));
  assert.ok(gravityIntervalMs(10) < gravityIntervalMs(9));
  assert.equal(gravityIntervalMs(25), gravityIntervalMs(20));
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(29), 3);
});

test("scoring follows the Guideline", () => {
  const nothing = { lines: 0, tSpin: false, mini: false, level: 1, backToBack: false, combo: 1, perfectClear: false };
  const score = (overrides) => scoreClear({ ...nothing, ...overrides });

  assert.deepEqual(score({}), { points: 0, label: "", difficult: false });
  assert.deepEqual(score({ lines: 1 }), { points: 100, label: "Single", difficult: false });
  assert.deepEqual(score({ lines: 2 }), { points: 300, label: "Double", difficult: false });
  assert.deepEqual(score({ lines: 3 }), { points: 500, label: "Triple", difficult: false });
  assert.deepEqual(score({ lines: 4 }), { points: 800, label: "TETRIS", difficult: true });
  assert.deepEqual(score({ lines: 4, level: 3 }), { points: 2400, label: "TETRIS", difficult: true });
  assert.deepEqual(score({ tSpin: true }), { points: 400, label: "T-Spin", difficult: false });
  assert.deepEqual(score({ lines: 2, tSpin: true }), { points: 1200, label: "T-Spin Double", difficult: true });
  assert.deepEqual(score({ lines: 1, tSpin: true, mini: true }), {
    points: 200,
    label: "T-Spin Mini Single",
    difficult: true,
  });
  assert.deepEqual(score({ lines: 4, backToBack: true }), {
    points: 1200,
    label: "Back-to-Back TETRIS",
    difficult: true,
  });
  assert.deepEqual(score({ lines: 1, level: 2, combo: 3 }), { points: 400, label: "Single", difficult: false });
  assert.deepEqual(score({ lines: 4, perfectClear: true }), {
    points: 2800,
    label: "TETRIS Perfect Clear",
    difficult: true,
  });
  assert.deepEqual(score({ lines: 4, perfectClear: true, backToBack: true }), {
    points: 4400,
    label: "Back-to-Back TETRIS Perfect Clear",
    difficult: true,
  });
});
