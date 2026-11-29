import test from 'node:test';
import assert from 'node:assert/strict';
import { ROTATIONS, TETROMINO_TYPES, createEmptyBoard, getWallKicks } from '../dist/tetromino.js';
import { BagRandomizer } from '../dist/randomizer.js';

function blockCount(matrix) {
  return matrix.flat().filter(Boolean).length;
}

test('every Guideline tetromino has four cells in every rotation', () => {
  for (const type of TETROMINO_TYPES) {
    const rotations = ROTATIONS[type];
    assert.equal(rotations.length, 4);
    for (const matrix of rotations) {
      assert.equal(blockCount(matrix), 4, `${type} should have four blocks`);
      assert.equal(matrix.length, matrix[0].length, `${type} matrix should be square`);
    }
  }
});

function rotateClockwise(matrix) {
  return matrix[0].map((_, x) => matrix.map((row) => row[x]).reverse());
}

test('four clockwise rotations restore the spawn orientation', () => {
  for (const type of TETROMINO_TYPES) {
    let matrix = ROTATIONS[type][0];
    for (let turn = 0; turn < 4; turn += 1) matrix = rotateClockwise(matrix);
    assert.deepEqual(matrix, ROTATIONS[type][0]);
    assert.deepEqual(rotateClockwise(ROTATIONS[type][0]), ROTATIONS[type][1]);
  }
});

test('rotation matrices form a consistent four-state cycle', () => {
  for (const type of TETROMINO_TYPES) {
    const [spawn, right, twice, left] = ROTATIONS[type];
    assert.ok(spawn && right && twice && left);
    if (type === 'O') {
      assert.deepEqual(right, spawn);
      assert.deepEqual(twice, spawn);
      assert.deepEqual(left, spawn);
      continue;
    }
    assert.notDeepEqual(spawn, right);
    assert.notDeepEqual(right, twice);
    assert.notDeepEqual(twice, left);
    assert.notDeepEqual(left, spawn);
  }
});

test('a 7-bag contains each shape exactly once per set', () => {
  const randomizer = new BagRandomizer(() => 0.37);
  const pieces = Array.from({ length: 28 }, () => randomizer.next());
  for (let start = 0; start < pieces.length; start += 7) {
    assert.deepEqual([...pieces.slice(start, start + 7)].sort(), [...TETROMINO_TYPES].sort());
  }
});

test('empty boards are independent 10 by 20 grids', () => {
  const first = createEmptyBoard();
  const second = createEmptyBoard();
  assert.equal(first.length, 20);
  assert.ok(first.every((row) => row.length === 10 && row.every((cell) => cell === null)));
  first[0][0] = 'I';
  assert.equal(second[0][0], null);
});

test('JLSTZ floor kicks use the SRS upward test offset', () => {
  const kicks = getWallKicks('T', 0, 1);
  assert.deepEqual(kicks[2], { x: -1, y: -1 });
  assert.equal(kicks.length, 5);
});

test('I-piece left-wall rotation tries the +2 SRS offset', () => {
  const kicks = getWallKicks('I', 1, 2);
  assert.deepEqual(kicks[2], { x: 2, y: 0 });
});
