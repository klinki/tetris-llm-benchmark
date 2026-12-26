// Headless logic smoke tests: `npm test` builds, then runs this file.
import assert from 'node:assert/strict';
import { Game, BOARD_WIDTH, BOARD_HEIGHT, HIDDEN_ROWS, getGravityIntervalMs } from '../dist/game.js';
import { BagRandomizer } from '../dist/randomizer.js';
import { PIECE_TYPES, getCells } from '../dist/pieces.js';

// Deterministic RNG (mulberry32) so tests are reproducible.
function seededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

test('7-bag randomizer deals each piece once per bag', () => {
  const randomizer = new BagRandomizer(seededRng(42));
  const sorted = [...PIECE_TYPES].sort();
  for (let bag = 0; bag < 3; bag++) {
    const drawn = Array.from({ length: 7 }, () => randomizer.next()).sort();
    assert.deepEqual(drawn, sorted);
  }
});

test('spawn, move to the wall, and ghost piece', () => {
  const game = new Game(seededRng(1));
  assert.ok(game.active, 'a piece spawned');
  const startX = game.active.x;
  assert.equal(startX, 3);
  const ghostY = game.getGhostY();
  assert.ok(ghostY > game.active.y, 'ghost is below the piece');
  assert.equal(game.collides(game.active.type, game.active.x, ghostY + 1, game.active.rotation), true);

  for (let i = 0; i < 10; i++) game.move(-1);
  const minCellX = Math.min(...getCells(game.active.type, game.active.rotation).map(([x]) => x));
  assert.equal(game.active.x + minCellX, 0, 'piece stops at the left wall');
});

test('gravity: level 1 falls one row per second', () => {
  assert.equal(Math.round(getGravityIntervalMs(1)), 1000);
  const game = new Game(seededRng(2));
  const y = game.active.y;
  game.update(999);
  assert.equal(game.active.y, y);
  game.update(1);
  assert.equal(game.active.y, y + 1);
});

test('soft drop is 20x gravity and scores 1 point per cell', () => {
  const game = new Game(seededRng(3));
  const y = game.active.y;
  game.update(50, { softDrop: true }); // 1000ms / 20 = 50ms per row at level 1
  assert.equal(game.active.y, y + 1);
  assert.equal(game.score, 1);
});

test('SRS rotation: I piece wall-kicks off the left wall', () => {
  const game = new Game(seededRng(4));
  game.board = game.board.map((row) => row.map(() => null));
  game.active = { type: 'I', x: -2, y: 10, rotation: 1 }; // vertical in column 0
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0, 'kicked +2 from the wall per the I table');
});

test('SRS rotation changes the T piece orientation', () => {
  const game = new Game(seededRng(5));
  game.active = { type: 'T', x: 3, y: 10, rotation: 0 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 1);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 0);
});

test('hard drop scores 2 per cell and locks the piece', () => {
  const game = new Game(seededRng(6));
  const type = game.active.type;
  const cellsBefore = getCells(type, 0);
  const expectedDistance = game.getGhostY() - game.active.y;
  const distance = game.hardDrop();
  assert.equal(distance, expectedDistance);
  assert.equal(game.score, distance * 2);
  assert.equal(game.piecesPlaced, 1);
  const bottomOffset = Math.max(...cellsBefore.map(([, y]) => y));
  const spawnY = HIDDEN_ROWS - bottomOffset;
  const placedY = spawnY + distance;
  for (const [cx, cy] of cellsBefore) {
    assert.equal(game.board[placedY + cy][3 + cx], type, 'piece settled at the ghost position');
  }
});

test('lock delay: 500ms grounded, move resets it', () => {
  const game = new Game(seededRng(7));
  game.active = { type: 'T', x: 3, y: BOARD_HEIGHT - 2, rotation: 0 }; // resting on floor
  assert.equal(game.isGrounded(), true);
  game.update(499);
  assert.equal(game.active.type, 'T', 'not locked yet');
  assert.equal(game.move(-1), true);
  game.update(499);
  assert.equal(game.active.type, 'T', 'move reset the lock delay');
  game.update(1);
  assert.equal(game.piecesPlaced, 1, 'locked after the refreshed delay');
});

test('hold swaps once per piece and re-arms after locking', () => {
  const game = new Game(seededRng(8));
  const first = game.active.type;
  const queuedNext = game.queue[0];
  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, first);
  assert.equal(game.active.type, queuedNext, 'next piece drawn from the queue');
  assert.equal(game.canHold, false);
  assert.equal(game.hold(), false, 'second hold before locking is rejected');
  assert.equal(game.active.type, queuedNext);

  game.hardDrop();
  assert.equal(game.canHold, true, 'hold re-armed after locking');
  const beforeSwap = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, first, 'held piece comes back');
  assert.equal(game.holdPiece, beforeSwap);
});

test('single line clear scores 100 x level and advances lines', () => {
  const game = new Game(seededRng(9));
  game.board[BOARD_HEIGHT - 1] = Array.from({ length: BOARD_WIDTH }, (_, x) => (x === 0 ? null : 'J'));
  game.active = { type: 'I', x: -2, y: BOARD_HEIGHT - 4, rotation: 1 }; // vertical, column 0
  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 100);
  assert.equal(game.lastLockInfo.linesCleared, 1);
  assert.equal(game.board[BOARD_HEIGHT - 1][1], null, 'row cleared');
});

test('Tetris (4 lines) scores 800 x level', () => {
  const game = new Game(seededRng(10));
  for (let r = 0; r < 4; r++) {
    game.board[BOARD_HEIGHT - 1 - r] = Array.from({ length: BOARD_WIDTH }, (_, x) => (x === 0 ? null : 'L'));
  }
  game.active = { type: 'I', x: -2, y: BOARD_HEIGHT - 4, rotation: 1 };
  game.hardDrop();
  assert.equal(game.lines, 4);
  // 800 for the Tetris + 2000 perfect-clear bonus (board is left empty).
  assert.equal(game.score, 800 + 2000);
  assert.equal(game.lastLockInfo.label, 'TETRIS + PERFECT CLEAR TETRIS');
});

test('back-to-back Tetris scores 1.5x', () => {
  const game = new Game(seededRng(11));
  const setup = () => {
    for (let r = 0; r < 4; r++) {
      game.board[BOARD_HEIGHT - 1 - r] = Array.from({ length: BOARD_WIDTH }, (_, x) => (x === 0 ? null : 'S'));
    }
    game.active = { type: 'I', x: -2, y: BOARD_HEIGHT - 4, rotation: 1 };
  };
  setup();
  game.hardDrop();
  assert.equal(game.score, 800 + 2000);
  setup();
  game.hardDrop();
  // Second Tetris is back-to-back: 800 * 1.5 = 1200, plus 2000 perfect clear,
  // plus a 50-point combo bonus for the consecutive line clear.
  assert.equal(game.score, 800 + 2000 + 1200 + 2000 + 50);
  assert.equal(game.backToBack, true);
});

test('T-Spin Single is detected with the 3-corner rule and scores 800', () => {
  const game = new Game(seededRng(12));
  // Row of the T bounding box top, with both top corners filled.
  game.board[BOARD_HEIGHT - 3][3] = 'Z';
  game.board[BOARD_HEIGHT - 3][5] = 'Z';
  // Bottom row filled except where the T stem lands (col 4) and col 3.
  const bottom = BOARD_HEIGHT - 1;
  const second = BOARD_HEIGHT - 2;
  for (let x = 0; x < BOARD_WIDTH; x++) {
    if (x !== 3 && x !== 4 && x !== 5) game.board[second][x] = 'J';
    if (x !== 3 && x !== 4) game.board[bottom][x] = 'J';
  }
  game.active = { type: 'T', x: 3, y: bottom - 2, rotation: 1 };
  assert.equal(game.rotate(1), true, 'rotated into the slot (pointing down)');
  game.hardDrop();
  assert.equal(game.lastLockInfo.tSpin, true);
  assert.equal(game.lastLockInfo.linesCleared, 1);
  assert.equal(game.score, 800);
});

test('perfect clear bonus is awarded', () => {
  const game = new Game(seededRng(13));
  // Bottom two rows filled except columns 4-5, exactly where an O piece lands.
  for (const rowIndex of [BOARD_HEIGHT - 1, BOARD_HEIGHT - 2]) {
    game.board[rowIndex] = Array.from({ length: BOARD_WIDTH }, (_, x) =>
      x === 4 || x === 5 ? null : 'O',
    );
  }
  game.active = { type: 'O', x: 3, y: BOARD_HEIGHT - 3, rotation: 0 };
  game.hardDrop();
  assert.equal(game.lastLockInfo.linesCleared, 2);
  assert.equal(game.lastLockInfo.perfectClear, true);
  assert.equal(game.score, 300 + 1200, 'double (300) + perfect-clear double (1200)');
});

test('top-out on a blocked spawn ends the game', () => {
  const game = new Game(seededRng(14));
  for (let y = 0; y < 8; y++) {
    game.board[y] = Array.from({ length: BOARD_WIDTH }, () => 'Z');
  }
  game.spawnNext();
  assert.equal(game.gameOver, true);
});

test('level advances every 10 lines', () => {
  const game = new Game(seededRng(15));
  for (let i = 0; i < 10; i++) {
    game.board[BOARD_HEIGHT - 1] = Array.from({ length: BOARD_WIDTH }, (_, x) => (x === 0 ? null : 'J'));
    game.active = { type: 'I', x: -2, y: BOARD_HEIGHT - 4, rotation: 1 };
    game.hardDrop();
    // Clear leftover I cells above so each iteration starts clean.
    game.board = game.board.map((row) => row.map((cell) => (cell === 'I' ? null : cell)));
    game.active = { type: 'T', x: 3, y: 10, rotation: 0 };
  }
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test('next queue previews five pieces', () => {
  const game = new Game(seededRng(16));
  assert.equal(game.getNextPieces(5).length, 5);
  assert.equal(game.getNextPieces().length, 5);
});

console.log(`\nAll ${passed} smoke tests passed.`);
