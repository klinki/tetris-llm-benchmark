import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { SevenBag } from '../src/bag.js';
import { clearLines, collides, createBoard, lockPiece } from '../src/board.js';
import { LOCK_DELAY, MAX_LOCK_RESETS, ROWS } from '../src/constants.js';
import { Game } from '../src/game.js';
import { COLORS, getCells } from '../src/pieces.js';
import { gravityInterval, scoreClear } from '../src/rules.js';
import { Piece, PIECE_TYPES } from '../src/types.js';

/** Deterministic pseudo random generator so the tests are reproducible. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0x100000000;
  };
}

function emptyBoardGame(): Game {
  const game = new Game(seeded(1));
  game.board.forEach((row) => row.fill(null));
  return game;
}

test('7-bag randomizer deals every piece once per bag', () => {
  const bag = new SevenBag(seeded(42));
  const dealt = Array.from({ length: 21 }, () => bag.next());
  for (let bagIndex = 0; bagIndex < 3; bagIndex++) {
    const slice = dealt.slice(bagIndex * 7, bagIndex * 7 + 7);
    assert.deepEqual([...slice].sort(), [...'IJLOSTZ'].sort());
  }
});

test('SRS rotation states match the guideline shapes', () => {
  // T pointing right: vertical bar on the middle column with the nub on the right.
  assert.deepEqual([...getCells('T', 1)].sort(), [[1, 0], [1, 1], [1, 2], [2, 1]].sort());
  // I rotated: vertical line in the third column of its 4x4 box.
  assert.deepEqual([...getCells('I', 1)].sort(), [[2, 0], [2, 1], [2, 2], [2, 3]].sort());
  // O never moves.
  assert.deepEqual(getCells('O', 2), getCells('O', 0));
});

test('board detects collisions, locks pieces and clears lines', () => {
  const board = createBoard();
  for (let x = 2; x < 10; x++) {
    board[21][x] = 'J';
    board[20][x] = 'J';
  }
  const oPiece: Piece = { type: 'O', rotation: 0, x: -1, y: 20 };
  assert.equal(collides(board, oPiece), false);
  assert.equal(lockPiece(board, oPiece), true);
  assert.equal(clearLines(board), 2);
  assert.equal(board.flat().every((cell) => cell === null), true);

  assert.equal(collides(board, { type: 'T', rotation: 0, x: 9, y: 5 }), true, 'wall blocks');
  assert.equal(collides(board, { type: 'T', rotation: 0, x: 3, y: 21 }), true, 'floor blocks');
});

test('wall kicks move a rotating piece off the wall', () => {
  const game = emptyBoardGame();
  // T pointing right, hugging the left wall; rotating clockwise needs a kick.
  game.piece = { type: 'T', rotation: 1, x: -1, y: 5 };
  assert.equal(game.rotate(1), true);
  assert.equal(game.piece.rotation, 2);
  assert.equal(game.piece.x, 0);
});

test('a T-spin triple scores more than a regular triple', () => {
  const regular = scoreClear({ lines: 3, tspin: 'none', perfect: false }, 1, false);
  const tspin = scoreClear({ lines: 3, tspin: 'full', perfect: false }, 1, false);
  assert.equal(regular.points, 500);
  assert.equal(tspin.points, 1600);
  assert.equal(tspin.backToBack, true);
});

test('scoring follows the guideline table', () => {
  const clear = (lines: number) => scoreClear({ lines, tspin: 'none', perfect: false }, 1, false).points;
  assert.deepEqual([1, 2, 3, 4].map(clear), [100, 300, 500, 800]);
  assert.equal(scoreClear({ lines: 4, tspin: 'none', perfect: false }, 2, false).points, 1600);
  assert.equal(scoreClear({ lines: 4, tspin: 'none', perfect: false }, 1, true).points, 1200, 'back-to-back');
});

test('gravity speeds up with level', () => {
  assert.equal(gravityInterval(1), 1);
  assert.ok(gravityInterval(5) < gravityInterval(1));
  assert.ok(gravityInterval(15) < gravityInterval(5));
});

test('guideline constants are sane', () => {
  assert.ok(LOCK_DELAY > 0 && LOCK_DELAY < 1);
  assert.equal(MAX_LOCK_RESETS, 15);
});

test('pieces fall on gravity and lock after the lock delay', () => {
  const game = emptyBoardGame();
  const startY = game.piece!.y;

  game.update(0.5);
  assert.equal(game.piece!.y, startY, 'no movement before a full gravity step');

  game.update(0.6);
  assert.equal(game.piece!.y, startY + 1, 'one row per gravity step');
});

test('a grounded piece locks after half a second', () => {
  const game = emptyBoardGame();
  game.piece = { type: 'O', rotation: 0, x: 3, y: 20 };
  game.update(0.3);
  assert.equal(game.piece!.y, 20, 'still the same piece');
  assert.equal(game.board[21][4], null, 'not locked yet');

  game.update(0.3);
  assert.equal(game.board[21][4], 'O', 'locked');
  assert.equal(game.piece!.type !== 'O' || game.piece!.y < 20, true, 'next piece spawned');
});

test('moving a grounded piece resets the lock timer, at most 15 times', () => {
  const game = emptyBoardGame();
  game.piece = { type: 'O', rotation: 0, x: 3, y: 20 };

  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    game.update(0.4);
    assert.equal(game.lockProgress, 0.8);
    assert.equal(game.move(i % 2 === 0 ? 1 : -1), true, `move ${i}`);
    assert.equal(game.lockProgress, 0, 'lock timer reset');
  }

  game.update(0.3);
  game.move(1);
  assert.equal(game.lockProgress, 0.6, 'no more resets after the limit');

  game.update(0.3);
  assert.equal(game.board[21].filter((cell) => cell === 'O').length, 2, 'piece locked');
});

test('hard drop scores 2 points per row and locks immediately', () => {
  const game = emptyBoardGame();
  const piece = game.piece!;
  const rows = ROWS - 1 - piece.y - Math.max(...getCells(piece.type, piece.rotation).map(([, y]) => y));
  game.hardDrop();
  const expected = rows * 2;
  assert.equal(game.score, expected);
  assert.equal(game.board.flat().filter((cell) => cell === piece.type).length, 4);
});

test('hold swaps the current piece once per drop', () => {
  const game = emptyBoardGame();
  const first = game.piece!.type;
  const upcoming = game.queue[0];

  game.holdPiece();
  assert.equal(game.hold, first);
  assert.equal(game.piece!.type, upcoming);

  game.holdPiece();
  assert.equal(game.hold, first, 'hold is locked until the piece locks');

  game.hardDrop();
  game.holdPiece();
  assert.equal(game.piece!.type, first, 'held piece comes back after a lock');
});

test('clearing lines awards points and advances the queue', () => {
  const game = emptyBoardGame();
  const afterNext = game.queue[1];

  // Leave a well in column 9 and drop a vertical I into it for a Tetris.
  for (let y = 18; y < 22; y++) {
    game.board[y].fill('J');
    game.board[y][9] = null;
  }
  game.board[0][0] = 'J'; // leftover block so this is not a perfect clear
  game.piece = { type: 'I', rotation: 1, x: 7, y: 0 }; // vertical I occupies column x + 2
  game.hardDrop();

  assert.equal(game.lines, 4);
  assert.deepEqual(game.lastClear!, { lines: 4, tspin: 'none', perfect: false });
  assert.equal(game.score, 800 + 18 * 2, 'tetris plus hard drop distance');
  assert.equal(game.queue[0], afterNext, 'queue advanced by one');
});

test('stacking pieces in one column ends the game', () => {
  const game = new Game(seeded(7));
  let drops = 0;
  while (game.state === 'playing' && drops < 200) {
    game.hardDrop();
    game.update(1);
    drops++;
  }
  assert.equal(game.state, 'gameover');
  assert.equal(game.piece, null);
  assert.ok(drops < 200);

  game.reset();
  assert.equal(game.state, 'playing');
  assert.equal(game.score, 0);
  assert.equal(game.board.flat().every((cell) => cell === null), true);
});

test('soft drop speeds up gravity and scores 1 point per row', () => {
  const game = emptyBoardGame();
  game.softDropping = true;
  game.update(0.3);
  assert.equal(game.piece!.y, 6, '20 rows per second');
  assert.equal(game.score, 6);
});

test('a T that falls straight into a slot is not a T-spin', () => {
  const game = emptyBoardGame();
  game.board[21].fill('J');
  for (const x of [3, 4, 5]) game.board[21][x] = null;
  game.piece = { type: 'T', rotation: 0, x: 3, y: 20 };
  game.hardDrop();
  assert.deepEqual(game.lastClear!, { lines: 1, tspin: 'none', perfect: false });
  assert.equal(game.score, 100, 'plain single');
});

test('a T kicked down into a slot by rotation is a full T-spin double', () => {
  const game = emptyBoardGame();
  // A T-shaped hole under an overhang: the piece cannot fall straight in.
  const fill = (y: number, empty: number[]) => {
    game.board[y].fill('J');
    for (const x of empty) game.board[y][x] = null;
  };
  fill(17, [4, 5]); // overhang: column 6 is blocked beside the entry column
  fill(18, [4, 5, 6]);
  fill(19, [5]);

  // T pointing right, resting above the hole.
  game.piece = { type: 'T', rotation: 1, x: 3, y: 16 };
  assert.equal(game.rotate(1), true, 'rotation with the down-right kick succeeds');
  assert.deepEqual([...game.pieceCells()].sort(), [[4, 18], [5, 18], [6, 18], [5, 19]].sort());

  game.hardDrop();
  assert.deepEqual(game.lastClear, { lines: 2, tspin: 'full', perfect: false });
  assert.equal(game.score, 1200);
});

test('every piece type has a different colour', () => {
  assert.equal(new Set(Object.values(COLORS)).size, PIECE_TYPES.length);
});
