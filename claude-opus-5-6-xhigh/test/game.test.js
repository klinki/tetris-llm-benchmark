import assert from "node:assert/strict";
import { test } from "node:test";
import { Game, gravityMs } from "../dist/game.js";
import { pieceCells } from "../dist/pieces.js";
import { newGame, run, setPiece, setRows } from "./helpers.js";

const countBlocks = (game) => game.board.rows.flat().filter(Boolean).length;

test("a new piece drops one row immediately", () => {
  const game = new Game();
  assert.equal(Math.min(...pieceCells(game.piece).map(([, y]) => y)), 19);
});

test("gravity follows the Guideline speed curve", () => {
  assert.equal(gravityMs(1), 1000);
  assert.equal(Math.round(gravityMs(2)), 793);
  assert.equal(Math.round(gravityMs(10)), 64);
  assert.equal(gravityMs(50), gravityMs(20));

  const game = newGame();
  const { y } = game.piece;
  run(game, 990);
  assert.equal(game.piece.y, y);
  run(game, 20);
  assert.equal(game.piece.y, y - 1);
});

test("soft drop is 20 times faster and scores one point per row", () => {
  const game = newGame();
  const { y } = game.piece;
  run(game, 900);
  game.softDropping = true;
  run(game, 210);
  const rows = y - game.piece.y;
  assert.ok(rows === 4 || rows === 5, `fell ${rows} rows`);
  assert.equal(game.scoreboard.score, rows);
});

test("hard drop locks at the ghost position and scores two points per row", () => {
  const game = newGame("O");
  const landing = pieceCells(game.ghost());
  game.hardDrop();
  assert.ok(landing.every(([x, y]) => game.board.rows[y][x] === "O"));
  assert.equal(game.scoreboard.score, 2 * 19);
});

test("walls stop movement and kick rotations", () => {
  const game = newGame("I");
  game.rotate(1);
  for (let i = 0; i < 10; i++) game.move(-1);
  assert.equal(Math.min(...pieceCells(game.piece).map(([x]) => x)), 0);
  game.rotate(1);
  assert.equal(game.piece.rotation, 2);
  assert.equal(Math.min(...pieceCells(game.piece).map(([x]) => x)), 0);
});

test("a landed piece locks after half a second", () => {
  const game = newGame("O");
  setPiece(game, "O", { y: 0 });
  run(game, 490);
  assert.equal(countBlocks(game), 0);
  run(game, 10);
  assert.equal(countBlocks(game), 4);
});

test("moving a landed piece postpones the lock at most 15 times", () => {
  const game = newGame("O");
  setPiece(game, "O", { y: 0 });
  for (let i = 0; i < 14; i++) {
    run(game, 400);
    game.move(i % 2 ? 1 : -1);
  }
  run(game, 400);
  assert.equal(countBlocks(game), 0);
  game.move(1);
  run(game, 10);
  assert.equal(countBlocks(game), 4);
});

test("reaching a lower row restores the lock resets", () => {
  const game = newGame("O");
  setRows(game, "....XX....");
  setPiece(game, "O", { x: 5, y: 1 });
  for (let i = 0; i < 14; i++) {
    run(game, 10);
    game.move(i % 2 ? 1 : -1);
  }
  game.move(1);
  run(game, 1010);
  assert.equal(game.piece.y, 0);
  run(game, 10);
  game.move(1);
  run(game, 490);
  assert.equal(countBlocks(game), 2);
});

test("full rows are cleared and the rows above move down", () => {
  const game = newGame("I");
  setRows(game, "X.........", "XXX....XXX");
  setPiece(game, "I", { y: 0 });
  game.hardDrop();
  assert.equal(game.scoreboard.lines, 1);
  assert.deepEqual(game.board.rows[0], ["J", ...Array(9).fill(null)]);
  assert.equal(game.board.rows.length, 40);
});

test("clearing the whole board is a perfect clear", () => {
  const game = newGame("I");
  setRows(game, "XXX....XXX");
  game.hardDrop();
  assert.deepEqual(game.scoreboard.lastAward.labels, ["Single", "Perfect Clear"]);
});

test("rotating into a slot is a T-spin double", () => {
  const game = newGame("T");
  setRows(game, "XX........", "X...XXXXXX", "XX.XXXXXXX");
  setPiece(game, "T", { x: 1, y: 0, rotation: 3 });
  game.rotate(-1);
  game.hardDrop();
  assert.deepEqual(game.scoreboard.lastAward, { labels: ["T-Spin Double"], points: 1200 });
});

test("dropping a T piece into a slot without rotating is not a T-spin", () => {
  const game = newGame("T");
  setRows(game, "X...XXXXXX", "XX.XXXXXXX");
  setPiece(game, "T", { x: 1, y: 5, rotation: 2 });
  game.hardDrop();
  assert.equal(game.scoreboard.lastAward.labels[0], "Double");
});

test("kicking into a slot with an open front corner is a mini T-spin", () => {
  const game = newGame("T");
  setRows(game, "X..X......", "...XXXXXXX");
  setPiece(game, "T", { x: 1, y: 0, rotation: 3 });
  game.rotate(1);
  game.hardDrop();
  assert.deepEqual(game.scoreboard.lastAward, { labels: ["T-Spin Mini Single"], points: 200 });
});

test("hold swaps pieces once per locked piece", () => {
  const game = newGame("T");
  const [next] = game.queue.peek(1);
  game.hold();
  assert.equal(game.held, "T");
  assert.equal(game.piece.type, next);

  game.hold();
  assert.equal(game.held, "T");

  game.hardDrop();
  game.piece = { ...game.piece, rotation: 1 };
  game.hold();
  assert.equal(game.piece.type, "T");
  assert.equal(game.piece.rotation, 0);
});

test("a blocked spawn ends the game and only then can it restart", () => {
  const game = newGame("O");
  game.hardDrop();
  const blocks = countBlocks(game);
  game.restart();
  assert.equal(countBlocks(game), blocks);

  while (game.phase === "playing") game.hardDrop();
  assert.equal(game.phase, "gameOver");
  const { piece } = game;
  game.move(1);
  game.hardDrop();
  assert.equal(game.piece, piece);

  game.restart();
  assert.equal(game.phase, "playing");
  assert.equal(countBlocks(game), 0);
  assert.equal(game.scoreboard.score, 0);
});

test("locking entirely above the visible rows ends the game", () => {
  const game = newGame("O");
  setRows(game, ...Array(20).fill("....XX...."));
  setPiece(game, "O", { y: 20 });
  game.hardDrop();
  assert.equal(game.phase, "gameOver");
  assert.equal(game.board.rows[20][4], "O");
});

test("a paused game ignores time and input", () => {
  const game = newGame();
  const { piece } = game;
  game.togglePause();
  run(game, 5000);
  game.move(1);
  game.rotate(1);
  game.hold();
  game.hardDrop();
  assert.equal(game.piece, piece);
  game.togglePause();
  game.move(1);
  assert.equal(game.piece.x, piece.x + 1);
});

test("random play never corrupts the board", () => {
  const game = new Game();
  const actions = [
    () => game.move(-1),
    () => game.move(1),
    () => game.rotate(1),
    () => game.rotate(-1),
    () => game.hold(),
    () => game.hardDrop(),
    () => (game.softDropping = !game.softDropping),
  ];
  for (let i = 0; i < 50_000; i++) {
    actions[Math.floor(Math.random() * actions.length)]();
    game.update(16);
    assert.equal(game.board.rows.length, 40);
    assert.ok(game.board.rows.every((row) => row.length === 10 && row.includes(null)));
    if (game.phase === "playing") assert.ok(game.board.fits(game.piece));
    game.restart();
  }
});
