import assert from "node:assert/strict";
import { test } from "node:test";
import { PieceQueue } from "../dist/pieceQueue.js";
import { PIECE_TYPES, kickTests, pieceCells, shapeCells, spawnPiece } from "../dist/pieces.js";

const sorted = (cells) => cells.map(String).sort();

test("pieces spawn flat side down on rows 21 and 22, centered and rounded left", () => {
  const columns = { I: [3, 6], O: [4, 5], J: [3, 5], L: [3, 5], S: [3, 5], T: [3, 5], Z: [3, 5] };
  for (const type of PIECE_TYPES) {
    const cells = pieceCells(spawnPiece(type));
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    assert.deepEqual([Math.min(...xs), Math.max(...xs)], columns[type], type);
    assert.equal(Math.min(...ys), 20, type);
    assert.ok(Math.max(...ys) <= 21, type);
  }
});

test("rotations follow SRS orientations", () => {
  assert.deepEqual(sorted(shapeCells("T", 1)), sorted([[1, 0], [1, 1], [1, 2], [2, 1]]));
  assert.deepEqual(sorted(shapeCells("I", 1)), sorted([[2, 0], [2, 1], [2, 2], [2, 3]]));
  assert.deepEqual(sorted(shapeCells("I", 3)), sorted([[1, 0], [1, 1], [1, 2], [1, 3]]));
  for (let rotation = 0; rotation < 4; rotation++) {
    assert.deepEqual(sorted(shapeCells("O", rotation)), sorted(shapeCells("O")));
  }
});

test("wall kicks match the SRS tables", () => {
  const table = [
    ["T", 0, 1, [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]],
    ["T", 1, -1, [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]],
    ["T", 1, 1, [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]]],
    ["T", 2, -1, [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]],
    ["T", 2, 1, [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]],
    ["T", 3, -1, [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]],
    ["T", 3, 1, [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]]],
    ["T", 0, -1, [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]],
    ["I", 0, 1, [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]],
    ["I", 1, -1, [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]],
    ["I", 1, 1, [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]],
    ["I", 2, -1, [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]],
    ["I", 2, 1, [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]]],
    ["I", 3, -1, [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]],
    ["I", 3, 1, [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]]],
    ["I", 0, -1, [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]],
  ];
  for (const [type, from, direction, expected] of table) {
    // Adding 0 turns -0 into 0.
    const actual = kickTests(type, from, direction).map(([x, y]) => [x + 0, y + 0]);
    assert.deepEqual(actual, expected, `${type} ${from} ${direction}`);
  }
});

test("every bag of seven contains each piece once", () => {
  const queue = new PieceQueue(Math.random);
  const preview = queue.peek(5);
  const dealt = Array.from({ length: 70 }, () => queue.next());
  assert.deepEqual(dealt.slice(0, 5), preview);
  for (let i = 0; i < dealt.length; i += 7) {
    assert.deepEqual(dealt.slice(i, i + 7).sort(), [...PIECE_TYPES].sort());
  }
});
