import assert from 'node:assert/strict';
import { test } from 'node:test';

import { COLS, LOCK_DELAY_MS, MAX_GRAVITY_LEVEL, ROWS, SPAWN_ROW } from '../src/constants.js';
import { Game } from '../src/game.js';
import { PIECE_TYPES, cellsFor, pieceToCode, type PieceType, type Rotation } from '../src/pieces.js';
import { BagRandomizer } from '../src/randomizer.js';
import { gravityIntervalMs, scoreForClear } from '../src/scoring.js';

/** Deterministic pseudo random generator so every test is reproducible. */
function seededRandom(seed = 42): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Fills a whole row with locked blocks. */
function fillRow(game: Game, y: number, except: number[] = []): void {
  for (let x = 0; x < COLS; x++) {
    if (!except.includes(x)) game.board.set(x, y, pieceToCode('J'));
  }
}

/** Replaces the falling piece with one at an exact position. */
function setActive(game: Game, type: PieceType, rotation: Rotation, x: number, y: number): void {
  game.active = { type, rotation, x, y };
  assert.ok(game.fits(type, rotation, x, y), 'test piece must be placed in free space');
}

test('7-bag randomizer deals every piece once per bag', () => {
  const randomizer = new BagRandomizer(seededRandom());
  const dealt = Array.from({ length: 35 }, () => randomizer.next());

  for (let bag = 0; bag < 5; bag++) {
    const slice = dealt.slice(bag * 7, bag * 7 + 7);
    assert.deepEqual([...slice].sort(), [...PIECE_TYPES].sort(), `bag ${bag} must be a permutation`);
  }
});

test('a new game starts with a spawned piece and empty stats', () => {
  const game = new Game(seededRandom());
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.over, false);
  assert.ok(game.active);
  assert.equal(game.queue.length, 6, 'the next queue stays filled');
  assert.ok(game.active.y >= SPAWN_ROW, 'the piece spawns at the top of the playfield');
});

test('pieces cannot be moved through the walls', () => {
  const game = new Game(seededRandom());
  const startX = (game.active as NonNullable<typeof game.active>).x;
  for (let i = 0; i < 20; i++) game.move(-1);
  const piece = game.active as NonNullable<typeof game.active>;
  assert.ok(piece.x < startX, 'the piece moved left');
  for (const [cx, cy] of cellsFor(piece.type, piece.rotation)) {
    assert.ok(game.board.inBounds(piece.x + cx, piece.y + cy), 'every cell stays on the board');
  }
});

test('hard drop lands on the ghost position and scores two points per cell', () => {
  const game = new Game(seededRandom());
  const piece = game.active as NonNullable<typeof game.active>;
  const expectedY = game.ghostY();
  const dropped = expectedY - piece.y;

  game.hardDrop();

  assert.equal(game.score, dropped * 2);
  const [cx, cy] = cellsFor(piece.type, piece.rotation)[0];
  assert.notEqual(game.board.get(piece.x + cx, expectedY + cy), 0, 'the piece is locked in place');
  assert.notEqual(game.active, piece, 'the next piece spawned');
});

test('a full row is cleared and scores a single', () => {
  const game = new Game(seededRandom());
  // Vertical I piece hugging the left wall, above a row that only misses column 0.
  setActive(game, 'I', 1, -2, 0);
  fillRow(game, ROWS - 1, [0]);
  const dropped = game.ghostY() - 0;

  game.hardDrop();

  assert.equal(game.lines, 1);
  assert.equal(game.score, dropped * 2 + 100);
  assert.equal(game.board.get(0, ROWS - 1), pieceToCode('I'), 'the I piece fell into the gap');
});

test('clearing the tenth line raises the level', () => {
  const game = new Game(seededRandom());
  game.lines = 9;
  setActive(game, 'I', 1, -2, 0);
  fillRow(game, ROWS - 1, [0]);

  game.hardDrop();

  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
});

test('hold swaps the piece and is limited to once per piece', () => {
  const game = new Game(seededRandom());
  const first = (game.active as NonNullable<typeof game.active>).type;
  const next = game.queue[0];

  assert.equal(game.holdPiece(), true);
  assert.equal(game.hold, first);
  assert.equal((game.active as NonNullable<typeof game.active>).type, next);

  assert.equal(game.holdPiece(), false, 'holding twice in a row is ignored');
  assert.equal(game.hold, first);
});

test('a blocked spawn tops the game out', () => {
  const game = new Game(seededRandom());
  for (let y = 0; y < ROWS; y++) fillRow(game, y);

  game.holdPiece();

  assert.equal(game.over, true);
  const score = game.score;
  game.hardDrop();
  game.move(1);
  game.update(1000);
  assert.equal(game.score, score, 'no actions are possible after topping out');
});

test('gravity drops one row per interval', () => {
  const game = new Game(seededRandom());
  const piece = game.active as NonNullable<typeof game.active>;
  const startY = piece.y;

  game.update(gravityIntervalMs(game.level) - 1);
  assert.equal(piece.y, startY, 'not yet');

  game.update(1);
  assert.equal(piece.y, startY + 1, 'exactly one row');
});

test('a grounded piece waits for the lock delay before locking', () => {
  const game = new Game(seededRandom());
  setActive(game, 'O', 0, 4, ROWS - 2);
  const piece = game.active as NonNullable<typeof game.active>;
  assert.ok(game.isGrounded());

  game.update(LOCK_DELAY_MS - 100);
  assert.equal(game.active, piece, 'still resting');

  game.update(100);
  assert.notEqual(game.active, piece, 'locked after the lock delay');
  assert.equal(game.board.get(4, ROWS - 1), pieceToCode('O'));
});

test('wall kicks let the I piece rotate out of the left wall', () => {
  const game = new Game(seededRandom());
  setActive(game, 'I', 1, -2, 10); // vertical, occupying column 0
  assert.equal(game.active?.rotation, 1);

  assert.equal(game.rotate(1), true, 'the kick table provides a fitting offset');
  assert.equal(game.active?.rotation, 2);
  assert.equal(game.active?.x, 0);
  assert.ok(game.fits('I', 2, 0, 10));
});

test('rotating four times returns to the spawn orientation', () => {
  const game = new Game(seededRandom());
  setActive(game, 'T', 0, 3, 10);
  for (let i = 0; i < 4; i++) assert.equal(game.rotate(i % 2 === 0 ? 1 : -1), true);
  assert.equal(game.active?.rotation, 0);
});

test('guideline scoring: tetris, back-to-back, combo and all clear', () => {
  const base = { lines: 4, tSpin: 'none', level: 1, combo: 0, backToBack: false, allClear: false } as const;
  assert.equal(scoreForClear(base).points, 800);

  const chained = scoreForClear({ ...base, backToBack: true });
  assert.equal(chained.points, 1200);
  assert.equal(chained.backToBack, true);

  const combo = scoreForClear({ ...base, lines: 1, combo: 2 });
  assert.equal(combo.points, 100 + 50 * 2);
  assert.equal(combo.backToBack, false, 'a single breaks the back-to-back chain');

  const allClear = scoreForClear({ ...base, allClear: true });
  assert.equal(allClear.points, 800 + 2000);

  const tSpinDouble = scoreForClear({ ...base, lines: 2, tSpin: 'full', level: 2 });
  assert.equal(tSpinDouble.points, 1200 * 2);
});

test('gravity speeds up with the level', () => {
  assert.equal(Math.round(gravityIntervalMs(1)), 1000);
  assert.ok(gravityIntervalMs(5) < gravityIntervalMs(2));
  assert.ok(gravityIntervalMs(15) < gravityIntervalMs(10));
  assert.equal(gravityIntervalMs(MAX_GRAVITY_LEVEL + 5), 1, 'gravity is clamped at 20G');
});
