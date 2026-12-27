import { check, equal } from "./assert.js";
import { LINES_PER_LEVEL, LOCK_DELAY, MAX_LOCK_RESETS, gravityInterval, levelFor, scoreLock } from "../game/rules.js";

export function testRules(): void {
  // Levels: a fixed goal of ten lines each, up to level 15.
  equal(levelFor(0), 1, "the game starts at level 1");
  equal(levelFor(9), 1, "nine lines are still level 1");
  equal(levelFor(10), 2, "ten lines reach level 2");
  equal(levelFor(149), 15, "150 lines reach level 15");
  equal(levelFor(500), 15, "level 15 is the last level");
  equal(LINES_PER_LEVEL, 10, "the fixed goal is ten lines");

  // Gravity: the Tetris Worlds curve, in seconds per row.
  equal(gravityInterval(1), 1, "one second per row at level 1");
  check(Math.abs(gravityInterval(2) - 0.793) < 0.001, "0.793 seconds per row at level 2");
  check(gravityInterval(15) < 0.0075 && gravityInterval(15) > 0.0065, "level 15 is well over 100 rows per second");
  check(gravityInterval(15) < gravityInterval(10) && gravityInterval(10) < gravityInterval(5), "gravity speeds up with the level");

  // The Guideline scoring table.
  equal(scoreLock(1, "none", 0, false, 1), 100, "single");
  equal(scoreLock(2, "none", 0, false, 1), 300, "double");
  equal(scoreLock(3, "none", 0, false, 1), 500, "triple");
  equal(scoreLock(4, "none", 0, false, 1), 800, "Tetris");
  equal(scoreLock(4, "none", 0, true, 1), 1200, "back-to-back Tetris");
  equal(scoreLock(2, "none", 0, true, 1), 300, "a double gets no back-to-back bonus");
  equal(scoreLock(0, "full", 0, false, 1), 400, "T-spin");
  equal(scoreLock(1, "full", 0, false, 1), 800, "T-spin single");
  equal(scoreLock(2, "full", 0, false, 1), 1200, "T-spin double");
  equal(scoreLock(3, "full", 0, false, 1), 1600, "T-spin triple");
  equal(scoreLock(2, "full", 0, true, 1), 1800, "back-to-back T-spin double");
  equal(scoreLock(0, "mini", 0, false, 1), 100, "mini T-spin");
  equal(scoreLock(1, "mini", 0, false, 1), 200, "mini T-spin single");
  equal(scoreLock(2, "mini", 0, false, 1), 400, "mini T-spin double");
  equal(scoreLock(1, "none", 1, false, 1), 150, "the second clear in a combo scores an extra 50");
  equal(scoreLock(4, "none", 3, false, 3), 800 * 3 + 150 * 3, "the level multiplies clears and combos");
  equal(scoreLock(0, "none", 0, false, 1), 0, "a plain lock scores nothing");

  equal(LOCK_DELAY, 0.5, "half a second of lock delay");
  equal(MAX_LOCK_RESETS, 15, "fifteen moves or rotations may restart the lock delay");
}
