import assert from "node:assert/strict";
import { test } from "node:test";
import { Bag } from "../dist/bag.js";
import { Board, TOTAL_ROWS } from "../dist/board.js";
import { Game } from "../dist/game.js";
import { cellsOf, kicksFor, PIECE_TYPES } from "../dist/pieces.js";
import { gravityInterval, scoreLock } from "../dist/scoring.js";

const FLOOR = TOTAL_ROWS - 1;

/** Fills the bottom rows from a drawing: "#" is a block, "." is empty. */
function stack(game, ...drawing) {
  drawing.forEach((line, i) => {
    const y = TOTAL_ROWS - drawing.length + i;
    [...line].forEach((char, x) => (game.board.rows[y][x] = char === "#" ? "J" : null));
  });
}

/** Replaces the active piece, by default high above the stack. */
function setActive(game, type, { rotation = 0, x = 3, y = 20 } = {}) {
  game.active = { type, rotation, x, y };
}

const columnsAndRows = (piece) =>
  cellsOf(piece)
    .map(([x, y]) => `${x},${y}`)
    .sort();

test("the bag deals each piece once per seven", () => {
  const bag = new Bag();
  for (let i = 0; i < 20; i++) {
    const dealt = Array.from({ length: 7 }, () => bag.next());
    assert.deepEqual(dealt.sort(), [...PIECE_TYPES].sort());
  }
});

test("peeking matches the pieces dealt next", () => {
  const bag = new Bag();
  const preview = bag.peek(5);
  assert.deepEqual(preview, Array.from({ length: 5 }, () => bag.next()));
});

test("pieces spawn centered, rounding left, and enter the field at once", () => {
  const leftmost = { I: 3, O: 4, T: 3, S: 3, Z: 3, J: 3, L: 3 };
  const seen = new Set();
  while (seen.size < 7) {
    const game = new Game();
    const cells = cellsOf(game.active);
    assert.equal(Math.min(...cells.map(([x]) => x)), leftmost[game.active.type]);
    assert.equal(Math.max(...cells.map(([, y]) => y)), 20);
    seen.add(game.active.type);
  }
});

test("walls stop sideways movement", () => {
  const game = new Game();
  setActive(game, "O");
  for (let i = 0; i < 20; i++) game.move(-1);
  assert.equal(game.active.x, 0);
  for (let i = 0; i < 20; i++) game.move(1);
  assert.equal(game.active.x, 8);
});

test("four rotations return every piece to where it started", () => {
  for (const type of PIECE_TYPES) {
    for (const direction of [1, -1]) {
      const game = new Game();
      setActive(game, type, { y: 25 });
      const before = columnsAndRows(game.active);
      for (let i = 0; i < 4; i++) game.rotate(direction);
      assert.deepEqual(columnsAndRows(game.active), before);
    }
  }
});

test("wall kicks match the published SRS tables", () => {
  // Published with y pointing up, hence the sign flip.
  const kicks = (...args) => kicksFor(...args).map(([x, y]) => [x + 0, -y + 0]);
  assert.deepEqual(kicks("T", 0, 1), [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]]);
  assert.deepEqual(kicks("T", 0, -1), [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]]);
  assert.deepEqual(kicks("I", 1, 1), [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]]);
  assert.deepEqual(kicks("I", 3, -1), [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]]);
});

test("a vertical I against the wall kicks away from it", () => {
  const game = new Game();
  setActive(game, "I", { rotation: 1, x: -2, y: 25 });
  game.rotate(1);
  assert.equal(game.active.rotation, 2);
  assert.equal(game.active.x, 0);
});

test("a hard drop locks on the ghost and scores two points per row", () => {
  const game = new Game();
  setActive(game, "O", { x: 4 });
  const ghost = cellsOf(game.ghost);
  const distance = game.ghost.y - game.active.y;
  game.hardDrop();
  assert.equal(game.score, distance * 2);
  assert.ok(ghost.every(([x, y]) => game.board.rows[y][x] === "O"));
});

test("a soft drop falls 20 times faster and scores one point per row", () => {
  const game = new Game();
  setActive(game, "O");
  game.setSoftDrop(true);
  assert.equal(game.active.y, 21);
  for (let i = 0; i < 5; i++) game.update(50.0001);
  assert.equal(game.active.y, 26);
  assert.equal(game.score, 6);
});

test("releasing or pressing soft drop never makes the piece jump", () => {
  const game = new Game();
  setActive(game, "O");
  game.update(990);
  game.setSoftDrop(true);
  game.update(1);
  assert.equal(game.active.y, 21);
});

test("gravity follows the Guideline curve", () => {
  assert.equal(gravityInterval(1), 1000);
  assert.equal(Math.round(gravityInterval(2)), 793);
  assert.equal(Math.round(gravityInterval(10)), 64);
});

test("a landed piece locks after half a second", () => {
  const game = new Game();
  setActive(game, "O", { y: FLOOR - 1 });
  game.update(499);
  assert.equal(game.board.isEmpty(), true);
  game.update(1);
  assert.equal(game.board.isEmpty(), false);
});

test("moving restarts the lock delay at most 15 times", () => {
  const game = new Game();
  setActive(game, "O", { y: FLOOR - 1 });
  for (let i = 0; i < 14; i++) {
    game.move(i % 2 ? -1 : 1);
    game.update(400);
  }
  assert.equal(game.board.isEmpty(), true);
  game.move(1);
  game.update(1);
  assert.equal(game.board.isEmpty(), false);
});

test("hold swaps once per piece", () => {
  const game = new Game();
  const first = game.active.type;
  const [second, third] = game.next;
  game.hold();
  assert.equal(game.held, first);
  assert.equal(game.active.type, second);
  game.hold();
  assert.equal(game.active.type, second);
  game.hardDrop();
  assert.equal(game.active.type, third);
  game.hold();
  assert.equal(game.active.type, first);
  assert.equal(game.held, third);
});

test("full rows are cleared and the rows above collapse", () => {
  const board = new Board();
  board.rows[FLOOR - 2][0] = "T";
  board.rows[FLOOR - 1].fill("I");
  board.rows[FLOOR][3] = "S";
  assert.deepEqual(board.clearFullRows(), [FLOOR - 1]);
  assert.equal(board.rows.length, TOTAL_ROWS);
  assert.equal(board.rows[FLOOR - 1][0], "T");
  assert.equal(board.rows[FLOOR][3], "S");
});

test("back-to-back Tetrises score 1.5 times, plus the combo", () => {
  const game = new Game();
  const well = Array(4).fill("#########.");
  for (const [label, points] of [
    ["Tetris", 800],
    ["Back-to-Back Tetris Combo ×1", 1250],
  ]) {
    stack(game, "#.........", ...well);
    setActive(game, "I", { rotation: 1, x: 7, y: FLOOR - 3 });
    const before = game.score;
    game.hardDrop();
    assert.equal(game.lastClear.label, label);
    assert.equal(game.score - before, points);
  }
  assert.equal(game.lines, 8);
});

test("a T rotated into its slot is a T-Spin Double", () => {
  const game = new Game();
  // The T hangs in the slot pointing right; one clockwise turn points it down.
  stack(game, "##.#......", "#...######", "##.#######");
  setActive(game, "T", { rotation: 1, x: 1, y: FLOOR - 2 });
  game.rotate(1);
  game.hardDrop();
  assert.equal(game.lastClear.label, "T-Spin Double");
  assert.equal(game.score, 1200);
});

test("a T dropped into the same slot without rotating is a plain Double", () => {
  const game = new Game();
  stack(game, "##.#......", "#...######", "##.#######");
  setActive(game, "T", { rotation: 2, x: 1, y: FLOOR - 2 });
  game.hardDrop();
  assert.equal(game.lastClear.label, "Double");
});

test("perfect clears earn a bonus", () => {
  const game = new Game();
  stack(game, "########..", "########..");
  setActive(game, "O", { x: 8, y: FLOOR - 1 });
  game.hardDrop();
  assert.equal(game.lastClear.label, "Double Perfect Clear");
  assert.equal(game.score, 300 + 1200);
});

test("points are multiplied by the level", () => {
  const result = { lines: 1, tSpin: "none", combo: 0, backToBackReady: true, perfectClear: false };
  assert.equal(scoreLock({ ...result, level: 3 }).points, 300);
});

test("the level rises every ten lines", () => {
  const game = new Game();
  game.lines = 9;
  assert.equal(game.level, 1);
  game.lines = 10;
  assert.equal(game.level, 2);
});

test("the game ends when the spawn is blocked", () => {
  const game = new Game();
  for (let y = 18; y <= FLOOR; y++) game.board.rows[y].fill("J", 0, 9);
  game.hold();
  assert.equal(game.phase, "over");
  const { active } = game;
  game.move(1);
  game.hardDrop();
  assert.equal(game.active, active);
});

test("the game ends when a piece locks above the visible field", () => {
  const game = new Game();
  for (let y = 20; y <= FLOOR; y++) game.board.rows[y].fill("J", 0, 9);
  setActive(game, "O", { x: 0, y: 18 });
  game.hardDrop();
  assert.equal(game.phase, "over");
});

test("nothing moves while paused", () => {
  const game = new Game();
  const { active } = game;
  game.togglePause();
  game.update(5000);
  game.move(1);
  game.setSoftDrop(true);
  assert.equal(game.active, active);
  game.togglePause();
  game.update(50);
  assert.equal(game.active.y, active.y + 1);
});
