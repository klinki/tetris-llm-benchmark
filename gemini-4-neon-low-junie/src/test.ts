import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BUFFER_HEIGHT,
  LOCK_DELAY_MS,
  NEXT_QUEUE_SIZE,
  TetrisGame,
} from './game.js';
import { BagRandomizer, PIECE_TYPES } from './pieces.js';

function assert(condition: unknown, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

function assertEqual<T>(actual: T, expected: T, message: string): void {
  if (actual !== expected) {
    throw new Error(`Assertion failed: ${message} (expected ${String(expected)}, got ${String(actual)})`);
  }
}

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function testSevenBagRandomizer(): void {
  const bag = new BagRandomizer(createSeededRng(42));
  for (let round = 0; round < 5; round++) {
    const seen = new Set<string>();
    for (let i = 0; i < 7; i++) {
      seen.add(bag.next());
    }
    assertEqual(seen.size, 7, `Bag round ${round} should contain all 7 unique pieces`);
    for (const type of PIECE_TYPES) {
      assert(seen.has(type), `Bag round ${round} missing piece ${type}`);
    }
  }
}

function testNextQueueAndHold(): void {
  const game = new TetrisGame({ rng: createSeededRng(1) });
  const initial = game.getSnapshot();
  assert(initial.active !== null, 'Active piece should spawn on start');
  assertEqual(initial.next.length, NEXT_QUEUE_SIZE, 'Next queue should have 5 pieces');
  assertEqual(initial.hold, null, 'Hold should start empty');

  const firstType = initial.active!.type;
  const secondType = initial.next[0];

  assert(game.holdPiece(), 'First hold should succeed');
  const afterHold = game.getSnapshot();
  assertEqual(afterHold.hold, firstType, 'Hold should store first piece');
  assertEqual(afterHold.active?.type, secondType, 'Next piece should spawn after first hold');
  assert(!game.holdPiece(), 'Holding twice before locking should be rejected');

  game.hardDrop();
  assert(game.holdPiece(), 'Hold should be re-enabled after locking a piece');
  assertEqual(game.getSnapshot().active?.type, firstType, 'Swapping hold should restore held piece');
}

function testMovementGhostAndHardDropScoring(): void {
  const game = new TetrisGame({ rng: createSeededRng(7) });
  const start = game.getSnapshot();
  assert(start.active !== null, 'Active piece should exist');
  assert(start.ghostY !== null && start.ghostY > start.active!.y, 'Ghost Y should be below active piece');

  const startX = start.active!.x;
  assert(game.moveLeft(), 'Move left should succeed');
  assertEqual(game.getSnapshot().active?.x, startX - 1, 'X should decrement by 1');
  assert(game.moveRight(), 'Move right should succeed');
  assertEqual(game.getSnapshot().active?.x, startX, 'X should return to start');

  const dropped = game.hardDrop();
  assert(dropped > 0, 'Hard drop should move piece downward');
  assertEqual(game.getSnapshot().score, dropped * 2, 'Hard drop should award 2 points per cell');
}

function testSrsWallKick(): void {
  const game = new TetrisGame({ rng: createSeededRng(3) });
  // Move active piece all the way to the left wall and rotate CW/CCW
  for (let i = 0; i < 10; i++) {
    game.moveLeft();
  }
  const rotatedCW = game.rotateCW();
  assert(rotatedCW, 'SRS wall kick should allow CW rotation against left wall');
  const rotatedCCW = game.rotateCCW();
  assert(rotatedCCW, 'SRS wall kick should allow CCW rotation against left wall');
}

function testLockDelay(): void {
  const game = new TetrisGame({ rng: createSeededRng(10) });
  // Drop piece to just above the floor using softDropStep
  while (game.softDropStep()) {
    // keep stepping down until grounded
  }
  const beforeLock = game.getSnapshot().active;
  assert(beforeLock !== null, 'Piece should still be active before lock delay expires');

  game.tick(LOCK_DELAY_MS - 50);
  assertEqual(game.getSnapshot().active?.y, beforeLock!.y, 'Piece should not lock before 500ms');

  game.tick(100);
  // After lock, a new piece spawns near the top
  assert(game.getSnapshot().active!.y < beforeLock!.y, 'New piece should spawn after lock delay expires');
}

function testLineClearAndScoring(): void {
  const game = new TetrisGame({ rng: createSeededRng(5) });
  // Fill bottom row except columns occupied by the spawned piece's drop
  const bottomY = BOARD_HEIGHT - 1;
  for (let x = 0; x < BOARD_WIDTH; x++) {
    game.setCell(x, bottomY, 'I');
  }
  // Clear all columns occupied by the piece's bottom-most row so it lands flush on bottomY
  const active = game.getSnapshot().active!;
  const cells = game.getActiveCells(active);
  const maxY = Math.max(...cells.map((c) => c.y));
  for (const c of cells) {
    if (c.y === maxY) {
      game.setCell(c.x, bottomY, null);
    }
  }

  // Move piece so lowestCell lands in that gap (it's already aligned horizontally)
  const dropped = game.hardDrop();
  const after = game.getSnapshot();
  assertEqual(after.lines, 1, 'Should clear 1 completed line');
  assertEqual(after.score, dropped * 2 + 100, 'Single line clear at level 1 should award 100 points + hard drop');
}

function testGravityProgression(): void {
  const game = new TetrisGame({ rng: createSeededRng(12) });
  const level1Gravity = game.getGravityMs();
  assert(level1Gravity > 900 && level1Gravity <= 1000, 'Level 1 gravity should be ~1000ms');
}

function testTopOutAndReset(): void {
  const game = new TetrisGame({ rng: createSeededRng(99) });
  // Block the spawn area at the top of the visible playfield (leave x=0 empty so rows don't clear)
  for (let y = BUFFER_HEIGHT - 1; y <= BUFFER_HEIGHT + 2; y++) {
    for (let x = 1; x < BOARD_WIDTH; x++) {
      game.setCell(x, y, 'Z');
    }
  }
  game.hardDrop();
  assert(game.getSnapshot().gameOver, 'Game should top out when spawn is blocked');

  game.reset();
  const resetSnap = game.getSnapshot();
  assert(!resetSnap.gameOver, 'Reset should clear gameOver');
  assertEqual(resetSnap.score, 0, 'Reset should zero score');
  assertEqual(resetSnap.lines, 0, 'Reset should zero lines');
  assertEqual(resetSnap.level, 1, 'Reset should restore level 1');
}

const tests: Array<[string, () => void]> = [
  ['7-bag randomizer', testSevenBagRandomizer],
  ['next queue and hold', testNextQueueAndHold],
  ['movement, ghost, and hard drop scoring', testMovementGhostAndHardDropScoring],
  ['SRS wall kicks', testSrsWallKick],
  ['lock delay', testLockDelay],
  ['line clear and Guideline scoring', testLineClearAndScoring],
  ['Guideline gravity', testGravityProgression],
  ['top-out and reset', testTopOutAndReset],
];

for (const [name, fn] of tests) {
  fn();
  console.log(`PASS: ${name}`);
}

console.log(`All ${tests.length} smoke tests passed.`);
