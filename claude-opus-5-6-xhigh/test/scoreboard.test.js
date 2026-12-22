import assert from "node:assert/strict";
import { test } from "node:test";
import { Scoreboard } from "../dist/scoreboard.js";

/** Points for one lock on a fresh scoreboard. */
function pointsFor(lines, tSpin = "none", perfectClear = false) {
  const scoreboard = new Scoreboard();
  scoreboard.addLock(lines, tSpin, perfectClear);
  return scoreboard.score;
}

test("line clears and T-spins score Guideline points", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((n) => pointsFor(n)), [0, 100, 300, 500, 800]);
  assert.deepEqual([0, 1, 2].map((n) => pointsFor(n, "mini")), [100, 200, 400]);
  assert.deepEqual([0, 1, 2, 3].map((n) => pointsFor(n, "full")), [400, 800, 1200, 1600]);
});

test("perfect clears add their bonus to the line clear", () => {
  assert.deepEqual([1, 2, 3, 4].map((n) => pointsFor(n, "none", true)), [900, 1500, 2300, 2800]);
});

test("points are multiplied by the level before the clear", () => {
  const scoreboard = new Scoreboard();
  scoreboard.lines = 9;
  scoreboard.addLock(1, "none", false);
  assert.equal(scoreboard.score, 100);
  assert.equal(scoreboard.level, 2);
  scoreboard.addLock(0, "none", false);
  scoreboard.addLock(1, "none", false);
  assert.equal(scoreboard.score, 100 + 200);
});

test("back-to-back survives locks without a clear and T-spins without lines", () => {
  const scoreboard = new Scoreboard();
  scoreboard.addLock(4, "none", false);
  scoreboard.addLock(0, "none", false);
  scoreboard.addLock(0, "full", false);
  scoreboard.addLock(2, "full", false);
  assert.equal(scoreboard.score, 800 + 400 + 1800);
  assert.deepEqual(scoreboard.lastAward.labels, ["Back-to-Back", "T-Spin Double"]);
});

test("an ordinary clear breaks back-to-back", () => {
  const scoreboard = new Scoreboard();
  for (const lines of [4, 0, 1, 0, 4]) scoreboard.addLock(lines, "none", false);
  assert.equal(scoreboard.score, 800 + 100 + 800);
});

test("a back-to-back Tetris perfect clear has its own bonus", () => {
  const scoreboard = new Scoreboard();
  for (const lines of [4, 0]) scoreboard.addLock(lines, "none", false);
  scoreboard.addLock(4, "none", true);
  assert.equal(scoreboard.score, 800 + 1200 + 3200);
});

test("consecutive clears build a combo", () => {
  const scoreboard = new Scoreboard();
  for (const lines of [1, 1, 1, 0, 1]) scoreboard.addLock(lines, "none", false);
  assert.equal(scoreboard.score, 100 + 150 + 200 + 100);
});
