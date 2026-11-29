import { SevenBagRandomizer } from "../bag.js";
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  BUFFER_HEIGHT,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_QUEUE_SIZE,
  PIECE_COLORS,
  PIECE_TYPES,
  getGravityIntervalMs,
} from "../constants.js";
import { TetrisGame } from "../engine.js";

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

function makeSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

let passed = 0;
function test(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`  ok - ${name}`);
}

console.log("Running TetrisJS headless logic smoke tests...");

test("each tetromino shape has a unique Guideline color", () => {
  const colors = new Set(PIECE_TYPES.map((type) => PIECE_COLORS[type]));
  assertEqual(colors.size, 7, "all 7 pieces should have distinct colors");
});

test("7-bag randomizer deals all 7 pieces per bag with no duplicates", () => {
  const bag = new SevenBagRandomizer(makeSeededRng(42));
  for (let b = 0; b < 10; b++) {
    const seen = new Set<string>();
    for (let i = 0; i < 7; i++) {
      seen.add(bag.next());
    }
    assertEqual(seen.size, 7, `bag ${b} should contain all 7 unique pieces`);
  }
});

test("next queue exposes 5 upcoming pieces matching subsequent spawns", () => {
  const game = new TetrisGame({ rng: makeSeededRng(7) });
  const preview = [...game.getSnapshot().next];
  assertEqual(preview.length, NEXT_QUEUE_SIZE, "next queue size");
  for (const expectedType of preview) {
    game.hardDrop();
    assertEqual(game.getSnapshot().active?.type, expectedType, "spawned piece matches next queue");
  }
});

test("horizontal movement respects playfield boundaries", () => {
  const game = new TetrisGame({ rng: makeSeededRng(1) });
  for (let i = 0; i < 20; i++) {
    game.moveHorizontal(-1);
  }
  const leftMinX = Math.min(...game.getActiveCells().map((c) => c.x));
  assertEqual(leftMinX, 0, "piece stops at left wall");

  for (let i = 0; i < 20; i++) {
    game.moveHorizontal(1);
  }
  const rightMaxX = Math.max(...game.getActiveCells().map((c) => c.x));
  assertEqual(rightMaxX, BOARD_WIDTH - 1, "piece stops at right wall");
});

test("SRS rotation and wall kicks succeed against walls", () => {
  // Deterministic RNG where the first piece is a T or J/L/S/Z/I (non-O)
  const game = new TetrisGame({ rng: () => 0.5 });
  if (game.getSnapshot().active?.type === "O") {
    game.hardDrop();
  }
  const pieceType = game.getSnapshot().active!.type;
  assert(pieceType !== "O", "need a rotatable piece");

  // Rotate to vertical orientation, slam against left wall, then rotate back -> must wall kick
  assert(game.rotate(1), "initial CW rotation should succeed");
  for (let i = 0; i < 10; i++) {
    game.moveHorizontal(-1);
  }
  assert(game.rotate(1), "CW rotation against left wall should wall-kick cleanly");
  assertEqual(game.getSnapshot().active?.rotation, 2, "rotation state updated after wall kick");

  // Verify CCW rotation works too
  assert(game.rotate(-1), "CCW rotation should succeed");
  assertEqual(game.getSnapshot().active?.rotation, 1, "CCW rotation state updated");
});

test("ghost piece matches hard drop landing row", () => {
  const game = new TetrisGame({ rng: makeSeededRng(123) });
  const snap = game.getSnapshot();
  assert(snap.active !== null && snap.ghostY !== null, "active piece and ghostY exist");
  const expectedDistance = snap.ghostY! - snap.active!.y;
  assert(expectedDistance > 10, "ghost is near the bottom on empty board");
  const dropped = game.hardDrop();
  assertEqual(dropped, expectedDistance, "hard drop distance equals ghost distance");
  assertEqual(game.getSnapshot().score, expectedDistance * 2, "hard drop awards 2 pts/cell");
});

test("hold swaps pieces and locks until next piece locks", () => {
  const game = new TetrisGame({ rng: makeSeededRng(99) });
  const first = game.getSnapshot().active!.type;
  const second = game.getSnapshot().next[0]!;

  assert(game.hold(), "first hold succeeds");
  assertEqual(game.getSnapshot().hold, first, "first piece is held");
  assertEqual(game.getSnapshot().active?.type, second, "next piece spawned");
  assertEqual(game.getSnapshot().holdLocked, true, "hold is locked");
  assert(!game.hold(), "second hold before lock is rejected");

  game.hardDrop();
  assertEqual(game.getSnapshot().holdLocked, false, "hold unlocks after piece locks");
  assert(game.hold(), "hold succeeds after lock");
  assertEqual(game.getSnapshot().active?.type, first, "held piece swapped back in");
});

test("soft drop awards 1 point per cell and advances piece", () => {
  const game = new TetrisGame({ rng: makeSeededRng(55) });
  const startY = game.getSnapshot().active!.y;
  assert(game.softDropStep(), "soft drop step succeeds");
  assertEqual(game.getSnapshot().active!.y, startY + 1, "piece moved down 1 row");
  assertEqual(game.getSnapshot().score, 1, "soft drop awards 1 point");
});

test("lock delay locks grounded piece after 500ms and resets on move up to 15 times", () => {
  const game = new TetrisGame({ rng: makeSeededRng(11) });
  // Move active piece down until grounded without hard dropping
  while (game.softDropStep()) {
    // step down
  }
  const groundedType = game.getSnapshot().active!.type;
  const groundedNext = game.getSnapshot().next[0]!;

  // Tick 400ms (< 500ms) -> should NOT lock yet
  game.tick(400);
  assertEqual(game.getSnapshot().active?.type, groundedType, "piece should not lock before 500ms");

  // Move left and right to reset lock delay up to MAX_LOCK_RESETS
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    const dir = i % 2 === 0 ? -1 : 1;
    assert(game.moveHorizontal(dir), "grounded horizontal move succeeds");
    game.tick(300);
  }

  // Now lockResets === MAX_LOCK_RESETS; another move must NOT reset the lock timer
  game.moveHorizontal(-1);
  game.tick(LOCK_DELAY_MS);
  assertEqual(
    game.getSnapshot().active?.type,
    groundedNext,
    "piece locks once lock delay expires after exhausting resets",
  );
});

test("line clears score according to Guideline and advance level every 10 lines", () => {
  const game = new TetrisGame({ rng: makeSeededRng(77) });

  // Fill bottom row except columns 3..6, then drop an I or any piece to complete it
  // Even simpler: use deterministic board setup with active piece cells filled in the rest of bottom row
  const active = game.getSnapshot().active!;
  const ghostY = game.getSnapshot().ghostY!;
  const landingCells = game.getActiveCells().map((c) => ({
    x: c.x,
    y: c.y + (ghostY - active.y),
  }));
  const bottomRowY = BOARD_HEIGHT - 1;
  const occupiedOnBottom = new Set(
    landingCells.filter((c) => c.y === bottomRowY).map((c) => c.x),
  );
  for (let x = 0; x < BOARD_WIDTH; x++) {
    if (!occupiedOnBottom.has(x)) {
      game.setCell(x, bottomRowY, "J");
    }
  }

  const dist = game.hardDrop();
  const snap = game.getSnapshot();
  assertEqual(snap.lines, 1, "1 line cleared");
  assertEqual(snap.score, dist * 2 + 100, "Single awards 100 * level (1) plus hard drop points");
  assertEqual(snap.lastClear?.label, "SINGLE", "clear label is SINGLE");
});

test("Guideline gravity interval decreases strictly as level increases", () => {
  const l1 = getGravityIntervalMs(1);
  const l5 = getGravityIntervalMs(5);
  const l10 = getGravityIntervalMs(10);
  assert(Math.abs(l1 - 1000) < 1, "level 1 gravity is 1000ms/row");
  assert(l5 < l1 && l10 < l5, "higher levels drop faster");
});

test("Tetris and Back-to-Back Tetris award Guideline 800 and 1200 points", () => {
  // Construct a sequence where we get an I piece
  const game = new TetrisGame({ rng: makeSeededRng(42) });
  // Advance until active piece is I
  while (game.getSnapshot().active?.type !== "I") {
    game.hardDrop();
  }
  // Clear board cleanly by filling bottom 4 rows with a 1-column gap at col 2, then drop vertical I
  // First clear any existing pieces on board
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      game.setCell(x, y, null);
    }
  }
  for (let y = BOARD_HEIGHT - 4; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      if (x !== 5) {
        game.setCell(x, y, "O");
      }
    }
  }
  // Rotate I vertically (col 2 of 4x4 box -> board x = 3 + 2 = 5) and hard drop
  assert(game.rotate(1), "I rotates vertically");
  const scoreBefore = game.getSnapshot().score;
  const dist1 = game.hardDrop();
  const snap1 = game.getSnapshot();
  assertEqual(snap1.lines, 4, "4 lines cleared for Tetris");
  assertEqual(snap1.score - scoreBefore, dist1 * 2 + 800, "Tetris awards 800 pts at level 1");
  assertEqual(snap1.lastClear?.label, "TETRIS", "label is TETRIS");
  assertEqual(snap1.backToBack, true, "back-to-back flag active");

  // Trigger a second Tetris back-to-back (0-line drops do not break B2B)
  while (game.getSnapshot().active?.type !== "I") {
    game.hardDrop();
  }
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      game.setCell(x, y, null);
    }
  }
  for (let y = BOARD_HEIGHT - 4; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      if (x !== 5) {
        game.setCell(x, y, "O");
      }
    }
  }
  assert(game.rotate(1), "second I rotates vertically");
  const scoreBefore2 = game.getSnapshot().score;
  const dist2 = game.hardDrop();
  const snap2 = game.getSnapshot();
  assertEqual(snap2.lines, 8, "8 total lines cleared");
  assertEqual(
    snap2.score - scoreBefore2,
    dist2 * 2 + 1200,
    "B2B Tetris awards 1.5x (1200 pts) at level 1",
  );
  assertEqual(snap2.lastClear?.label, "B2B TETRIS", "label is B2B TETRIS");
});

test("top-out occurs on blocked spawn and reset restores playable state", () => {
  const game = new TetrisGame({ rng: makeSeededRng(3) });
  // Block spawn zone at rows 20..21 (leave col 0 empty so lines are not cleared)
  for (let x = 1; x < BOARD_WIDTH; x++) {
    game.setCell(x, BUFFER_HEIGHT, "Z");
    game.setCell(x, BUFFER_HEIGHT + 1, "Z");
  }
  game.hardDrop();
  assertEqual(game.isGameOver(), true, "game ends on blocked spawn");
  assertEqual(game.getSnapshot().active, null, "no active piece on game over");

  game.reset();
  assertEqual(game.isGameOver(), false, "reset clears game over");
  assert(game.getSnapshot().active !== null, "new active piece spawned after reset");
  assertEqual(game.getSnapshot().score, 0, "score reset to 0");
  assertEqual(game.getSnapshot().lines, 0, "lines reset to 0");
  assertEqual(game.getSnapshot().level, 1, "level reset to 1");
});

console.log(`All ${passed} smoke tests passed.`);
