import { Game, gravityInterval, LOCK_DELAY, MAX_LOCK_RESETS } from './game.js';
import { PIECE_TYPES, getKicks, ROTATIONS } from './pieces.js';

let passed = 0;
let failed = 0;

function assert(condition: unknown, message: string): void {
  if (!condition) throw new Error(message);
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${String(expected)}, got ${String(actual)}`);
  }
}

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`ok - ${name}`);
  } catch (error) {
    failed++;
    console.error(`not ok - ${name}`);
    console.error(error instanceof Error ? error.message : error);
  }
}

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function emptyBoard(game: Game): void {
  for (let y = 0; y < game.height; y++) {
    game.board[y].fill(null);
  }
}

test('initial board and state', () => {
  const game = new Game({ random: seededRandom(1) });
  assertEqual(game.board.length, 20, 'board height');
  assertEqual(game.board[0].length, 10, 'board width');
  assert(game.current !== null, 'spawns a current piece');
  assertEqual(game.nextQueue.length, 5, 'next queue size');
  assertEqual(game.hold, null, 'empty hold');
  assertEqual(game.score, 0, 'score starts at zero');
  assertEqual(game.level, 1, 'level starts at one');
  assertEqual(game.lines, 0, 'lines start at zero');
  assertEqual(game.gameOver, false, 'not game over');
});

test('7-bag randomizer yields each piece once per bag', () => {
  const game = new Game({ random: seededRandom(42) });
  const seen: string[] = [];
  for (let i = 0; i < 21; i++) {
    assert(game.current !== null, 'has a piece to drop');
    seen.push(game.current!.type);
    game.hardDrop();
    emptyBoard(game);
  }
  for (let bag = 0; bag < 3; bag++) {
    const chunk = seen.slice(bag * 7, bag * 7 + 7).sort();
    assertEqual(chunk.join(''), [...PIECE_TYPES].sort().join(''), `bag ${bag + 1}`);
  }
});

test('movement is blocked by walls', () => {
  const game = new Game({ random: seededRandom(2) });
  for (let i = 0; i < 20; i++) game.moveLeft();
  let cells = game.pieceCells(game.current!);
  assertEqual(Math.min(...cells.map(([x]) => x)), 0, 'leftmost cell at wall');

  for (let i = 0; i < 20; i++) game.moveRight();
  cells = game.pieceCells(game.current!);
  assertEqual(Math.max(...cells.map(([x]) => x)), 9, 'rightmost cell at wall');
});

test('SRS rotation and wall kicks', () => {
  const game = new Game({ random: seededRandom(3) });
  game.current = { type: 'T', rotation: 0, x: 0, y: 5 };
  // A block at (1, 7) only interferes with rotation state 1, forcing a kick.
  game.board[7][1] = 'Z';
  assert(game.rotateClockwise(), 'rotation succeeds with kick');
  assertEqual(game.current.rotation, 1, 'rotated clockwise');
  assertEqual(game.current.x, -1, 'kicked one cell left');
  assertEqual(game.lastKickIndex, 1, 'used second kick candidate');

  // Rotating I four times returns to the same shape and orientation.
  game.current = { type: 'I', rotation: 0, x: 3, y: 5 };
  const original = ROTATIONS.I[0];
  for (let i = 0; i < 4; i++) assert(game.rotateClockwise(), 'I rotates');
  assertEqual(game.current.rotation, 0, 'I back to rotation 0');
  assertEqual(JSON.stringify(ROTATIONS.I[game.current.rotation]), JSON.stringify(original), 'I shape restored');

  // Anti-clockwise uses the reverse kick table.
  const ccwKicks = getKicks('T', 0, 3);
  assertEqual(ccwKicks[0][0], 0, 'first CCW kick x');
  assertEqual(ccwKicks[0][1], 0, 'first CCW kick y');
  assertEqual(ccwKicks[1][0], 1, 'second CCW kick x');
  assertEqual(getKicks('O', 0, 1).length, 1, 'O piece has no kicks');
});

test('ghost piece and hard drop scoring', () => {
  const game = new Game({ random: seededRandom(4) });
  game.current = { type: 'I', rotation: 0, x: 3, y: 0 };
  // Horizontal I occupies matrix row 1, so it lands at y = 18 on the floor.
  assertEqual(game.ghostY, 18, 'ghost row');
  const distance = game.hardDrop();
  assertEqual(distance, 18, 'hard drop distance');
  assertEqual(game.score, 36, 'hard drop awards 2 per cell');
  for (let x = 3; x <= 6; x++) {
    assertEqual(game.board[19][x], 'I', `locked cell at ${x}`);
  }
  assert(game.current !== null, 'next piece spawned');
});

test('soft drop and gravity timing', () => {
  const game = new Game({ random: seededRandom(5) });
  game.current = { type: 'O', rotation: 0, x: 4, y: 0 };
  const interval = gravityInterval(1);
  game.update(interval - 1);
  assertEqual(game.current.y, 0, 'no fall before gravity interval');
  game.update(1);
  assertEqual(game.current.y, 1, 'falls after one gravity interval at level 1');
  assertEqual(game.score, 0, 'gravity does not award soft drop points');

  game.update(interval / 20, true);
  assertEqual(game.current.y, 2, 'soft drop falls at 20x gravity');
  assertEqual(game.score, 1, 'soft drop awards 1 per cell');

  assert(game.softDropStep(), 'discrete soft drop moves');
  assertEqual(game.score, 2, 'discrete soft drop awards 1');
  assert(gravityInterval(2) < gravityInterval(1), 'gravity increases with level');
});

test('lock delay and reset limit', () => {
  const game = new Game({ random: seededRandom(6) });
  game.current = { type: 'O', rotation: 0, x: 0, y: 18 };
  game.update(LOCK_DELAY - 1);
  assert(game.current !== null, 'not locked before lock delay');
  game.update(1);
  assertEqual(game.board[19][0], 'O', 'locked after lock delay');
  assertEqual(game.current!.type !== 'O' || game.current!.y === 0, true, 'next piece active');

  const game2 = new Game({ random: seededRandom(7) });
  game2.current = { type: 'O', rotation: 0, x: 0, y: 18 };
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    game2.update(LOCK_DELAY - 100);
    assert(game2.rotateClockwise(), 'rotation move succeeds');
    assertEqual(game2.lockTimer, 0, `reset ${i + 1} clears lock timer`);
  }
  game2.update(LOCK_DELAY - 100);
  assert(game2.rotateClockwise(), 'extra rotation still succeeds');
  assertEqual(game2.lockTimer, LOCK_DELAY - 100, 'reset limit prevents further resets');
  game2.update(100);
  assertEqual(game2.board[19][0], 'O', 'locks once lock timer expires');
});

test('line clear scoring and board shifting', () => {
  const game = new Game({ random: seededRandom(8) });
  game.current = { type: 'I', rotation: 0, x: 3, y: 18 };
  for (const x of [0, 1, 2, 7, 8, 9]) game.board[19][x] = 'J';
  game.board[18][0] = 'T';
  game.hardDrop();
  assertEqual(game.lines, 1, 'single line cleared');
  assertEqual(game.score, 100, 'single scores 100 at level 1');
  assertEqual(game.board[18][1], null, 'row above shifted down');
  // The T cell that was at row 18 moved down into the new bottom row.
  assertEqual(game.board[19][0], 'T', 'cell above moved down');
  assertEqual(game.board[19][1], null, 'rest of shifted row is empty');
});

test('tetris scoring, back-to-back and combo', () => {
  const game = new Game({ random: seededRandom(9) });
  const setupTetris = () => {
    for (let y = 16; y < 20; y++) {
      for (let x = 1; x < 10; x++) game.board[y][x] = 'J';
      game.board[y][0] = null;
    }
    game.current = { type: 'I', rotation: 1, x: -2, y: 16 };
  };

  setupTetris();
  game.hardDrop();
  assertEqual(game.lines, 4, 'four lines cleared');
  assertEqual(game.score, 800, 'tetris scores 800 at level 1');
  assertEqual(game.backToBack, true, 'tetris starts back-to-back');

  setupTetris();
  game.hardDrop();
  // 800 * 1.5 (back-to-back) + 50 * 1 combo = 1250
  assertEqual(game.score, 800 + 1250, 'back-to-back tetris with combo');
  assertEqual(game.lines, 8, 'total lines');
  assertEqual(game.level, 1, 'level stays 1 before 10 lines');

  // A non-difficult clear breaks back-to-back.
  game.current = { type: 'O', rotation: 0, x: 0, y: 18 };
  for (let x = 2; x < 10; x++) game.board[19][x] = 'L';
  game.hardDrop();
  assertEqual(game.backToBack, false, 'single breaks back-to-back');
  assertEqual(game.lines, 9, 'nine lines');
  assertEqual(game.score, 800 + 1250 + (100 + 50 * 2), 'single clear scoring with combo');
});

test('level increases after ten lines', () => {
  const game = new Game({ random: seededRandom(10) });
  game.lines = 9;
  game.level = 1;
  game.current = { type: 'I', rotation: 0, x: 3, y: 18 };
  for (const x of [0, 1, 2, 7, 8, 9]) game.board[19][x] = 'J';
  game.hardDrop();
  assertEqual(game.lines, 10, 'ten lines');
  assertEqual(game.level, 2, 'level 2 at ten lines');
  assertEqual(game.score, 100, 'clear scored at previous level');
});

test('hold piece can only be used once per lock', () => {
  const game = new Game({ random: seededRandom(11) });
  const first = game.current!.type;
  const upcoming = game.nextQueue[0];
  assert(game.holdPiece(), 'first hold succeeds');
  assertEqual(game.hold, first, 'piece stored in hold');
  assertEqual(game.current!.type, upcoming, 'next piece becomes active');
  assertEqual(game.canHold, false, 'hold unavailable');
  assert(!game.holdPiece(), 'second hold rejected before lock');
  assertEqual(game.hold, first, 'hold unchanged after rejection');

  game.hardDrop();
  assertEqual(game.canHold, true, 'hold restored after lock');
  const active = game.current!.type;
  assert(game.holdPiece(), 'hold swap succeeds');
  assertEqual(game.hold, active, 'active piece moved to hold');
  assertEqual(game.current!.type, first, 'held piece returned');
  assertEqual(game.current!.y, 0, 'returned piece spawns at top');
  assertEqual(game.current!.rotation, 0, 'returned piece spawns in spawn rotation');
});

test('T-spin single is detected and scored', () => {
  const game = new Game({ random: seededRandom(12) });
  for (let x = 0; x < 10; x++) {
    if (x < 3 || x > 5) game.board[18][x] = 'J';
  }
  game.board[17][3] = 'Z';
  game.board[17][5] = 'Z';
  game.board[19][5] = 'Z';
  game.current = { type: 'T', rotation: 1, x: 3, y: 17 };
  assert(game.rotateCounterClockwise(), 'T rotates into spin position');
  game.hardDrop();
  assertEqual(game.lines, 1, 'T-spin cleared one line');
  assertEqual(game.score, 800, 'full T-spin single scores 800');
});

test('top-out on blocked spawn and restart', () => {
  const game = new Game({ random: seededRandom(13) });
  // Fill rows 0-4 leaving only the far-right column open, so no row clears
  // and the next spawn is blocked.
  for (let y = 0; y <= 4; y++) {
    for (let x = 0; x < 9; x++) game.board[y][x] = 'Z';
  }
  game.hardDrop();
  assertEqual(game.gameOver, true, 'game over on blocked spawn');
  assertEqual(game.current, null, 'no active piece after top-out');

  assert(!game.moveLeft(), 'cannot move after game over');
  assert(!game.rotateClockwise(), 'cannot rotate after game over');
  assert(!game.holdPiece(), 'cannot hold after game over');
  assertEqual(game.hardDrop(), 0, 'cannot hard drop after game over');

  game.reset();
  assertEqual(game.gameOver, false, 'reset clears game over');
  assertEqual(game.score, 0, 'reset clears score');
  assert(game.current !== null, 'reset spawns a piece');
  for (const row of game.board) {
    assert(row.every((cell) => cell === null), 'reset clears board');
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) {
  throw new Error(`${failed} test(s) failed`);
}
