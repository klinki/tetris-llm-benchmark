// Headless logic smoke tests for the Tetris engine.
// Run via `npm test` (builds first, then runs this file against dist/).
import assert from "node:assert/strict";
import {
  COLS,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  TetrisGame,
  TOTAL_ROWS,
  gravityMsForLevel,
  levelForLines,
} from "../dist/engine.js";
import {
  PIECE_COLORS,
  PIECE_TYPES,
  createBag,
  createRng,
  getPieceCells,
  getWallKicks,
} from "../dist/pieces.js";

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`ok - ${name}`);
}

function filledCells(game) {
  return game.board.flat().filter((c) => c !== null).length;
}

function isPermutationOfPieces(list) {
  return (
    list.length === 7 &&
    [...list].sort().join(",") === [...PIECE_TYPES].sort().join(",")
  );
}

test("every tetromino has 4 cells in each rotation and a distinct colour", () => {
  const colours = new Set();
  for (const type of PIECE_TYPES) {
    for (let rotation = 0; rotation < 4; rotation++) {
      assert.equal(getPieceCells(type, rotation).length, 4, `${type} rot ${rotation}`);
    }
    colours.add(PIECE_COLORS[type]);
  }
  assert.equal(colours.size, 7);
  // O never changes shape; T has four distinct orientations.
  const sortedCells = (cells) => JSON.stringify([...cells].sort());
  const oCells = sortedCells(getPieceCells("O", 0));
  for (let r = 1; r < 4; r++) assert.equal(sortedCells(getPieceCells("O", r)), oCells);
  const tShapes = new Set([0, 1, 2, 3].map((r) => JSON.stringify(getPieceCells("T", r))));
  assert.equal(tShapes.size, 4);
  // Spawn orientations are flat-side down.
  assert.deepEqual([...getPieceCells("T", 0)].sort(), [[0, 1], [1, 0], [1, 1], [2, 1]].sort());
});

test("7-bag randomizer deals each tetromino exactly once per bag", () => {
  const rng = createRng(42);
  for (let i = 0; i < 25; i++) assert.ok(isPermutationOfPieces(createBag(rng)));
});

test("seeded games deal identical, bag-aligned queues", () => {
  const a = new TetrisGame({ seed: 1234 });
  const b = new TetrisGame({ seed: 1234 });
  const seqA = [a.active.type, ...a.peekNext(13)];
  const seqB = [b.active.type, ...b.peekNext(13)];
  assert.deepEqual(seqA, seqB);
  assert.ok(isPermutationOfPieces(seqA.slice(0, 7)));
  assert.ok(isPermutationOfPieces(seqA.slice(7, 14)));
});

test("gravity and level curves follow the Marathon table", () => {
  assert.equal(gravityMsForLevel(1), 1000);
  for (let level = 1; level < 15; level++) {
    assert.ok(gravityMsForLevel(level + 1) < gravityMsForLevel(level));
  }
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(29), 3);
});

test("spawn, sideways movement and walls", () => {
  const game = new TetrisGame({ seed: 1 });
  assert.equal(game.active.rotation, 0);
  for (let i = 0; i < COLS; i++) game.move(-1);
  assert.ok(game.activeCells().every(([x]) => x >= 0));
  assert.equal(game.move(-1), false);
  for (let i = 0; i < COLS * 2; i++) game.move(1);
  assert.ok(game.activeCells().every(([x]) => x < COLS));
  assert.equal(game.move(1), false);
});

test("rotation cycles clockwise and counter-clockwise", () => {
  const game = new TetrisGame({ seed: 1 });
  const start = JSON.stringify(getPieceCells(game.active.type, 0));
  for (let i = 0; i < 4; i++) assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 0);
  assert.equal(JSON.stringify(getPieceCells(game.active.type, game.active.rotation)), start);
  assert.equal(game.rotate(-1), true);
  assert.equal(game.active.rotation, 3);
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 0);
  assert.deepEqual(getWallKicks("T", 0, 1)[2], [-1, 1]);
  assert.deepEqual(getWallKicks("I", 0, 1)[2], [1, 0]);
});

test("SRS floor kick lifts a T rotating on the ground", () => {
  const game = new TetrisGame({ seed: 1 });
  game.spawnPiece("T");
  game.active.x = 3;
  game.active.y = TOTAL_ROWS - 2; // resting on the floor
  game.active.rotation = 0;
  const yBefore = game.active.y;
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 1);
  assert.equal(game.active.y, yBefore - 1); // third SRS test: (-1, +1)
});

test("SRS wall kick moves a vertical I away from the wall", () => {
  const game = new TetrisGame({ seed: 1 });
  game.spawnPiece("I");
  game.active.rotation = 1;
  game.active.x = 7; // cells in column 9 (right wall)
  game.active.y = 10;
  assert.equal(game.rotate(1), true);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 6); // second SRS test: (-1, 0)
});

test("ghost piece matches the hard-drop landing and scoring", () => {
  const game = new TetrisGame({ seed: 7 });
  const expectedDistance = game.getGhostY() - game.active.y;
  assert.ok(expectedDistance > 0);
  const distance = game.hardDrop();
  assert.equal(distance, expectedDistance);
  assert.equal(game.score, distance * 2);
  assert.equal(filledCells(game), 4);
  assert.equal(game.piecesLocked, 1);
  assert.notEqual(game.active, null);
});

test("gravity steps by milliseconds per row; soft drop is 20x and scores", () => {
  const slow = new TetrisGame({ seed: 3 });
  const y0 = slow.active.y;
  slow.update(999);
  assert.equal(slow.active.y, y0);
  slow.update(1);
  assert.equal(slow.active.y, y0 + 1);
  assert.equal(slow.score, 0);

  const fast = new TetrisGame({ seed: 3 });
  const fy = fast.active.y;
  fast.update(50, { softDrop: true }); // 1000ms / 20 = one soft-drop row
  assert.equal(fast.active.y, fy + 1);
  assert.equal(fast.score, 1);
});

test("line clear scoring, back-to-back Tetris, perfect clear and combo", () => {
  const game = new TetrisGame({ seed: 5 });
  // Bottom four rows filled except column 9; drop a vertical I into the well.
  for (let row = TOTAL_ROWS - 4; row < TOTAL_ROWS; row++) {
    for (let x = 0; x < COLS; x++) if (x !== 9) game.board[row][x] = "J";
  }
  game.spawnPiece("I");
  game.active.rotation = 1;
  game.active.x = 7;
  game.active.y = 10;
  const travelled = game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.level, 1);
  // Tetris 800 + perfect clear 2000, times level 1, plus hard-drop points.
  assert.equal(game.score, travelled * 2 + 2800);
  assert.equal(game.backToBack, true);
  assert.match(game.lastClear, /Perfect Clear/);
  assert.equal(filledCells(game), 0);

  // A following ordinary Single breaks back-to-back, and the consecutive
  // clear earns the first combo bonus (50 x 1 x level).
  for (let x = 0; x < COLS; x++) if (x !== 3 && x !== 4) game.board[TOTAL_ROWS - 1][x] = "L";
  const scoreBefore = game.score;
  game.spawnPiece("O");
  game.active.x = 2; // O blocks land in columns 3-4
  const travelled2 = game.hardDrop();
  assert.equal(game.lines, 5);
  assert.equal(game.score, scoreBefore + travelled2 * 2 + 100 + 50);
  assert.equal(game.backToBack, false);

  // A lock with no lines resets the combo counter.
  game.spawnPiece("J");
  game.hardDrop();
  assert.equal(game.combo, -1);
});

test("3-corner T-spin single is recognised and scored as difficult", () => {
  const game = new TetrisGame({ seed: 9 });
  const bottom = TOTAL_ROWS - 1;
  for (let x = 0; x < COLS; x++) if (x !== 4) game.board[bottom][x] = "J";
  game.board[bottom - 2][3] = "J"; // occupied top-left corner of the T's box
  game.spawnPiece("T");
  game.active.x = 3;
  game.active.y = bottom - 2;
  game.active.rotation = 2; // stem down, into the slot in the bottom row
  game.lastMoveWasRotate = true;
  game.lastKickIndex = 0;
  game.hardDrop(); // already grounded: 0 cells travelled
  assert.match(game.lastClear, /^T-Spin Single/);
  assert.equal(game.lines, 1);
  assert.equal(game.score, 800); // T-Spin Single at level 1
  assert.equal(game.backToBack, true);
});

test("hold swaps once per piece and re-arms on lock", () => {
  const game = new TetrisGame({ seed: 11 });
  const first = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.holdPiece, first);
  const second = game.active.type;
  assert.notEqual(second, first); // next piece comes from the same bag
  assert.equal(game.canHold, false);
  assert.equal(game.hold(), false);
  assert.equal(game.active.type, second);

  game.hardDrop();
  assert.equal(game.canHold, true);
  const third = game.active.type;
  assert.equal(game.hold(), true);
  assert.equal(game.active.type, first); // swapped back in
  assert.equal(game.holdPiece, third);
});

test("lock delay is 500ms and grounded moves reset it (max 15 times)", () => {
  const game = new TetrisGame({ seed: 13 });
  game.spawnPiece("T");
  game.active.y = game.getGhostY();
  assert.ok(game.isGrounded());
  game.update(LOCK_DELAY_MS - 1);
  assert.equal(game.piecesLocked, 0);
  // Successful grounded move resets the timer.
  assert.equal(game.move(1), true);
  assert.equal(game.lockTimerMs, 0);
  game.update(LOCK_DELAY_MS - 1);
  assert.equal(game.piecesLocked, 0);
  game.update(1);
  assert.equal(game.piecesLocked, 1);

  // After 15 resets the timer is no longer extended.
  const limited = new TetrisGame({ seed: 13 });
  limited.spawnPiece("T");
  limited.active.y = limited.getGhostY();
  limited.update(400);
  for (let i = 0; i < 15; i++) assert.equal(limited.move(i % 2 ? -1 : 1), true);
  limited.update(400);
  assert.equal(limited.moveResetsUsed, 15);
  assert.equal(limited.move(-1), true); // 16th move: no reset
  assert.equal(limited.lockTimerMs, 400);
  limited.update(100);
  assert.equal(limited.piecesLocked, 1);
});

test("top-out on blocked spawn and on locking above the visible field", () => {
  const blocked = new TetrisGame({ seed: 17 });
  for (let row = HIDDEN_ROWS - 3; row < HIDDEN_ROWS + 1; row++) {
    for (let x = 0; x < COLS; x++) blocked.board[row][x] = "J";
  }
  assert.equal(blocked.spawnPiece("T"), false);
  assert.equal(blocked.gameOver, true);

  const lockOut = new TetrisGame({ seed: 19 });
  for (let x = 0; x < COLS; x++) lockOut.board[HIDDEN_ROWS][x] = "J";
  lockOut.spawnPiece("O");
  lockOut.active.y = lockOut.getGhostY(); // resting entirely above the visible rows
  assert.ok(lockOut.activeCells().every(([, y]) => y < HIDDEN_ROWS));
  lockOut.update(LOCK_DELAY_MS + 100);
  assert.equal(lockOut.gameOver, true);
});

test("restart clears the board, score and state", () => {
  const game = new TetrisGame({ seed: 23 });
  game.hardDrop();
  game.hardDrop();
  game.reset();
  assert.equal(game.gameOver, false);
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.holdPiece, null);
  assert.equal(game.canHold, true);
  assert.equal(filledCells(game), 0);
  assert.notEqual(game.active, null);
});

console.log(`\nAll ${passed} smoke tests passed.`);
