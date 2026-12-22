import assert from "node:assert/strict";
import { test } from "node:test";
import { Board, COLS, ROWS } from "../dist/board.js";
import { Game, gravityMs } from "../dist/game.js";
import { PIECE_TYPES, SHAPES, rotationCandidates } from "../dist/pieces.js";
import { PieceQueue } from "../dist/queue.js";
import { Scoring } from "../dist/scoring.js";

const FLOOR = ROWS - 1;

/** A game whose active piece is replaced by the given one. */
function gameWith(type, overrides = {}) {
  const game = new Game();
  game.active = { type, rotation: 0, x: 3, y: 19, ...overrides };
  return game;
}

/** Fills the bottom rows from strings; anything but "." is a block. */
function fillBottom(game, ...rows) {
  rows.forEach((row, i) => {
    game.board.rows[ROWS - rows.length + i] = [...row].map((c) => (c === "." ? null : "J"));
  });
}

test("every bag contains all seven pieces", () => {
  const queue = new PieceQueue(Math.random, 5);
  for (let bag = 0; bag < 20; bag++) {
    const drawn = Array.from({ length: 7 }, () => queue.next());
    assert.deepEqual(drawn.sort(), [...PIECE_TYPES].sort());
  }
});

test("preview matches the pieces that follow", () => {
  const game = new Game();
  const [first] = game.next;
  assert.equal(game.next.length, 5);
  game.hardDrop();
  assert.equal(game.active.type, first);
});

test("pieces spawn centered and enter the visible field", () => {
  for (let i = 0; i < 20; i++) {
    const { active } = new Game();
    const cells = SHAPES[active.type][0];
    const xs = cells.map(([x]) => x + active.x);
    const width = Math.max(...xs) - Math.min(...xs) + 1;
    assert.equal(Math.min(...xs), Math.floor((COLS - width) / 2));
    assert.equal(Math.max(...cells.map(([, y]) => y + active.y)), 20);
  }
});

test("walls stop movement", () => {
  const game = gameWith("O");
  for (let i = 0; i < 20; i++) game.move(-1);
  assert.equal(game.active.x, 0);
  for (let i = 0; i < 20; i++) game.move(1);
  assert.equal(game.active.x, COLS - 2);
});

test("four rotations return to the start", () => {
  for (const type of PIECE_TYPES) {
    for (const spin of [1, -1]) {
      const game = gameWith(type);
      const start = game.active;
      for (let i = 0; i < 4; i++) game.rotate(spin);
      assert.deepEqual(game.active, start);
    }
  }
});

test("every kick is undone by the opposite rotation's kick", () => {
  for (const type of PIECE_TYPES) {
    for (const rotation of [0, 1, 2, 3]) {
      const from = { type, rotation, x: 0, y: 0 };
      rotationCandidates(from, 1).forEach((to, kick) => {
        assert.deepEqual(rotationCandidates(to, -1)[kick], from);
      });
    }
  }
});

test("a vertical I kicks off the wall", () => {
  const game = gameWith("I", { rotation: 1, x: -2, y: 25 });
  game.rotate(1);
  assert.deepEqual(game.active, { type: "I", rotation: 2, x: 0, y: 25 });
});

test("gravity follows the Guideline curve", () => {
  assert.equal(gravityMs(1), 1000);
  assert.equal(Math.round(gravityMs(2)), 793);
  const game = new Game();
  const { y } = game.active;
  game.update(999);
  assert.equal(game.active.y, y);
  game.update(1);
  assert.equal(game.active.y, y + 1);
});

test("soft drop is 20 times faster and scores one point per row", () => {
  const game = new Game();
  const { y } = game.active;
  game.softDropping = true;
  game.update(150);
  assert.equal(game.active.y, y + 3);
  assert.equal(game.scoring.score, 3);
});

test("starting a soft drop does not make the piece jump", () => {
  const game = new Game();
  const { y } = game.active;
  game.update(900);
  game.softDropping = true;
  game.update(10);
  assert.equal(game.active.y, y + 1);
});

test("hard drop lands on the ghost and scores two points per row", () => {
  const game = gameWith("O");
  const distance = game.ghost.y - game.active.y;
  game.hardDrop();
  assert.equal(game.scoring.score, distance * 2);
  assert.equal(game.board.rows[FLOOR][3], "O");
});

test("a landed piece locks after half a second", () => {
  const game = gameWith("O", { y: FLOOR - 1 });
  game.update(499);
  assert.equal(game.board.rows[FLOOR][3], null);
  game.update(1);
  assert.equal(game.board.rows[FLOOR][3], "O");
});

test("moving postpones the lock at most 15 times", () => {
  const game = gameWith("O", { y: FLOOR - 2 });
  game.update(1000); // fall onto the floor
  for (let i = 0; i < 14; i++) {
    game.move(i % 2 ? -1 : 1);
    game.update(400);
  }
  assert.ok(game.board.isEmpty());
  game.move(1);
  game.update(1);
  assert.ok(!game.board.isEmpty());
});

test("hold swaps once per piece", () => {
  const game = new Game();
  const first = game.active.type;
  const [second] = game.next;
  game.hold();
  assert.equal(game.held, first);
  assert.equal(game.active.type, second);
  game.hold();
  assert.equal(game.held, first);
  game.hardDrop();
  game.hold();
  assert.equal(game.active.type, first);
});

test("full rows are removed and rows above move down", () => {
  const board = new Board();
  board.rows[FLOOR].fill("I");
  board.rows[FLOOR - 1][0] = "T";
  assert.equal(board.clearLines(), 1);
  assert.equal(board.rows.length, ROWS);
  assert.equal(board.rows[FLOOR][0], "T");
});

test("a T-spin double is recognized", () => {
  const game = gameWith("T", { rotation: 1, x: 3, y: FLOOR - 2 });
  fillBottom(game, "###.......", "###...####", "####.#####");
  game.board.rows[FLOOR - 2][5] = "J"; // overhang
  game.rotate(1);
  game.hardDrop();
  assert.equal(game.lastClear.label, "T-Spin Double");
  assert.equal(game.scoring.score, 1200);
});

test("a T that was not rotated last is no T-spin", () => {
  const game = gameWith("T", { rotation: 2, x: 3, y: FLOOR - 2 });
  fillBottom(game, "###..#....", "###...####", "####.#####");
  game.hardDrop();
  assert.equal(game.lastClear.label, "Double");
});

test("Tetris, back-to-back, combo and perfect clear scoring", () => {
  const scoring = new Scoring();
  assert.equal(scoring.addLock(4, "none", false).points, 800);
  assert.equal(scoring.addLock(4, "none", false).points, 1200 + 50);
  assert.equal(scoring.addLock(0, "full", false).points, 400);
  assert.equal(scoring.addLock(4, "none", true).points, 1200 + 3200);
  assert.equal(scoring.level, 2);
  assert.equal(scoring.addLock(1, "none", false).points, (100 + 50) * 2);
  assert.equal(scoring.backToBack, false);
});

test("a blocked spawn ends the game", () => {
  const game = new Game();
  for (let i = 0; i < 100 && !game.over; i++) game.hardDrop();
  assert.ok(game.over);
  const { active } = game;
  game.move(1);
  game.hold();
  game.update(10_000);
  assert.equal(game.active, active);
});

test("locking entirely above the visible field ends the game", () => {
  const game = gameWith("O", { x: 0, y: 18 });
  for (let y = 20; y < ROWS; y++) game.board.rows[y][0] = "J";
  game.hardDrop();
  assert.ok(game.over);
});

test("random play keeps the state consistent", () => {
  for (let round = 0; round < 50; round++) {
    const game = new Game();
    for (let step = 0; step < 3000 && !game.over; step++) {
      const commands = [
        () => game.move(-1),
        () => game.move(1),
        () => game.rotate(1),
        () => game.rotate(-1),
        () => game.hold(),
        () => game.update(100),
        () => game.hardDrop(),
      ];
      commands[Math.floor(Math.random() * commands.length)]();
      assert.equal(game.board.rows.length, ROWS);
      if (!game.over) assert.ok(game.board.fits(game.active));
    }
  }
});
