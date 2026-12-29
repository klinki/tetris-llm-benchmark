import { COLS, KINDS, LOCK_DELAY, ROWS, SHAPES_ROTATIONS, TetrisGame, type PieceKind } from '../src/engine.js';

function assertEqual(actual: unknown, expected: unknown, message?: string): void {
  if (!Object.is(actual, expected)) {
    throw new Error(message || `Expected ${String(expected)}, got ${String(actual)}`);
  }
}
function deepEqual(actual: unknown, expected: unknown): void {
  assertEqual(JSON.stringify(actual), JSON.stringify(expected));
}

function emptyGame(): TetrisGame {
  return new TetrisGame(() => 0.5);
}

function put(game: TetrisGame, kind: PieceKind, x: number, y: number, rotation = 0): void {
  game.active = { kind, x, y, rotation };
}

function row(game: TetrisGame, y: number, missing: number[] = []): void {
  game.board[y] = Array.from({ length: COLS }, (_, x) => missing.includes(x) ? null : 'J');
}

const tests: [string, () => void][] = [
  ['starts with a 10×20 board and a five-piece preview', () => {
    const game = emptyGame();
    assertEqual(game.board.length, ROWS);
    assertEqual(game.board.every((r) => r.length === COLS && r.every((c) => c === null)), true);
    assertEqual(Boolean(game.active), true);
    assertEqual(game.queue.length, 5);
    assertEqual(game.score, 0);
    assertEqual(game.level, 1);
  }],
  ['each seven-bag contains all seven unique pieces', () => {
    const game = emptyGame();
    const seen: PieceKind[] = [];
    for (let i = 0; i < 7; i++) {
      seen.push(game.active!.kind);
      game.hardDrop();
    }
    deepEqual([...seen].sort(), [...KINDS].sort());
  }],
  ['moves horizontally without leaving the board', () => {
    const game = emptyGame();
    put(game, 'O', 0, 5);
    assertEqual(game.move(-1, 0), false);
    assertEqual(game.move(1, 0), true);
    assertEqual(game.active!.x, 1);
    put(game, 'O', 8, 5);
    assertEqual(game.move(1, 0), false);
  }],
  ['gravity drops one cell per interval', () => {
    const game = emptyGame();
    put(game, 'O', 4, 0);
    const y = game.active!.y;
    game.update(game.gravity * 1000 - 1);
    assertEqual(game.active!.y, y);
    game.update(1);
    assertEqual(game.active!.y, y + 1);
  }],
  ['lock delay and movement reset limit work', () => {
    const game = emptyGame();
    put(game, 'O', 4, ROWS - 2);
    game.update(LOCK_DELAY - 1);
    assertEqual(Boolean(game.active), true);
    game.move(1, 0);
    game.update(LOCK_DELAY - 1);
    assertEqual(Boolean(game.active), true);
    game.update(1);
    assertEqual(game.pieces, 1);
    assertEqual(Boolean(game.active), true);
  }],
  ['hard drop lands the piece and awards two points per cell', () => {
    const game = emptyGame();
    put(game, 'O', 4, 0);
    game.hardDrop();
    assertEqual(game.score, (ROWS - 2) * 2);
    assertEqual(game.board[ROWS - 1]![4], 'O');
    assertEqual(game.board[ROWS - 2]![4], 'O');
    assertEqual(game.pieces, 1);
  }],
  ['clears a full row and awards Guideline single points', () => {
    const game = emptyGame();
    row(game, ROWS - 1, [3, 4]);
    put(game, 'I', 3, ROWS - 2); // horizontal I occupies row 19
    game.hardDrop();
    assertEqual(game.lines, 1);
    assertEqual(game.score, 100);
    assertEqual(game.board[ROWS - 1]!.every((cell) => cell === null), true);
    assertEqual(game.board[ROWS - 1]!.length, COLS);
  }],
  ['clears four rows with a tetris', () => {
    const game = emptyGame();
    for (let y = ROWS - 4; y < ROWS; y++) row(game, y, [4]);
    put(game, 'I', 2, ROWS - 4, 1);
    game.hardDrop();
    assertEqual(game.lines, 4);
    assertEqual(game.score, 800);
    assertEqual(game.board.every((r) => r.every((c) => c === null)), true);
  }],
  ['hold stores a piece and cannot be used twice per turn', () => {
    const game = emptyGame();
    const first = game.active!.kind;
    game.hold();
    assertEqual(game.held, first);
    const second = game.active!.kind;
    game.hold();
    assertEqual(game.active!.kind, second);
    game.hardDrop();
    game.hold();
    assertEqual(game.active!.kind, first);
  }],
  ['SRS I wall kick rotates away from the left wall', () => {
    const game = emptyGame();
    put(game, 'I', -2, 5, 1);
    assertEqual(game.collides(game.active!), false);
    assertEqual(game.rotate(1), true);
    assertEqual(game.active!.rotation, 2);
    assertEqual(game.collides(game.active!), false);
    assertEqual(game.active!.x, 0);
  }],
  ['all four SRS rotations round-trip for every piece', () => {
    for (const kind of KINDS) {
      const game = emptyGame();
      put(game, kind, 4, 5);
      for (let i = 0; i < 4; i++) assertEqual(game.rotate(1), true, `${kind} rotation ${i}`);
      assertEqual(game.active!.rotation, 0);
    }
  }],
  ['ghost piece predicts the hard-drop landing row', () => {
    const game = emptyGame();
    put(game, 'O', 4, 0);
    assertEqual(game.ghostY(), ROWS - 2);
    game.hardDrop();
    assertEqual(game.board[ROWS - 1]![4], 'O');
    game.board.forEach((row) => row.fill(null));
    put(game, 'O', 4, 0);
    assertEqual(game.ghostY(), ROWS - 2);
  }],
  ['top-out occurs when the spawn area is blocked', () => {
    const game = emptyGame();
    row(game, 0);
    row(game, 1);
    game.hold();
    assertEqual(game.gameOver, true);
    assertEqual(game.active, null);
    assertEqual(game.move(1, 0), false);
  }],
  ['lock delay cannot be reset indefinitely', () => {
    const game = emptyGame();
    put(game, 'O', 3, ROWS - 2);
    for (let i = 0; i < 14; i++) {
      game.move(i % 2 === 0 ? 1 : -1, 0);
      game.update(LOCK_DELAY - 1);
      assertEqual(game.pieces, 0);
    }
    game.move(-1, 0); // fifteenth and final reset
    game.update(LOCK_DELAY - 1);
    assertEqual(game.pieces, 0);
    game.move(1, 0); // ignored by the lock timer limit
    game.update(1);
    assertEqual(game.pieces, 1);
  }],
  ['consecutive line clears award combo bonuses', () => {
    const game = emptyGame();
    for (const expectedScore of [100, 250]) {
      row(game, ROWS - 1, [3, 4]);
      put(game, 'I', 3, ROWS - 2);
      game.hardDrop();
      assertEqual(game.score, expectedScore);
    }
  }],
  ['back-to-back tetrises award the 1.5× bonus', () => {
    const game = emptyGame();
    for (let i = 0; i < 2; i++) {
      for (let y = ROWS - 4; y < ROWS; y++) row(game, y, [4]);
      put(game, 'I', 2, ROWS - 4, 1);
      game.hardDrop();
    }
    assertEqual(game.score, 800 + 1200 + 50);
    assertEqual(game.lines, 8);
  }],
  ['soft drop awards one point and stops at the floor', () => {
    const game = emptyGame();
    put(game, 'O', 4, ROWS - 2);
    assertEqual(game.softDrop(), false);
    put(game, 'O', 4, ROWS - 3);
    assertEqual(game.softDrop(), true);
    assertEqual(game.score, 1);
    assertEqual(game.softDrop(), false);
  }],
  ['pause freezes updates and reset restores a fresh game', () => {
    const game = emptyGame();
    put(game, 'O', 4, 0);
    game.togglePause();
    game.update(5000);
    assertEqual(game.active!.y, 0);
    game.score = 123;
    game.reset();
    assertEqual(game.score, 0);
    assertEqual(game.paused, false);
    assertEqual(game.gameOver, false);
  }],
  ['rotation state and shapes are internally consistent', () => {
    for (const kind of KINDS) {
      assertEqual(SHAPES_ROTATIONS[kind].length, 4);
      assertEqual(SHAPES_ROTATIONS[kind].every((shape) => shape.some((row) => row.some(Boolean))), true);
    }
  }],
];

for (const [name, test] of tests) {
  test();
  console.log(`✓ ${name}`);
}
console.log(`\n${tests.length} tests passed.`);
