import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { TetrisGame } from '../dist/game.js';
import { BagRandomizer } from '../dist/randomizer.js';
import { getGravityIntervalMs } from '../dist/rules.js';
import { PIECE_COLORS, PIECE_TYPES } from '../dist/tetrominoes.js';
import {
  BUFFER_ROWS,
  COLS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  SPAWN_X,
  SPAWN_Y,
  TOTAL_ROWS,
} from '../dist/types.js';

function createSeededRng(seed = 42) {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function fillRow(game, row, skipCols = []) {
  const skip = new Set(skipCols);
  for (let c = 0; c < COLS; c++) {
    game.board[row][c] = skip.has(c) ? null : 'J';
  }
}

describe('Tetromino visuals', () => {
  it('assigns a distinct color to each of the 7 tetromino shapes', () => {
    const colors = PIECE_TYPES.map((type) => PIECE_COLORS[type]);
    assert.equal(colors.length, 7);
    assert.equal(new Set(colors).size, 7);
  });
});

describe('7-bag Randomizer', () => {
  it('deals complete permutations of all 7 pieces per bag', () => {
    const bag = new BagRandomizer(createSeededRng(12345));
    bag.reset();

    for (let b = 0; b < 10; b++) {
      const chunk = [];
      for (let i = 0; i < 7; i++) {
        chunk.push(bag.next());
      }
      assert.deepEqual([...chunk].sort(), [...PIECE_TYPES].sort());
    }
  });

  it('peek matches upcoming pieces from next()', () => {
    const bag = new BagRandomizer(createSeededRng(99));
    bag.reset();
    const preview = bag.peek(NEXT_QUEUE_SIZE);
    assert.equal(preview.length, NEXT_QUEUE_SIZE);
    for (const expected of preview) {
      assert.equal(bag.next(), expected);
    }
  });
});

describe('Movement, Ghost, Drop, and Hold', () => {
  it('respects left and right wall boundaries', () => {
    const game = new TetrisGame({ rng: createSeededRng(1) });
    for (let i = 0; i < 20; i++) game.moveLeft();
    const leftMinX = Math.min(...game.getActiveCells().map(([x]) => x));
    assert.equal(leftMinX, 0);
    assert.equal(game.moveLeft(), false);

    for (let i = 0; i < 20; i++) game.moveRight();
    const rightMaxX = Math.max(...game.getActiveCells().map(([x]) => x));
    assert.equal(rightMaxX, COLS - 1);
    assert.equal(game.moveRight(), false);
  });

  it('computes ghost piece landing row and awards drop points', () => {
    const game = new TetrisGame({ rng: createSeededRng(7) });
    const startY = game.activePiece.y;
    const ghostY = game.getGhostY();
    assert.ok(ghostY > startY);

    assert.equal(game.softDropStep(), true);
    assert.equal(game.score, 1);
    assert.equal(game.activePiece.y, startY + 1);

    const remainingDistance = ghostY - game.activePiece.y;
    const dropped = game.hardDrop();
    assert.equal(dropped, remainingDistance);
    assert.equal(game.score, 1 + remainingDistance * 2);
  });

  it('enforces hold once per drop and resets rotation on swap', () => {
    const game = new TetrisGame({ rng: createSeededRng(21) });
    const first = game.activePiece.type;
    const second = game.getNextQueue(1)[0];

    game.rotateCW();
    assert.equal(game.hold(), true);
    assert.equal(game.holdPiece, first);
    assert.equal(game.activePiece.type, second);
    assert.equal(game.activePiece.rotation, 0);
    assert.equal(game.holdUsed, true);

    // Second hold before locking must fail.
    assert.equal(game.hold(), false);

    // After locking, hold is available again and returns the held piece.
    game.hardDrop();
    assert.equal(game.holdUsed, false);
    assert.equal(game.hold(), true);
    assert.equal(game.activePiece.type, first);
    assert.equal(game.activePiece.rotation, 0);
  });
});

describe('Super Rotation System (SRS) Wall Kicks', () => {
  it('kicks an I piece away from the left and right walls', () => {
    const game = new TetrisGame({ rng: createSeededRng(3) });
    game.activePiece = { type: 'I', x: -1, y: BUFFER_ROWS + 5, rotation: 3 };
    // Rotating 3 -> 0 against left wall must kick right to x = 0.
    assert.equal(game.rotateCW(), true);
    assert.equal(game.activePiece.rotation, 0);
    assert.equal(game.activePiece.x, 0);

    // Vertical I against right wall (col 9) rotating 1 -> 2 must kick left to x = 6.
    game.activePiece = { type: 'I', x: 7, y: BUFFER_ROWS + 5, rotation: 1 };
    assert.equal(game.rotateCW(), true);
    assert.equal(game.activePiece.rotation, 2);
    assert.equal(game.activePiece.x, 6);
  });

  it('kicks a T piece away from the right wall', () => {
    const game = new TetrisGame({ rng: createSeededRng(5) });
    // Rotation 3 (flat side right, occupies dx=0,1) pressed against right wall at x = 8 -> cols 8,9.
    game.activePiece = { type: 'T', x: 8, y: BUFFER_ROWS + 5, rotation: 3 };
    assert.equal(game.rotateCW(), true);
    assert.equal(game.activePiece.rotation, 0);
    assert.equal(game.activePiece.x, 7);
  });

  it('keeps the O piece stationary on rotation', () => {
    const game = new TetrisGame({ rng: createSeededRng(11) });
    game.activePiece = { type: 'O', x: 4, y: BUFFER_ROWS + 5, rotation: 0 };
    const before = game.getActiveCells();
    assert.equal(game.rotateCW(), true);
    assert.deepEqual(game.getActiveCells(), before);
    assert.equal(game.rotateCCW(), true);
    assert.deepEqual(game.getActiveCells(), before);
  });
});

describe('Gravity and Lock Delay', () => {
  it('follows the Guideline gravity curve and drops pieces on tick()', () => {
    assert.equal(getGravityIntervalMs(1), 1000);
    assert.ok(getGravityIntervalMs(2) < getGravityIntervalMs(1));
    assert.ok(getGravityIntervalMs(10) < 100);

    const game = new TetrisGame({ rng: createSeededRng(17) });
    const startY = game.activePiece.y;
    game.tick(999);
    assert.equal(game.activePiece.y, startY);
    game.tick(1);
    assert.equal(game.activePiece.y, startY + 1);
  });

  it('delays locking for 500ms, resets on moves, and caps resets at 15', () => {
    const game = new TetrisGame({ rng: createSeededRng(33) });
    game.activePiece = { type: 'T', x: 3, y: TOTAL_ROWS - 2, rotation: 0 };
    assert.equal(game.isOnGround(), true);

    game.tick(LOCK_DELAY_MS - 10);
    assert.equal(game.board[TOTAL_ROWS - 1][3], null);

    // Moving resets lock delay timer.
    assert.equal(game.moveRight(), true);
    game.tick(LOCK_DELAY_MS - 10);
    assert.equal(game.board[TOTAL_ROWS - 1][4], null);

    // Completing lock delay locks the piece.
    game.tick(20);
    assert.equal(game.board[TOTAL_ROWS - 1][4], 'T');

    // Exhausting MAX_LOCK_RESETS forces lock when grounded.
    const game2 = new TetrisGame({ rng: createSeededRng(34) });
    game2.activePiece = { type: 'O', x: 3, y: TOTAL_ROWS - 2, rotation: 0 };
    for (let i = 0; i < MAX_LOCK_RESETS; i++) {
      if (i % 2 === 0) game2.moveRight();
      else game2.moveLeft();
    }
    // Next horizontal move while grounded exceeds MAX_LOCK_RESETS and locks immediately.
    game2.moveRight();
    const lockedCount = game2.board[TOTAL_ROWS - 1].filter((c) => c === 'O').length;
    assert.equal(lockedCount, 2);
  });
});

describe('Guideline Scoring, Combos, Back-to-Back, T-Spin, and Leveling', () => {
  it('scores Single, Tetris, Back-to-Back Tetris, Combo, and levels up every 10 lines', () => {
    const game = new TetrisGame({ rng: createSeededRng(50) });

    // Setup a Tetris (4 lines) with vertical I in col 0 and a residue block above so it is not a Perfect Clear.
    game.board[TOTAL_ROWS - 5][9] = 'L';
    for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
      fillRow(game, r, [0]);
    }
    game.activePiece = { type: 'I', x: -1, y: TOTAL_ROWS - 4, rotation: 3 };
    game.hardDrop();

    assert.equal(game.lines, 4);
    assert.equal(game.score, 800);
    assert.equal(game.backToBack, true);
    assert.equal(game.combo, 0);

    // Second consecutive Tetris -> Back-to-Back (1200) + Combo x1 (50) = 1250!
    game.board[TOTAL_ROWS - 5][9] = 'L';
    for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
      fillRow(game, r, [0]);
    }
    game.activePiece = { type: 'I', x: -1, y: TOTAL_ROWS - 4, rotation: 3 };
    game.hardDrop();

    assert.equal(game.lines, 8);
    assert.equal(game.score, 800 + 1200 + 50);
    assert.equal(game.lastClear?.backToBack, true);
    assert.equal(game.combo, 1);

    // Clear 2 more lines (Double) -> reaches 10 lines and advances to Level 2.
    game.board[TOTAL_ROWS - 3][9] = 'L';
    for (let r = TOTAL_ROWS - 2; r < TOTAL_ROWS; r++) {
      fillRow(game, r, [4, 5]);
    }
    game.activePiece = { type: 'O', x: 3, y: TOTAL_ROWS - 2, rotation: 0 };
    game.hardDrop();

    assert.equal(game.lines, 10);
    assert.equal(game.level, 2);
    assert.equal(game.backToBack, false);
  });

  it('detects and scores a T-Spin Double', () => {
    const game = new TetrisGame({ rng: createSeededRng(60) });
    // Build a classic T-Spin Double overhang on the bottom 3 rows.
    // Bottom 2 rows full except T slot: row 38 missing cols 3,4,5; row 39 missing col 4.
    fillRow(game, TOTAL_ROWS - 1, [4]);
    fillRow(game, TOTAL_ROWS - 2, [3, 4, 5]);
    // Overhang at (5, 37) so 3+ corners around T center (4, 38) are occupied after rotation.
    game.board[TOTAL_ROWS - 3][5] = 'L';

    // Place T in state 3 at (3, 37), then rotate CCW to state 2 (pointing down into slot).
    game.activePiece = { type: 'T', x: 3, y: TOTAL_ROWS - 3, rotation: 3 };
    assert.equal(game.rotateCCW(), true);
    assert.equal(game.activePiece.rotation, 2);

    game.hardDrop();
    assert.equal(game.lines, 2);
    assert.equal(game.lastClear?.tSpin, 'full');
    assert.equal(game.score, 1200);
  });

  it('awards Perfect Clear bonus when the board becomes completely empty', () => {
    const game = new TetrisGame({ rng: createSeededRng(70) });
    fillRow(game, TOTAL_ROWS - 1, [3, 4, 5, 6]);
    game.activePiece = { type: 'I', x: 3, y: TOTAL_ROWS - 2, rotation: 0 };
    game.hardDrop();

    assert.equal(game.lines, 1);
    assert.equal(game.lastClear?.perfectClear, true);
    // Single (100) + Single Perfect Clear bonus (800) = 900.
    assert.equal(game.score, 900);
  });
});

describe('Top-Out and Reset', () => {
  it('triggers game over on a blocked spawn and restarts cleanly on reset()', () => {
    const game = new TetrisGame({ rng: createSeededRng(88) });
    // Block the spawn cells in the buffer zone.
    for (let c = SPAWN_X; c < SPAWN_X + 4; c++) {
      game.board[SPAWN_Y][c] = 'Z';
      game.board[SPAWN_Y + 1][c] = 'Z';
    }

    // Lock current piece at bottom; next spawn is blocked -> top-out.
    game.activePiece = { type: 'O', x: 0, y: TOTAL_ROWS - 2, rotation: 0 };
    game.hardDrop();

    assert.equal(game.gameOver, true);
    assert.equal(game.activePiece, null);
    assert.equal(game.moveLeft(), false);

    // Reset restores fresh playable state.
    game.reset();
    assert.equal(game.gameOver, false);
    assert.notEqual(game.activePiece, null);
    assert.equal(game.score, 0);
    assert.equal(game.lines, 0);
    assert.equal(game.level, 1);
    assert.equal(game.holdPiece, null);
  });

  it('triggers game over on Lock Out when a piece locks completely above the visible playfield', () => {
    const game = new TetrisGame({ rng: createSeededRng(91) });
    // Fill visible top row so a piece at BUFFER_ROWS - 2 locks completely in buffer.
    fillRow(game, BUFFER_ROWS);
    game.activePiece = { type: 'O', x: 3, y: BUFFER_ROWS - 2, rotation: 0 };
    game.hardDrop();

    assert.equal(game.gameOver, true);
    assert.equal(game.activePiece, null);
  });
});
