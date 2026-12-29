import assert from 'node:assert/strict';
import { Board } from '../dist/board.js';
import { TetrisGame, gravityMs } from '../dist/game.js';
import { createPiece, PIECE_TYPES } from '../dist/pieces.js';
import { BagRandomizer, seededRandom } from '../dist/randomizer.js';

let passed = 0;
let failed = 0;

function test(name, run) {
  try {
    run();
    passed += 1;
    console.log(`✓ ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`✗ ${name}`);
    console.error(error);
  }
}

function newGame() {
  const events = [];
  const game = new TetrisGame({ random: seededRandom(12345), onEvent: (event) => events.push(event) });
  game.start();
  return { game, events };
}

function fillRow(board, row, except = [], type = 'J') {
  for (let x = 0; x < board.width; x += 1) {
    if (!except.includes(x)) board.cells[row][x] = type;
  }
}

function prepareTetris(game) {
  game.board.cells[15][0] = 'J';
  for (let y = 16; y < 20; y += 1) fillRow(game.board, y, [9]);
  game.active = { type: 'I', rotation: 1, x: 7, y: -1 };
}

test('7-bag randomizer emits every piece once per bag', () => {
  const randomizer = new BagRandomizer(seededRandom(7));
  const expected = [...PIECE_TYPES].sort();
  for (let bag = 0; bag < 10; bag += 1) {
    const pieces = Array.from({ length: 7 }, () => randomizer.next());
    assert.deepEqual([...pieces].sort(), expected);
  }
});

test('seeded randomizer produces reproducible sequences', () => {
  const first = new BagRandomizer(seededRandom(99));
  const second = new BagRandomizer(seededRandom(99));
  assert.deepEqual(
    Array.from({ length: 28 }, () => first.next()),
    Array.from({ length: 28 }, () => second.next()),
  );
});

test('board clears multiple full rows without changing its height', () => {
  const board = new Board();
  board.cells[17][0] = 'T';
  fillRow(board, 18);
  fillRow(board, 19);
  assert.equal(board.clearLines(2), 2);
  assert.equal(board.cells.length, 20);
  assert.equal(board.cells[19][0], 'T');
  assert.ok(board.cells[0].every((cell) => cell === null));
  assert.ok(board.cells[1].every((cell) => cell === null));
});

test('I piece uses the SRS wall kick against the left wall', () => {
  const { game } = newGame();
  game.active = { type: 'I', rotation: 1, x: -2, y: 5 };
  assert.equal(game.rotate(1), true);
  assert.deepEqual(
    { rotation: game.active.rotation, x: game.active.x },
    { rotation: 2, x: 0 },
  );
});

test('J/L/S/T/Z pieces use their SRS kick table', () => {
  const { game } = newGame();
  game.active = { type: 'T', rotation: 1, x: -1, y: 5 };
  assert.equal(game.rotate(-1), true);
  assert.deepEqual(
    { rotation: game.active.rotation, x: game.active.x },
    { rotation: 0, x: 0 },
  );
});

test('hold swaps pieces and is limited to once per turn', () => {
  const { game } = newGame();
  const firstType = game.active?.type;
  assert.ok(firstType);
  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, firstType);
  assert.equal(game.canHold, false);
  assert.equal(game.holdPiece(), false);

  game.hardDrop();
  assert.equal(game.canHold, true);
  const secondType = game.active?.type;
  assert.equal(game.holdPiece(), true);
  assert.equal(game.active?.type, firstType);
  assert.equal(game.hold, secondType);
});

test('ghost piece and hard drop land at the correct position', () => {
  const { game } = newGame();
  game.active = createPiece('O');
  assert.deepEqual(game.getGhostPiece(), { type: 'O', rotation: 0, x: 4, y: 18 });
  assert.equal(game.hardDrop(), true);
  assert.equal(game.score, 38);
  assert.equal(game.board.cells[19][4], 'O');
  assert.equal(game.board.cells[19][5], 'O');
  assert.equal(game.board.cells[18][4], 'O');
});

test('soft drop moves one row and awards one point', () => {
  const { game } = newGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 0 };
  assert.equal(game.softDropStep(), true);
  assert.equal(game.active.y, 1);
  assert.equal(game.score, 1);
});

test('line clears use Guideline scoring and preserve board height', () => {
  const { game, events } = newGame();
  fillRow(game.board, 19, [3, 4, 5, 6]);
  game.board.cells[18][0] = 'T';
  game.active = { type: 'I', rotation: 0, x: 3, y: -1 };

  game.hardDrop();
  assert.equal(game.lines, 1);
  assert.equal(game.score, 138);
  assert.equal(game.board.cells.length, 20);
  assert.equal(game.board.cells[19][0], 'T');
  const clear = events.find((event) => event.type === 'clear');
  assert.ok(clear && clear.type === 'clear');
  assert.equal(clear.result.points, 100);
  assert.equal(clear.result.perfectClear, false);
});

test('perfect clear bonus is awarded', () => {
  const { game, events } = newGame();
  fillRow(game.board, 19, [3, 4, 5, 6]);
  game.active = { type: 'I', rotation: 0, x: 3, y: -1 };

  game.hardDrop();
  assert.equal(game.score, 938);
  assert.equal(game.board.isEmpty(), true);
  const clear = events.find((event) => event.type === 'clear');
  assert.ok(clear && clear.type === 'clear');
  assert.equal(clear.result.perfectClear, true);
  assert.equal(clear.result.points, 900);
});

test('back-to-back Tetrises and combos increase the score', () => {
  const { game, events } = newGame();
  prepareTetris(game);
  game.hardDrop();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 834);

  prepareTetris(game);
  game.hardDrop();
  assert.equal(game.lines, 8);
  assert.equal(game.score, 2118);
  const clears = events.filter((event) => event.type === 'clear');
  assert.equal(clears.length, 2);
  const second = clears[1];
  assert.ok(second && second.type === 'clear');
  assert.equal(second.result.backToBack, true);
  assert.equal(second.result.combo, 1);
  assert.equal(second.result.points, 1250);
});

test('a rotated T piece can score a mini T-spin', () => {
  const { game, events } = newGame();
  fillRow(game.board, 19, [3, 4, 5]);
  game.board.cells[18][3] = 'J';
  game.board.cells[18][6] = 'J';
  game.active = { type: 'T', rotation: 3, x: 4, y: 17 };

  assert.equal(game.rotate(1), true);
  assert.deepEqual(
    { rotation: game.active.rotation, x: game.active.x, y: game.active.y },
    { rotation: 0, x: 3, y: 18 },
  );
  game.lockPiece();
  const clear = events.find((event) => event.type === 'clear');
  assert.ok(clear && clear.type === 'clear');
  assert.equal(clear.result.tspin, 'mini');
  assert.equal(clear.result.points, 100);
});

test('a rotated T piece scores a no-line mini T-spin', () => {
  const { game } = newGame();
  game.board.cells[18][3] = 'J';
  game.board.cells[18][6] = 'J';
  game.active = { type: 'T', rotation: 3, x: 4, y: 17 };

  assert.equal(game.rotate(1), true);
  game.lockPiece();
  assert.equal(game.lines, 0);
  assert.equal(game.score, 100);
});

test('lock delay gives the player 500 ms before locking', () => {
  const { game } = newGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  const active = game.active;
  game.update(499);
  assert.equal(game.active, active);
  game.update(1);
  assert.notEqual(game.active, active);
  assert.equal(game.status, 'playing');
});

test('lock delay resets are capped', () => {
  const { game } = newGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.update(400);
  for (let index = 0; index < 20; index += 1) {
    game.move(index % 2 === 0 ? -1 : 1);
  }
  assert.equal(game.lockResets, 15);
  assert.equal(game.lockTimer, 0);
  game.update(500);
  assert.equal(game.lockResets, 0);
});

test('pause freezes gravity and lock delay', () => {
  const { game } = newGame();
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.pause();
  game.update(5000);
  assert.equal(game.status, 'paused');
  assert.deepEqual(game.active, { type: 'O', rotation: 0, x: 4, y: 18 });
  game.resume();
  game.update(500);
  assert.equal(game.status, 'playing');
  assert.notEqual(game.active?.type, undefined);
});

test('a blocked spawn ends the game', () => {
  const { game } = newGame();
  fillRow(game.board, 0, [0]);
  game.active = { type: 'O', rotation: 0, x: 4, y: 18 };
  game.lockPiece();
  assert.equal(game.status, 'gameover');
  assert.equal(game.active, null);
});

test('gravity follows the Guideline level table', () => {
  assert.equal(gravityMs(1), 1000);
  assert.equal(gravityMs(2), 793);
  assert.equal(gravityMs(15), 7);
  assert.equal(gravityMs(99), 7);
});

if (failed > 0) {
  console.error(`\n${failed} test(s) failed, ${passed} passed.`);
  process.exit(1);
}
console.log(`\n${passed} tests passed.`);
