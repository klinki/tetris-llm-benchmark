import { passedChecks } from "./assert.js";
import { testBoard } from "./board.test.js";
import { testGame } from "./game.test.js";
import { testPieces } from "./pieces.test.js";
import { testRandomizer } from "./randomizer.test.js";
import { testRules } from "./rules.test.js";

const suites: ReadonlyArray<readonly [name: string, run: () => void]> = [
  ["pieces", testPieces],
  ["randomizer", testRandomizer],
  ["board", testBoard],
  ["rules", testRules],
  ["game", testGame],
];

let failed = false;
for (const [name, run] of suites) {
  try {
    run();
    console.log(`ok    ${name}`);
  } catch (error) {
    failed = true;
    console.log(`FAIL  ${name}`);
    console.log(`      ${error instanceof Error ? error.message : error}`);
  }
}

if (failed) throw new Error("Smoke tests failed.");
console.log(`${passedChecks()} checks passed`);
