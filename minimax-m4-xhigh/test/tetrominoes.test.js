import assert from 'node:assert/strict';
import test from 'node:test';
import { cellsOf, COLORS, kicksFor, PIECE_TYPES, sizeOf } from '../dist/tetrominoes.js';

const ROTATIONS = [0, 1, 2, 3];

/** Turns cells a quarter turn clockwise inside a box of the given size. */
function turnClockwise(cells, size) {
  return cells.map(([x, y]) => [size - 1 - y, x]);
}

const cellKey = ([x, y]) => `${x},${y}`;

/** A shape as a sorted, comparable string. */
const shapeKey = (cells) => cells.map(cellKey).sort().join(' ');

test('every shape has four cells in each of four rotations', () => {
  for (const type of PIECE_TYPES) {
    for (const rotation of ROTATIONS) {
      const cells = cellsOf(type, rotation);
      assert.equal(cells.length, 4, `${type} in rotation ${rotation}`);
      assert.equal(new Set(cells.map(cellKey)).size, 4, `${type} in rotation ${rotation} repeats a cell`);
    }
  }
});

test('cells stay inside the bounding box', () => {
  for (const type of PIECE_TYPES) {
    const size = sizeOf(type);
    for (const rotation of ROTATIONS) {
      for (const [x, y] of cellsOf(type, rotation)) {
        assert.ok(x >= 0 && x < size && y >= 0 && y < size, `${type} ${rotation} at ${x},${y}`);
      }
    }
  }
});

test('turning a shape clockwise moves it to the next rotation state', () => {
  for (const type of PIECE_TYPES) {
    if (type === 'O') continue; // O looks the same in every state
    for (const rotation of ROTATIONS) {
      const turned = turnClockwise(cellsOf(type, rotation), sizeOf(type));
      assert.equal(shapeKey(turned), shapeKey(cellsOf(type, (rotation + 1) % 4)), `${type} from ${rotation}`);
    }
  }
});

test('every shape has its own colour', () => {
  const colours = PIECE_TYPES.map((type) => COLORS[type]);
  assert.equal(new Set(colours).size, PIECE_TYPES.length);
});

test('kick tables try the turn in place first, then four offsets', () => {
  for (const type of PIECE_TYPES) {
    for (const rotation of ROTATIONS) {
      for (const clockwise of [true, false]) {
        const kicks = kicksFor(type, rotation, clockwise);
        assert.deepEqual(kicks[0], [0, 0], `${type} from ${rotation}`);
        assert.equal(kicks.length, type === 'O' ? 1 : 5, `${type} from ${rotation}`);
      }
    }
  }
});

test('the I piece has its own kick table', () => {
  // Turning an upright I against the right wall needs a shift of two columns.
  assert.deepEqual(kicksFor('I', 1, true)[1], [-1, 0]);
  assert.deepEqual(kicksFor('T', 1, true)[1], [1, 0]);
});
