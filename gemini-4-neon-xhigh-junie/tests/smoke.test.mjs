import test from 'node:test';
import assert from 'node:assert/strict';

import { TetrisGame } from '../dist/game.js';
import { BagRandomizer } from '../dist/randomizer.js';
import { calculatePlacementScore, getGravityIntervalMs } from '../dist/scoring.js';
import { PIECE_COLORS, PIECE_SHAPES } from '../dist/tetrominoes.js';
import {
  ALL_PIECE_TYPES,
  BOARD_COLS,
  BUFFER_ROWS,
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

function fillRow(game, row, skipCols = [], cell = 'J') {
  for (let col = 0; col < BOARD_COLS; col++) {
    if (!skipCols.includes(col)) {
      game.board[row][col] = cell;
    }
  }
}

function forceActivePiece(game, type, x, y, rotation = 0) {
  game.activePiece = { type, x, y, rotation };
}

test('7-bag randomizer yields complete shuffled bags and matches peek()', () => {
  const randomizer = new BagRandomizer(createSeededRng(12345));
  const peeked = randomizer.peek(NEXT_QUEUE_SIZE);
  assert.equal(peeked.length, NEXT_QUEUE_SIZE);

  const drawn = [];
  for (let i = 0; i < 70; i++) {
    drawn.push(randomizer.next());
  }

  assert.deepEqual(drawn.slice(0, NEXT_QUEUE_SIZE), peeked);

  for (let bagIdx = 0; bagIdx < 10; bagIdx++) {
    const bag = drawn.slice(bagIdx * 7, (bagIdx + 1) * 7);
    assert.deepEqual([...bag].sort(), [...ALL_PIECE_TYPES].sort());
  }
});

test('all 7 tetrominoes have distinct colors and 4 unique cells per rotation', () => {
  const colors = new Set(Object.values(PIECE_COLORS));
  assert.equal(colors.size, 7);

  for (const type of ALL_PIECE_TYPES) {
    assert.equal(PIECE_SHAPES[type].length, 4);
    for (let rot = 0; rot < 4; rot++) {
      const cells = PIECE_SHAPES[type][rot];
      assert.equal(cells.length, 4);
      const unique = new Set(cells.map(([x, y]) => `${x},${y}`));
      assert.equal(unique.size, 4);
    }
  }
});

test('horizontal movement respects walls and locked obstacles', () => {
  const game = new TetrisGame({ rng: createSeededRng(1) });
  forceActivePiece(game, 'O', SPAWN_X, BUFFER_ROWS + 5, 0);

  while (game.moveLeft()) {
    // move to left wall
  }
  const minX = Math.min(...game.getActiveCells().map(([x]) => x));
  assert.equal(minX, 0);

  while (game.moveRight()) {
    // move to right wall
  }
  const maxX = Math.max(...game.getActiveCells().map(([x]) => x));
  assert.equal(maxX, BOARD_COLS - 1);

  // Place obstacle directly to the left of the piece
  game.board[BUFFER_ROWS + 5][7] = 'Z';
  assert.equal(game.moveLeft(), false);
});

test('SRS rotations and wall/floor kicks work for JLSTZ, I, and O', () => {
  const game = new TetrisGame({ rng: createSeededRng(2) });

  // O-piece stays fixed in place across rotations
  forceActivePiece(game, 'O', 4, BUFFER_ROWS + 5, 0);
  const oCellsBefore = game.getActiveCells();
  assert.equal(game.rotateCW(), true);
  assert.deepEqual(game.getActiveCells(), oCellsBefore);

  // T-piece left wall kick: state 1 (pointing right) flush against left wall (x = -1)
  forceActivePiece(game, 'T', -1, BUFFER_ROWS + 10, 1);
  assert.equal(game.rotateCCW(), true); // 1 -> 0 requires kicking right by +1
  assert.equal(game.activePiece.rotation, 0);
  assert.equal(game.activePiece.x, 0);

  // I-piece right wall kick: vertical state 1 flush against right wall (col 2 at x=9 -> box x=7)
  forceActivePiece(game, 'I', 7, BUFFER_ROWS + 10, 1);
  assert.equal(game.rotateCW(), true); // 1 -> 2 kicks left by -1
  assert.equal(game.activePiece.rotation, 2);
  assert.equal(game.activePiece.x, 6);

  // I-piece floor kick: flat state 0 resting on floor (local row 1 at row 39 -> box y=38)
  forceActivePiece(game, 'I', 3, TOTAL_ROWS - 2, 0);
  assert.equal(game.rotateCW(), true); // 0 -> 1 must kick up by 2 rows (-2)
  assert.equal(game.activePiece.rotation, 1);
  assert.equal(Math.max(...game.getActiveCells().map(([, y]) => y)), TOTAL_ROWS - 1);
});

test('ghost piece projects to floor and above obstacles', () => {
  const game = new TetrisGame({ rng: createSeededRng(3) });
  forceActivePiece(game, 'I', 3, BUFFER_ROWS, 0);

  // Empty board: I row 1 lands at row 39 -> ghostY = 38
  assert.equal(game.getGhostY(), TOTAL_ROWS - 2);

  // Obstacle at row 35 col 4 blocks I -> I lands at row 34 -> ghostY = 33
  game.board[TOTAL_ROWS - 5][4] = 'L';
  assert.equal(game.getGhostY(), TOTAL_ROWS - 7);
});

test('soft drop and hard drop award Guideline points and lock properly', () => {
  const game = new TetrisGame({ rng: createSeededRng(4) });
  const initialY = game.activePiece.y;

  assert.equal(game.softDropStep(), true);
  assert.equal(game.activePiece.y, initialY + 1);
  assert.equal(game.score, 1);

  const expectedDropDist = game.getGhostY() - game.activePiece.y;
  const dist = game.hardDrop();
  assert.equal(dist, expectedDropDist);
  assert.equal(game.score, 1 + expectedDropDist * 2);

  // Locked blocks must exist on the bottom rows and a new piece must be active
  const bottomFilled = game.board
    .slice(TOTAL_ROWS - 4)
    .flat()
    .filter((c) => c !== null).length;
  assert.equal(bottomFilled, 4);
  assert.ok(game.activePiece !== null);
});

test('hold swaps once per turn, resets orientation, and re-enables after lock', () => {
  const game = new TetrisGame({ rng: createSeededRng(5) });
  const firstType = game.activePiece.type;
  const upcomingType = game.getNextQueue(1)[0];

  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, firstType);
  assert.equal(game.activePiece.type, upcomingType);
  assert.equal(game.canHold, false);

  // Cannot hold twice before locking
  assert.equal(game.hold(), false);

  // Lock current piece -> hold re-enabled
  game.hardDrop();
  assert.equal(game.canHold, true);

  const thirdType = game.activePiece.type;
  game.rotateCW();
  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, thirdType);
  assert.equal(game.activePiece.type, firstType);
  assert.equal(game.activePiece.rotation, 0);
});

test('lock delay locks after 500ms grounded, supports 15 move resets, and locks if stalled', () => {
  const game = new TetrisGame({ rng: createSeededRng(6) });
  forceActivePiece(game, 'O', 4, TOTAL_ROWS - 2, 0);
  assert.equal(game.isGrounded(), true);

  // 499ms grounded -> still active
  game.tick(LOCK_DELAY_MS - 1);
  assert.equal(game.board[TOTAL_ROWS - 1][5], null);

  // Move left resets lock timer
  assert.equal(game.moveLeft(), true);
  assert.equal(game.getLockMoveResets(), 1);
  game.tick(LOCK_DELAY_MS - 1);
  assert.equal(game.board[TOTAL_ROWS - 1][4], null);

  // Remaining 14 resets succeed without locking
  for (let i = 1; i < MAX_LOCK_RESETS; i++) {
    const moved = i % 2 === 1 ? game.moveRight() : game.moveLeft();
    assert.equal(moved, true);
  }
  assert.equal(game.getLockMoveResets(), MAX_LOCK_RESETS);

  // One more move after exhausting 15 resets locks immediately while grounded
  const lockRowBefore = game.board[TOTAL_ROWS - 1].filter(Boolean).length;
  assert.equal(lockRowBefore, 0);
  game.moveRight();
  const lockRowAfter = game.board[TOTAL_ROWS - 1].filter(Boolean).length;
  assert.equal(lockRowAfter, 2);

  // Separate check: pure 500ms wait locks without moves
  const game2 = new TetrisGame({ rng: createSeededRng(7) });
  forceActivePiece(game2, 'O', 4, TOTAL_ROWS - 2, 0);
  game2.tick(LOCK_DELAY_MS);
  assert.equal(game2.board[TOTAL_ROWS - 1][5], 'O');

  // Descending to a new lowest row refreshes move-reset count back to 0
  const game3 = new TetrisGame({ rng: createSeededRng(70) });
  // Build a ledge on rows 37..39 covering cols 0..5, leaving cols 6..9 open
  for (let r = TOTAL_ROWS - 3; r < TOTAL_ROWS; r++) {
    for (let c = 0; c <= 5; c++) {
      game3.board[r][c] = 'J';
    }
  }
  forceActivePiece(game3, 'O', 3, TOTAL_ROWS - 5, 0); // resting on ledge at y=35
  assert.equal(game3.isGrounded(), true);
  game3.tick(200);
  assert.equal(game3.moveLeft(), true);
  assert.equal(game3.getLockMoveResets(), 1);
  // Slide right off the ledge (into cols 6..7) and fall 1 row
  game3.moveRight();
  game3.moveRight();
  game3.moveRight();
  assert.equal(game3.isGrounded(), false);
  game3.tick(1000);
  assert.equal(game3.getLockMoveResets(), 0);
});

test('Guideline line clears, Tetris, Back-to-Back, Combo, and level progression', () => {
  const game = new TetrisGame({ rng: createSeededRng(8) });

  // Setup a 4-line Tetris clear in column 0
  for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
    fillRow(game, r, [0], 'S');
  }
  forceActivePiece(game, 'I', -2, TOTAL_ROWS - 4, 1); // vertical I in col 0, already grounded
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800);
  assert.equal(game.backToBack, true);
  assert.equal(game.combo, 0);
  assert.equal(game.lastClearEvent?.label, 'TETRIS');

  // Second consecutive Tetris -> Back-to-Back (800 * 1.5 = 1200) + Combo 1 (50) = 1250
  for (let r = TOTAL_ROWS - 4; r < TOTAL_ROWS; r++) {
    fillRow(game, r, [0], 'L');
  }
  forceActivePiece(game, 'I', -2, TOTAL_ROWS - 4, 1);
  game.hardDrop();
  assert.equal(game.lines, 8);
  assert.equal(game.score, 800 + 1250);
  assert.equal(game.backToBack, true);
  assert.equal(game.combo, 1);
  assert.equal(game.lastClearEvent?.backToBack, true);

  // Double clear brings total to 10 lines -> Level advances to 2, B2B breaks, Combo 2 (+100)
  for (let r = TOTAL_ROWS - 2; r < TOTAL_ROWS; r++) {
    fillRow(game, r, [4, 5], 'Z');
  }
  forceActivePiece(game, 'O', 3, TOTAL_ROWS - 2, 0);
  game.hardDrop();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.backToBack, false);
  assert.equal(game.combo, 2);
  // Double at level 1 (300) + combo 2 at level 1 (100) = 400
  assert.equal(game.score, 800 + 1250 + 400);
});

test('T-Spin Double detection and Guideline scoring (including hard drop at distance 0)', () => {
  const game = new TetrisGame({ rng: createSeededRng(9) });

  // Build classic T-Spin Double overhang on bottom two rows (38, 39):
  // Row 39: filled except col 4
  // Row 38: filled except cols 3, 4, 5
  // Row 37: overhang at col 3 (so top-left corner of T box at (3, 37) is occupied)
  fillRow(game, TOTAL_ROWS - 1, [4], 'J');
  fillRow(game, TOTAL_ROWS - 2, [3, 4, 5], 'J');
  game.board[TOTAL_ROWS - 3][3] = 'J';

  // Place T in state 3 (pointing left) at (x=3, y=37) -> occupies (4,37),(3,38),(4,38),(4,39)
  // Rotate CCW (3 -> 2): state 2 occupies (3,38),(4,38),(5,38),(4,39) with corners:
  // front (3,39),(5,39) both occupied, back (3,37) occupied -> 3 corners with both front = Full T-Spin!
  forceActivePiece(game, 'T', 3, TOTAL_ROWS - 3, 3);
  assert.equal(game.rotateCCW(), true);
  assert.equal(game.activePiece.rotation, 2);

  // Hard drop at distance 0 must preserve T-Spin detection
  const dist = game.hardDrop();
  assert.equal(dist, 0);
  assert.equal(game.lines, 2);
  assert.equal(game.score, 1200);
  assert.equal(game.lastClearEvent?.tSpin, 'full');
  assert.equal(game.lastClearEvent?.label, 'T-SPIN DOUBLE');
  assert.equal(game.backToBack, true);

  // Verify Mini T-Spin scoring formula directly as well
  const mini = calculatePlacementScore(1, 'mini', 2, false, -1);
  assert.equal(mini.points, 400);
  assert.equal(mini.nextBackToBack, true);
});

test('T-Spin Triple uses SRS 5th wall kick (-1, +2) and scores 1600', () => {
  const game = new TetrisGame({ rng: createSeededRng(99) });

  // Classic TST setup for CW 0 -> 1 kick (-1, +2)
  fillRow(game, TOTAL_ROWS - 1, [2], 'L');
  fillRow(game, TOTAL_ROWS - 2, [2, 3], 'L');
  fillRow(game, TOTAL_ROWS - 3, [2], 'L');
  game.board[TOTAL_ROWS - 5][2] = 'L'; // overhang nose blocking kicks 1 & 2

  forceActivePiece(game, 'T', 2, TOTAL_ROWS - 5, 0);
  assert.equal(game.rotateCW(), true);
  assert.equal(game.activePiece.rotation, 1);
  assert.equal(game.activePiece.x, 1);
  assert.equal(game.activePiece.y, TOTAL_ROWS - 3);

  const dist = game.hardDrop();
  assert.equal(dist, 0);
  assert.equal(game.lines, 3);
  assert.equal(game.score, 1600);
  assert.equal(game.lastClearEvent?.tSpin, 'full');
  assert.equal(game.lastClearEvent?.label, 'T-SPIN TRIPLE');
});

test('Guideline gravity curve decreases with level and advances active piece on tick', () => {
  assert.equal(getGravityIntervalMs(1), 1000);
  for (let lvl = 1; lvl < 20; lvl++) {
    assert.ok(
      getGravityIntervalMs(lvl + 1) < getGravityIntervalMs(lvl),
      `Level ${lvl + 1} should be faster than level ${lvl}`,
    );
  }

  const game = new TetrisGame({ rng: createSeededRng(10) });
  const startY = game.activePiece.y;
  game.tick(999);
  assert.equal(game.activePiece.y, startY);
  game.tick(1);
  assert.equal(game.activePiece.y, startY + 1);

  // High level (20G) drops straight to floor within a single 16ms frame
  const fastGame = new TetrisGame({ rng: createSeededRng(10), startLevel: 20 });
  fastGame.tick(16);
  assert.equal(fastGame.isGrounded(), true);
});

test('top-out on blocked spawn (Block Out), Lock Out, pause, and restart', () => {
  // 1. Block Out: obstruct spawn cells in buffer rows (cols 3..6, rows 18..19)
  const game = new TetrisGame({ rng: createSeededRng(11) });
  for (let col = 3; col <= 6; col++) {
    game.board[SPAWN_Y][col] = 'Z';
    game.board[SPAWN_Y + 1][col] = 'Z';
  }
  // Drop active piece on bottom so next spawn collides with spawn zone
  forceActivePiece(game, 'O', 0, TOTAL_ROWS - 2, 0);
  game.hardDrop();
  assert.equal(game.gameOver, true);
  assert.equal(game.topOutReason, 'block-out');
  assert.equal(game.activePiece, null);

  // Inputs are ignored after game over
  assert.equal(game.moveLeft(), false);
  assert.equal(game.hardDrop(), 0);

  // Restart restores clean playable state
  game.restart();
  assert.equal(game.gameOver, false);
  assert.equal(game.topOutReason, 'none');
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.ok(game.activePiece !== null);

  // 2. Lock Out: locking completely above the visible skyline ends the game
  game.restart();
  fillRow(game, BUFFER_ROWS, [0], 'I'); // top visible row blocks drop across cols 1..9
  forceActivePiece(game, 'O', 3, SPAWN_Y, 0); // occupies buffer rows 18..19
  game.hardDrop();
  assert.equal(game.gameOver, true);
  assert.equal(game.topOutReason, 'lock-out');

  // 3. Repeated hard drops naturally reach top-out
  game.restart();
  let drops = 0;
  while (!game.gameOver && drops < 200) {
    game.hardDrop();
    drops += 1;
  }
  assert.equal(game.gameOver, true);
  assert.ok(drops < 50, `Expected natural top-out quickly, got ${drops} drops`);

  // 4. Pause freezes tick and controls
  game.restart();
  const yBeforePause = game.activePiece.y;
  assert.equal(game.togglePause(), true);
  game.tick(5000);
  assert.equal(game.activePiece.y, yBeforePause);
  assert.equal(game.moveLeft(), false);
  assert.equal(game.togglePause(), false);
  game.tick(1000);
  assert.equal(game.activePiece.y, yBeforePause + 1);
});
