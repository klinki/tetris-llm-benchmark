import assert from 'node:assert/strict';
import {
  BOARD_COLS,
  BOARD_ROWS,
  LOCK_DELAY_MS,
  PIECE_COLORS,
  PIECE_TYPES,
  SHAPES,
  SPAWN_POSITIONS,
  SevenBag,
  TetrisEngine,
  getClearBase,
  getComboBonus,
  getPerfectClearBonus,
  gravityIntervalMs,
  levelForLines,
} from '../dist/game/index.js';

const tests = [];
function test(name, fn) {
  tests.push({ name, fn });
}

/** Small deterministic PRNG so tests never flake. */
function seededRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function emptyBoard() {
  return Array.from({ length: BOARD_ROWS }, () => Array(BOARD_COLS).fill(null));
}

function newEngine(seed = 1) {
  return new TetrisEngine({ rng: seededRng(seed) });
}

function collectSpawnedTypes(count) {
  const engine = newEngine(123);
  const types = [];
  for (let i = 0; i < count; i++) {
    types.push(engine.active.type);
    // Keep the board empty so the test can observe many spawns in a row.
    engine.board = emptyBoard();
    engine.hardDrop();
  }
  return types;
}

test('7-bag randomizer yields every piece once per bag', () => {
  const bag = new SevenBag(seededRng(42));
  for (let round = 0; round < 10; round++) {
    const seen = new Set();
    for (let i = 0; i < 7; i++) seen.add(bag.next());
    assert.equal(seen.size, 7);
    for (const type of PIECE_TYPES) assert.ok(seen.has(type));
  }
});

test('engine spawns pieces in 7-bag order', () => {
  const types = collectSpawnedTypes(35);
  for (let start = 0; start < types.length; start += 7) {
    const bag = new Set(types.slice(start, start + 7));
    assert.equal(bag.size, 7, `bag starting at ${start} had duplicates: ${types.slice(start, start + 7)}`);
  }
});

test('every shape has four cells, four rotations and a unique colour', () => {
  assert.equal(new Set(Object.values(PIECE_COLORS)).size, 7);
  for (const type of PIECE_TYPES) {
    assert.equal(SHAPES[type].length, 4);
    for (let rotation = 0; rotation < 4; rotation++) {
      assert.equal(SHAPES[type][rotation].length, 4, `${type} rotation ${rotation}`);
    }
  }
});

test('spawn positions match Guideline columns and start visible at the top', () => {
  for (const type of PIECE_TYPES) {
    const spawn = SPAWN_POSITIONS[type];
    const cells = SHAPES[type][0].map(([cx, cy]) => [spawn.x + cx, spawn.y + cy]);
    const minX = Math.min(...cells.map(([x]) => x));
    const maxX = Math.max(...cells.map(([x]) => x));
    const minY = Math.min(...cells.map(([, y]) => y));
    const maxY = Math.max(...cells.map(([, y]) => y));
    assert.ok(minX >= 3 && maxX <= 6, `${type} spawn columns ${minX}..${maxX}`);
    assert.equal(minY, 0, `${type} should touch row 0`);
    assert.ok(maxY <= 1, `${type} spawn should occupy the top two rows`);
  }
});

test('O piece is rotation invariant', () => {
  for (let rotation = 0; rotation < 4; rotation++) {
    assert.deepEqual(SHAPES.O[rotation], SHAPES.O[0]);
  }
});

test('SRS wall kicks: I piece kicks off the left wall (1->0)', () => {
  const engine = newEngine(2);
  engine.active = { type: 'I', rotation: 1, x: -2, y: 5 };
  assert.equal(engine.collides(engine.active), false);
  assert.equal(engine.rotateCCW(), true);
  assert.equal(engine.active.rotation, 0);
  assert.equal(engine.active.x, 0);
  assert.equal(engine.active.y, 5);
});

test('SRS wall kicks: T piece kicks off the left wall (1->0)', () => {
  const engine = newEngine(3);
  engine.active = { type: 'T', rotation: 1, x: -1, y: 5 };
  assert.equal(engine.collides(engine.active), false);
  assert.equal(engine.rotateCCW(), true);
  assert.equal(engine.active.rotation, 0);
  assert.equal(engine.active.x, 0);
});

test('SRS floor kick: T piece kicks up and left when rotating on the floor', () => {
  const engine = newEngine(4);
  engine.active = { type: 'T', rotation: 0, x: 3, y: 18 };
  assert.equal(engine.rotateCW(), true);
  assert.equal(engine.active.rotation, 1);
  assert.equal(engine.active.x, 2);
  assert.equal(engine.active.y, 17);
});

test('rotation fails cleanly when completely blocked', () => {
  const engine = newEngine(5);
  engine.active = { type: 'I', rotation: 0, x: 3, y: 10 };
  // Surround the piece completely with blocks so no kick can succeed.
  for (let row = 0; row < BOARD_ROWS; row++) {
    for (let col = 0; col < BOARD_COLS; col++) {
      engine.board[row][col] = 'T';
    }
  }
  engine.board[10][3] = null;
  engine.board[10][4] = null;
  engine.board[10][5] = null;
  engine.board[10][6] = null;
  assert.equal(engine.rotateCW(), false);
  assert.equal(engine.active.rotation, 0);
  assert.equal(engine.active.x, 3);
});

test('ghost piece reports landing row and hard drop scores 2 per cell', () => {
  const engine = newEngine(6);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  assert.equal(engine.getGhostY(), 18);
  engine.hardDrop();
  assert.equal(engine.score, 36);
  assert.equal(engine.board[19][4], 'O');
  assert.equal(engine.board[18][5], 'O');
  assert.notEqual(engine.active.type, undefined);
});

test('lock delay is 500 ms and grounded move resets it', () => {
  const engine = newEngine(7);
  assert.equal(LOCK_DELAY_MS, 500);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  engine.update(499);
  assert.equal(engine.board[19][4], null);
  engine.update(1);
  assert.equal(engine.board[19][4], 'O');
  assert.equal(engine.board[18][5], 'O');

  const resetEngine = newEngine(8);
  resetEngine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  resetEngine.update(450);
  assert.equal(resetEngine.moveLeft(), true);
  resetEngine.update(450);
  assert.equal(resetEngine.board[19][3], null, 'move should have reset the lock timer');
  resetEngine.update(50);
  assert.equal(resetEngine.board[19][3], 'O');
});

test('lock delay move reset is limited to 15 resets', () => {
  const engine = newEngine(9);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  for (let i = 0; i < 15; i++) {
    engine.update(100);
    const moved = i % 2 === 0 ? engine.moveRight() : engine.moveLeft();
    assert.equal(moved, true);
    assert.equal(engine.lockResets, i + 1);
  }
  engine.update(300);
  assert.equal(engine.moveLeft(), true);
  assert.equal(engine.lockResets, 15, 'resets should stop at 15');
  engine.update(200);
  assert.equal(engine.board[19][4], 'O', 'piece should lock after 500 ms without another reset');
});

test('Guideline gravity: 1000 ms per row at level 1', () => {
  const engine = newEngine(10);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  engine.update(999);
  assert.equal(engine.active.y, 0);
  engine.update(1);
  assert.equal(engine.active.y, 1);
  engine.update(2000);
  assert.equal(engine.active.y, 3);
});

test('gravity formula progresses with level', () => {
  assert.equal(gravityIntervalMs(1), 1000);
  assert.ok(Math.abs(gravityIntervalMs(2) - 793) < 1e-9);
  const expectedLevel10 = Math.pow(0.8 - 9 * 0.007, 9) * 1000;
  assert.ok(Math.abs(gravityIntervalMs(10) - expectedLevel10) < 1e-9);
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(25), 3);
});

test('soft drop steps immediately, runs at 20x gravity and scores 1 per cell', () => {
  const engine = newEngine(11);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  engine.setSoftDrop(true);
  assert.equal(engine.active.y, 1);
  assert.equal(engine.score, 1);
  engine.update(49);
  assert.equal(engine.active.y, 1);
  engine.update(1);
  assert.equal(engine.active.y, 2);
  assert.equal(engine.score, 2);
  engine.setSoftDrop(false);
  engine.update(100);
  assert.equal(engine.active.y, 2);
});

test('hard drop does not reset after the piece locks', () => {
  const engine = newEngine(12);
  engine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  engine.hardDrop();
  assert.equal(engine.board[19][4], 'O');
});

test('single line clear scores 100 x level and shifts rows down', () => {
  const engine = newEngine(13);
  for (const col of [0, 1, 2, 3, 6, 7, 8, 9]) engine.board[19][col] = 'T';
  engine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  engine.hardDrop();
  assert.equal(engine.lines, 1);
  assert.equal(engine.score, 100);
  assert.equal(engine.level, 1);
  assert.equal(engine.combo, 0);
  assert.equal(engine.board[19][4], 'O');
  assert.equal(engine.board[19][0], null);
  assert.equal(engine.lastResult.label, 'Single');
});

test('Tetris clear scores 800 x level (non perfect clear)', () => {
  const engine = newEngine(14);
  for (let row = 16; row < 20; row++) {
    for (let col = 1; col < 10; col++) engine.board[row][col] = 'T';
  }
  engine.board[15][0] = 'L'; // leftover block prevents a perfect clear
  engine.active = { type: 'I', rotation: 1, x: -2, y: 16 };
  engine.hardDrop();
  assert.equal(engine.lines, 4);
  assert.equal(engine.score, 800);
  assert.equal(engine.lastResult.label, 'Tetris');
  assert.equal(engine.lastResult.perfectClear, false);
  assert.equal(engine.board[19][0], 'L');
});

test('perfect clear bonus follows the Guideline table', () => {
  assert.equal(getPerfectClearBonus(1, 1, false), 800);
  assert.equal(getPerfectClearBonus(2, 1, false), 1200);
  assert.equal(getPerfectClearBonus(3, 1, false), 1800);
  assert.equal(getPerfectClearBonus(4, 1, false), 2000);
  assert.equal(getPerfectClearBonus(4, 1, true), 8000);
  assert.equal(getPerfectClearBonus(4, 2, false), 4000);

  const engine = newEngine(15);
  for (let row = 16; row < 20; row++) {
    for (let col = 1; col < 10; col++) engine.board[row][col] = 'T';
  }
  engine.active = { type: 'I', rotation: 1, x: -2, y: 16 };
  engine.hardDrop();
  assert.equal(engine.lines, 4);
  assert.equal(engine.score, 800 + 2000);
  assert.equal(engine.lastResult.perfectClear, true);
  assert.equal(engine.board.flat().every((cell) => cell === null), true);
});

test('level increases every ten cleared lines and changes gravity', () => {
  const engine = newEngine(16);
  for (let clear = 0; clear < 10; clear++) {
    engine.board = emptyBoard();
    for (const col of [0, 1, 2, 3, 6, 7, 8, 9]) engine.board[19][col] = 'T';
    engine.active = { type: 'O', rotation: 0, x: 4, y: 18 };
    engine.hardDrop();
  }
  assert.equal(engine.lines, 10);
  assert.equal(engine.level, 2);
  // Ten consecutive single clears at level 1: 10 * 100 base plus
  // combo bonuses 50 * (1 + 2 + ... + 9) = 2250.
  assert.equal(engine.score, 1000 + 2250);
});

test('back-to-back Tetris gets 1.5x and combo adds 50 x combo x level', () => {
  const engine = newEngine(17);
  for (let clear = 0; clear < 2; clear++) {
    engine.board = emptyBoard();
    for (let row = 16; row < 20; row++) {
      for (let col = 1; col < 10; col++) engine.board[row][col] = 'T';
    }
    engine.board[15][0] = 'L';
    engine.active = { type: 'I', rotation: 1, x: -2, y: 16 };
    engine.hardDrop();
  }
  // First Tetris: 800. Second: 800 * 1.5 + combo(1) 50 = 1250.
  assert.equal(engine.score, 800 + 1250);
  assert.equal(engine.backToBack, true);
  assert.equal(engine.lastResult.backToBack, true);
  assert.equal(engine.combo, 1);
  assert.equal(getComboBonus(0, 1), 0);
  assert.equal(getComboBonus(2, 3), 300);
});

test('T-spin detection and Guideline scoring', () => {
  assert.equal(getClearBase(1, 1, 'full').points, 800);
  assert.equal(getClearBase(2, 1, 'full').points, 1200);
  assert.equal(getClearBase(3, 1, 'full').points, 1600);
  assert.equal(getClearBase(0, 1, 'full').points, 400);
  assert.equal(getClearBase(1, 1, 'mini').points, 200);
  assert.equal(getClearBase(0, 1, 'mini').points, 100);

  const engine = newEngine(18);
  for (const col of [0, 1, 2, 3, 5, 6, 7, 8, 9]) engine.board[19][col] = 'J';
  engine.board[17][3] = 'J'; // third corner blocker -> T-spin single
  engine.active = { type: 'T', rotation: 1, x: 3, y: 17 };
  assert.equal(engine.rotateCW(), true);
  assert.equal(engine.active.rotation, 2);
  engine.update(500);
  assert.equal(engine.lastResult.tspin, 'full');
  assert.equal(engine.lastResult.lines, 1);
  assert.equal(engine.score, 800);
  assert.equal(engine.lines, 1);
});

test('hold swaps the active piece and can only be used once per drop', () => {
  const engine = newEngine(19);
  const first = engine.active.type;
  const upcoming = engine.queue[0];
  assert.equal(engine.hold(), true);
  assert.equal(engine.heldPiece, first);
  assert.equal(engine.active.type, upcoming);
  assert.equal(engine.canHold, false);
  assert.equal(engine.hold(), false);

  engine.hardDrop();
  const spawned = engine.active.type;
  assert.equal(engine.canHold, true);
  assert.equal(engine.hold(), true);
  assert.equal(engine.heldPiece, spawned);
  assert.equal(engine.active.type, first);
  assert.equal(engine.canHold, false);
});

test('top-out on blocked spawn ends the game and restart resets state', () => {
  const engine = newEngine(20);
  for (let col = 3; col <= 6; col++) engine.board[0][col] = 'T';
  engine.hardDrop();
  assert.equal(engine.gameOver, true);

  assert.equal(engine.handleAction('left'), false);
  assert.equal(engine.handleAction('hardDrop'), false);
  assert.equal(engine.handleAction('restart'), true);
  assert.equal(engine.gameOver, false);
  assert.equal(engine.score, 0);
  assert.equal(engine.lines, 0);
  assert.equal(engine.level, 1);
  assert.equal(engine.heldPiece, null);
  assert.equal(engine.canHold, true);
  assert.equal(engine.board.flat().every((cell) => cell === null), true);
  assert.ok(engine.active);
});

test('restart action only works after game over', () => {
  const engine = newEngine(21);
  assert.equal(engine.handleAction('restart'), false);
  engine.moveLeft();
  assert.equal(engine.gameOver, false);
});

test('keyboard action mapping methods behave', () => {
  const engine = newEngine(22);
  const startX = engine.active.x;
  assert.equal(engine.handleAction('left'), true);
  assert.equal(engine.active.x, startX - 1);
  assert.equal(engine.handleAction('right'), true);
  assert.equal(engine.active.x, startX);
  assert.equal(engine.handleAction('rotateCW'), true);
  assert.equal(engine.active.rotation, 1);
  assert.equal(engine.handleAction('rotateCCW'), true);
  assert.equal(engine.active.rotation, 0);
  assert.equal(engine.handleAction('softDropStart'), true);
  assert.equal(engine.handleAction('softDropEnd'), true);
});

let passed = 0;
for (const { name, fn } of tests) {
  try {
    fn();
    passed++;
    console.log(`ok - ${name}`);
  } catch (error) {
    console.error(`not ok - ${name}`);
    console.error(error);
    process.exitCode = 1;
  }
}

if (process.exitCode) {
  console.error(`\n${passed}/${tests.length} tests passed`);
} else {
  console.log(`\n${passed}/${tests.length} tests passed`);
}
