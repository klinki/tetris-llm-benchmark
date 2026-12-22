import assert from "node:assert/strict";
import { test } from "node:test";
import { AutoShift } from "../dist/autoShift.js";

function recorder() {
  const shifts = [];
  return { shifts, autoShift: new AutoShift((direction) => shifts.push(direction)) };
}

test("a held key shifts once, then repeats after the delay", () => {
  const { shifts, autoShift } = recorder();
  autoShift.press(1);
  autoShift.update(166);
  assert.deepEqual(shifts, [1]);
  autoShift.update(1);
  assert.deepEqual(shifts, [1, 1]);
  autoShift.update(66);
  assert.deepEqual(shifts, [1, 1, 1, 1]);
  autoShift.release(1);
  autoShift.update(1000);
  assert.equal(shifts.length, 4);
});

test("the most recent key wins and releasing it returns to the other", () => {
  const { shifts, autoShift } = recorder();
  autoShift.press(-1);
  autoShift.press(1);
  autoShift.update(167);
  assert.deepEqual(shifts, [-1, 1, 1]);
  autoShift.release(1);
  autoShift.update(167);
  assert.deepEqual(shifts, [-1, 1, 1, -1]);
});
