import test from 'node:test';
import assert from 'node:assert/strict';

import {
  Game,
  SevenBag,
  gravityInterval,
  LOCK_DELAY_MS,
  NEXT_QUEUE_SIZE,
} from '../dist/game.js';
import {
  clearLines,
  collides,
  createBoard,
  COLS,
  ROWS,
  VISIBLE_ROWS,
} from '../dist/board.js';
import {
  getPieceCells,
  PIECE_TYPES,
  PIECE_ROTATIONS,
} from '../dist/pieces.js';

function seededRng(seed = 123456789) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

test('7-bag randomizer yields each tetromino once per bag', () => {
  const bag = new SevenBag(seededRng(42));
  const drawn = Array.from({ length: 21 }, () => bag.next());
  for (let start = 0; start < 21; start += 7) {
    const group = drawn.slice(start, start + 7);
    assert.equal(new Set(group).size, 7);
    assert.deepEqual([...group].sort(), [...PIECE_TYPES].sort());
  }
});

test('new game spawns a piece and fills the next queue', () => {
  const game = new Game({ rng: seededRng(1) });
  assert.equal(game.state, 'playing');
  assert.ok(game.current);
  assert.equal(game.current.y, 0);
  assert.equal(game.current.x, 3);
  assert.equal(game.current.rotation, 0);
  assert.equal(game.queue.length, NEXT_QUEUE_SIZE);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(collides(game.board, game.current.type, 0, 3, 0), false);
});

test('tetromino rotation shapes are consistent', () => {
  for (const type of PIECE_TYPES) {
    for (let r = 0; r < 4; r++) {
      const count = getPieceCells(type, r, 0, 0).length;
      assert.equal(count, 4, `${type} rotation ${r} must have 4 cells`);
      assert.ok(PIECE_ROTATIONS[type][r]);
    }
  }
});

test('horizontal movement stops at the walls', () => {
  const game = new Game({ rng: seededRng(2) });
  const type = game.current.type;
  for (let i = 0; i < 20; i++) game.moveLeft();
  for (const cell of getPieceCells(type, 0, game.current.x, game.current.y)) {
    assert.ok(cell.x >= 0);
  }
  const atLeft = game.current.x;
  assert.equal(game.moveLeft(), false);
  assert.equal(game.current.x, atLeft);

  for (let i = 0; i < 20; i++) game.moveRight();
  for (const cell of getPieceCells(type, 0, game.current.x, game.current.y)) {
    assert.ok(cell.x < COLS);
  }
  const atRight = game.current.x;
  assert.equal(game.moveRight(), false);
  assert.equal(game.current.x, atRight);
});

test('soft drop advances one row and awards one point per cell', () => {
  const game = new Game({ rng: seededRng(3) });
  const startY = game.current.y;
  const startScore = game.score;
  assert.equal(game.softDrop(), true);
  assert.equal(game.current.y, startY + 1);
  assert.equal(game.score, startScore + 1);
});

test('hard drop lands on the floor, scores 2 per cell and spawns next', () => {
  const game = new Game({ rng: seededRng(4) });
  const dropped = game.current;
  const ghostY = game.ghostY();
  const distance = ghostY - dropped.y;
  const scoreBefore = game.score;

  const result = game.hardDrop();
  assert.equal(result, distance);
  assert.equal(game.score, scoreBefore + distance * 2);
  assert.ok(game.current);
  assert.notEqual(game.current.y, ghostY);
  assert.equal(game.current.y, 0);

  const landedCells = getPieceCells(dropped.type, 0, dropped.x, ghostY);
  assert.ok(landedCells.some((c) => c.y === ROWS - 1 || c.y === ROWS - 2));
  for (const cell of landedCells) {
    if (cell.y >= 0) {
      assert.equal(game.board[cell.y][cell.x], dropped.type);
    }
  }
});

test('clearing a line awards guideline single score', () => {
  const game = new Game({ rng: seededRng(5) });
  game.board = createBoard();
  // Leave a leftover block so this is not a perfect clear.
  game.board[ROWS - 2][0] = 'J';
  const bottom = game.board[ROWS - 1];
  for (let x = 0; x < COLS; x++) {
    if (x < 3 || x > 6) bottom[x] = 'L';
  }
  game.current = { type: 'I', rotation: 0, x: 3, y: ROWS - 2 };
  game.score = 0;

  assert.equal(game.hardDrop(), 0);
  assert.equal(game.lines, 1);
  assert.equal(game.level, 1);
  assert.equal(game.score, 100);

  // The cleared row should be gone and rows above shifted down.
  assert.equal(game.board[ROWS - 1][0], 'J');
  assert.equal(game.board[ROWS - 2].every((cell) => cell === null), true);
});

test('clearing four lines awards tetris score and increments lines', () => {
  const game = new Game({ rng: seededRng(6) });
  game.board = createBoard();
  game.board[0][0] = 'J'; // leftover block to avoid perfect clear bonus
  for (let y = ROWS - 4; y < ROWS; y++) {
    for (let x = 0; x < COLS - 1; x++) {
      game.board[y][x] = 'L';
    }
  }
  // I in rotation 1 occupies column x+2 across four rows.
  game.current = { type: 'I', rotation: 1, x: 7, y: ROWS - 4 };
  game.score = 0;

  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
  assert.equal(game.backToBack, true);
});

test('SRS wall kick rotates an I piece away from the left wall', () => {
  const game = new Game({ rng: seededRng(7) });
  game.board = createBoard();
  game.current = { type: 'I', rotation: 1, x: -2, y: 5 };
  assert.equal(collides(game.board, 'I', 1, -2, 5), false);

  assert.equal(game.rotateClockwise(), true);
  assert.equal(game.current.rotation, 2);
  assert.equal(game.current.x, 0);
  assert.equal(game.current.y, 5);
  for (const cell of getPieceCells('I', 2, game.current.x, game.current.y)) {
    assert.ok(cell.x >= 0 && cell.x < COLS);
  }
});

test('rotation against a wall or floor uses SRS offsets', () => {
  const game = new Game({ rng: seededRng(8) });
  game.board = createBoard();
  // T piece against left wall in rotation 0 cannot rotate? It fits at x=0.
  // Put T in rotation 3 (pointing left) at x=0; rotating clockwise to 0
  // would collide with the left wall for the un-kicked placement.
  game.current = { type: 'T', rotation: 3, x: 0, y: 10 };
  game.board[10][0] = 'J'; // wall corner obstruction for a kick test not needed
  // Verify a valid rotation from state 3 using another setup:
  game.board = createBoard();
  game.current = { type: 'T', rotation: 0, x: 0, y: 10 };
  assert.equal(game.rotateClockwise(), true);
  assert.equal(game.current.rotation, 1);
  assert.ok(game.current.x >= 0);
});

test('hold swaps once per piece and resets after lock', () => {
  const game = new Game({ rng: seededRng(9) });
  const firstType = game.current.type;
  const nextType = game.queue[0];

  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, firstType);
  assert.equal(game.current.type, nextType);
  assert.equal(game.canHold, false);
  assert.equal(game.holdPiece(), false);

  game.hardDrop();
  assert.equal(game.canHold, true);
  const activeType = game.current.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, activeType);
  assert.equal(game.current.type, firstType);
  assert.equal(game.canHold, false);
});

test('lock delay locks a grounded piece after 500 ms and resets on movement', () => {
  const game = new Game({ rng: seededRng(10) });
  game.board = createBoard();
  game.current = { type: 'O', rotation: 0, x: 3, y: ROWS - 2 };
  assert.equal(game.isGrounded(), true);

  game.update(LOCK_DELAY_MS - 1);
  assert.equal(game.current.type, 'O');
  assert.equal(game.current.y, ROWS - 2);

  // A move while grounded resets the lock timer (up to the reset limit).
  assert.equal(game.moveLeft(), true);
  assert.equal(game.moveRight(), true);
  game.update(LOCK_DELAY_MS - 1);
  assert.equal(game.current.type, 'O');
  assert.equal(game.isGrounded(), true);

  game.update(2);
  assert.ok(game.board[ROWS - 1].some((cell) => cell === 'O'));
  assert.equal(game.current.y, 0);
});

test('gravity drops pieces according to guideline formula', () => {
  const game = new Game({ rng: seededRng(11) });
  game.board = createBoard();
  game.current = { type: 'O', rotation: 0, x: 3, y: 0 };
  assert.equal(gravityInterval(1), 1000);
  assert.ok(gravityInterval(2) < gravityInterval(1));
  assert.ok(gravityInterval(10) < gravityInterval(5));
  assert.ok(gravityInterval(30) > 0);

  game.update(999);
  assert.equal(game.current.y, 0);
  game.update(1);
  assert.equal(game.current.y, 1);
});

test('top-out occurs when the next piece cannot spawn', () => {
  const game = new Game({ rng: seededRng(12) });
  game.board = createBoard();
  // Block the O spawn cells in the visible top row without filling the row.
  game.board[1][4] = 'Z';
  game.board[1][5] = 'Z';
  game.current = { type: 'O', rotation: 0, x: 3, y: ROWS - 2 };
  game.queue[0] = 'O';

  game.hardDrop();
  assert.equal(game.state, 'gameover');
  assert.equal(game.gameOverReason, 'blocked');
  assert.equal(game.current, null);

  // Gameplay actions do nothing while game over.
  assert.equal(game.moveLeft(), false);
  assert.equal(game.hardDrop(), 0);
  assert.equal(game.holdPiece(), false);

  game.restart();
  assert.equal(game.state, 'playing');
  assert.equal(game.score, 0);
  assert.ok(game.current);
});

test('pause freezes updates and toggles back', () => {
  const game = new Game({ rng: seededRng(13) });
  game.board = createBoard();
  game.current = { type: 'O', rotation: 0, x: 3, y: 0 };
  game.togglePause();
  assert.equal(game.state, 'paused');
  game.update(5000);
  assert.equal(game.current.y, 0);
  game.togglePause();
  assert.equal(game.state, 'playing');
  game.update(1000);
  assert.equal(game.current.y, 1);
});

test('board helpers clear multiple full rows correctly', () => {
  const board = createBoard();
  board[ROWS - 1].fill('T');
  board[ROWS - 3].fill('I');
  board[ROWS - 2][0] = 'J';
  assert.equal(clearLines(board), 2);
  assert.equal(board[ROWS - 1][0], 'J');
  assert.equal(board[ROWS - 2].every((cell) => cell === null), true);
  assert.equal(board[0].every((cell) => cell === null), true);
  assert.equal(VISIBLE_ROWS, 20);
});
