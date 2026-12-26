import assert from "node:assert/strict";
import {
  TetrisGame, createBag, cellsOf, gravityIntervalMs, WIDTH, HEIGHT, BUFFER_ROWS,
} from "../dist/logic.js";

let passed = 0;
const ok = (name, fn) => { fn(); passed++; console.log(`ok - ${name}`); };

ok("7-bag contains each piece exactly once", () => {
  for (let seed = 0; seed < 20; seed++) {
    const bag = createBag(mulberry(seed));
    assert.equal(new Set(bag).size, 7);
    assert.deepEqual([...bag].sort().join(""), "IJLOSTZ");
  }
});

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

ok("spawn: active piece inside board, queue shows 5 next", () => {
  const g = new TetrisGame({ seed: 42 });
  assert.ok(g.active);
  assert.equal(cellsOf(g.active).length, 4);
  assert.equal(g.nextQueue.length, 5);
  assert.equal(g.gameOver, false);
});

ok("move left/right stops at walls", () => {
  const g = new TetrisGame({ seed: 1 });
  for (let i = 0; i < 20; i++) g.moveLeft();
  assert.ok(cellsOf(g.active).every((c) => c.x >= 0));
  assert.equal(Math.min(...cellsOf(g.active).map((c) => c.x)), 0);
  for (let i = 0; i < 20; i++) g.moveRight();
  assert.equal(Math.max(...cellsOf(g.active).map((c) => c.x)), WIDTH - 1);
});

ok("rotate CW then CCW returns to spawn orientation", () => {
  const g = new TetrisGame({ seed: 3 });
  g.spawnType("T");
  const before = cellsOf(g.active).map((c) => `${c.x},${c.y}`).sort().join(" ");
  assert.ok(g.rotateCW());
  assert.ok(g.rotateCCW());
  const after = cellsOf(g.active).map((c) => `${c.x},${c.y}`).sort().join(" ");
  assert.equal(after, before);
});

ok("SRS wall kick: T at left wall rotates without leaving field", () => {
  const g = new TetrisGame({ seed: 5 });
  g.spawnType("T");
  g.rotateCW(); // pointing right
  for (let i = 0; i < 10; i++) g.moveLeft();
  // Slam to floor then rotate; kick may shift up/right but must stay in bounds.
  g.active.y = HEIGHT - 3;
  assert.ok(g.rotateCW());
  assert.ok(cellsOf(g.active).every((c) => c.x >= 0 && c.x < WIDTH && c.y < HEIGHT));
  assert.equal(g.collides(), false);
});

ok("gravity: piece falls after one interval, soft drop is faster", () => {
  const g = new TetrisGame({ seed: 7 });
  g.spawnType("O");
  const y0 = g.active.y;
  g.update(gravityIntervalMs(1) + 1);
  assert.ok(g.active.y > y0, "fell with gravity");

  const g2 = new TetrisGame({ seed: 7 });
  g2.spawnType("O");
  const gy0 = g2.active.y;
  g2.setSoftDrop(true);
  g2.update(200);
  assert.ok(g2.active.y > gy0, "soft drop moved piece");
  assert.ok(g2.score > 0, "soft drop awards points");
});

ok("ghost piece lands at the floor", () => {
  const g = new TetrisGame({ seed: 9 });
  g.spawnType("O");
  const gy = g.ghostY();
  assert.equal(gy + 2, HEIGHT); // 2-tall piece resting on bottom row (HEIGHT-1)
});

ok("hard drop locks piece, scores 2/cell, spawns next", () => {
  const g = new TetrisGame({ seed: 11 });
  g.spawnType("O");
  const d = g.hardDrop();
  assert.ok(d > 0);
  assert.ok(g.score >= d * 2);
  const filled = g.board.flat().filter(Boolean).length;
  assert.equal(filled, 4);
  assert.ok(g.active, "next piece spawned");
  assert.equal(g.canHold, true);
});

ok("lock delay: grounded piece locks after 500ms, not instantly", () => {
  const g = new TetrisGame({ seed: 13 });
  g.spawnType("O");
  g.active.y = g.ghostY();
  g.update(400);
  assert.ok(g.active, "still active before lock delay expires");
  g.update(200);
  assert.ok(g.active && g.active.type !== undefined);
  const filled = g.board.flat().filter(Boolean).length;
  assert.equal(filled, 4, "piece locked after delay");
});

ok("hold swaps once per drop", () => {
  const g = new TetrisGame({ seed: 15 });
  g.spawnType("T");
  assert.ok(g.holdPiece());
  assert.equal(g.hold, "T");
  const heldType = g.active.type;
  assert.ok(heldType !== "T");
  assert.equal(g.holdPiece(), false, "second hold before lock rejected");
  g.hardDrop(); // locks, canHold resets
  assert.ok(g.holdPiece());
  assert.equal(g.active.type, "T", "held T returned");
});

ok("line clear: single scores 100, lines/level update", () => {
  const g = new TetrisGame({ seed: 17 });
  // Fill bottom row except column 0, drop vertical I into the gap.
  for (let x = 1; x < WIDTH; x++) g.board[HEIGHT - 1][x] = "J";
  g.spawnType("I");
  g.rotateCW(); // vertical
  for (let i = 0; i < 10; i++) g.moveLeft();
  const before = g.score;
  g.hardDrop();
  assert.equal(g.lastLockLines, 1);
  assert.ok(g.score - before >= 100, `scored at least 100 (got ${g.score - before})`);
  assert.equal(g.lines, 1);
  assert.equal(g.level, 1);
  // Row cleared: nothing remains on the old bottom row except I cells above it
  // which fell one row; count filled cells = 3 remaining I cells.
  assert.equal(g.board.flat().filter(Boolean).length, 3);
});

ok("tetris + back-to-back bonus", () => {
  const g = new TetrisGame({ seed: 19 });
  const dropTetris = () => {
    // Clear board then fill bottom 4 rows except column 0.
    g.board = TetrisGame.emptyBoard();
    for (let y = HEIGHT - 4; y < HEIGHT; y++)
      for (let x = 1; x < WIDTH; x++) g.board[y][x] = "L";
    g.spawnType("I");
    g.rotateCW();
    for (let i = 0; i < 10; i++) g.moveLeft();
    const s = g.score;
    g.hardDrop();
    return g.score - s;
  };
  const first = dropTetris();
  assert.equal(g.lastLockLines, 4);
  // 800 x level 1 plus 2 points per hard-dropped cell.
  assert.ok(first >= 800, `tetris scored ${first}`);
  assert.equal(g.backToBack, true);
  g.level = 1; g.lines = 4; g.combo = -1; // isolate the B2B bonus from combo bonus
  const second = dropTetris();
  assert.equal(second - first, 400, "back-to-back bonus adds 400 (1200 vs 800)");
});

ok("top-out on blocked spawn", () => {
  const g = new TetrisGame({ seed: 23 });
  // Fill the spawn rows.
  for (let y = 0; y < HEIGHT; y++)
    for (let x = 0; x < WIDTH; x++) g.board[y][x] = "Z";
  g.spawnNext();
  assert.equal(g.gameOver, true);
});

ok("level up every 10 lines", () => {
  const g = new TetrisGame({ seed: 29 });
  g.lines = 9;
  for (let x = 0; x < WIDTH; x++) g.board[HEIGHT - 1][x] = "J";
  g.board[HEIGHT - 1][0] = null;
  g.spawnType("I");
  g.rotateCW();
  for (let i = 0; i < 10; i++) g.moveLeft();
  g.hardDrop();
  assert.equal(g.lines, 10);
  assert.equal(g.level, 2);
});

ok("deterministic with seed", () => {
  const a = new TetrisGame({ seed: 123 });
  const b = new TetrisGame({ seed: 123 });
  assert.equal(a.active.type, b.active.type);
  assert.deepEqual(a.nextQueue, b.nextQueue);
});

ok("reset restarts cleanly", () => {
  const g = new TetrisGame({ seed: 31 });
  g.hardDrop(); g.hardDrop();
  g.reset();
  assert.equal(g.score, 0);
  assert.equal(g.lines, 0);
  assert.equal(g.level, 1);
  assert.equal(g.gameOver, false);
  assert.equal(g.hold, null);
  assert.equal(g.board.flat().filter(Boolean).length, 0);
});

console.log(`\nAll ${passed} smoke tests passed.`);
