// Headless smoke tests for the game logic. Run with `npm test`.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { request } from 'node:http';
import { createServer } from 'node:net';
import { after, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { Board } from '../dist/board.js';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HIDDEN_HEIGHT,
  LINE_CLEAR_DELAY_MS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
} from '../dist/constants.js';
import { Game } from '../dist/game.js';
import { SevenBag } from '../dist/randomizer.js';
import { gravityIntervalMs, levelForLines, scoreLineClear } from '../dist/scoring.js';
import { SHAPES, TETROMINO_TYPES, cellsOf, kickOffsets, pieceId } from '../dist/tetrominoes.js';

/** Small deterministic generator so every run plays the same game. */
function mulberry32(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function fillRow(board, y, except = []) {
  for (let x = 0; x < BOARD_WIDTH; x++) {
    if (!except.includes(x)) board.set(x, y, pieceId('J'));
  }
}

function collectEvents(game) {
  const events = [];
  game.on((event) => events.push(event));
  return events;
}

function keys(cells) {
  return cells.map(({ x, y }) => `${x},${y}`).sort();
}

// --- tetrominoes -------------------------------------------------------------

test('every tetromino has four cells in each of its four rotations', () => {
  for (const type of TETROMINO_TYPES) {
    const size = type === 'I' ? 4 : type === 'O' ? 2 : 3;
    assert.equal(SHAPES[type].length, 4);
    for (const cells of SHAPES[type]) {
      assert.equal(cells.length, 4, type);
      for (const { x, y } of cells) {
        assert.ok(x >= 0 && x < size && y >= 0 && y < size, `${type} stays in its box`);
      }
    }
  }
});

test('spawn orientations match the Guideline', () => {
  assert.deepEqual(keys(SHAPES.I[0]), ['0,1', '1,1', '2,1', '3,1']);
  assert.deepEqual(keys(SHAPES.T[0]), ['0,1', '1,0', '1,1', '2,1']);
  assert.deepEqual(keys(SHAPES.J[0]), ['0,0', '0,1', '1,1', '2,1']);
  assert.deepEqual(keys(SHAPES.L[0]), ['0,1', '1,1', '2,0', '2,1']);
  assert.deepEqual(keys(SHAPES.S[0]), ['0,1', '1,0', '1,1', '2,0']);
  assert.deepEqual(keys(SHAPES.Z[0]), ['0,0', '1,0', '1,1', '2,1']);
  // The O piece never changes, the I piece alternates between row and column.
  for (let rotation = 1; rotation < 4; rotation++) {
    assert.deepEqual(keys(SHAPES.O[rotation]), keys(SHAPES.O[0]));
  }
  assert.deepEqual(keys(SHAPES.I[1]), ['2,0', '2,1', '2,2', '2,3']);
  assert.deepEqual(keys(SHAPES.I[2]), ['0,2', '1,2', '2,2', '3,2']);
  assert.deepEqual(keys(SHAPES.I[3]), ['1,0', '1,1', '1,2', '1,3']);
  assert.deepEqual(keys(SHAPES.T[1]), ['1,0', '1,1', '1,2', '2,1']);
  assert.deepEqual(keys(SHAPES.T[2]), ['0,1', '1,1', '1,2', '2,1']);
});

test('SRS kick tables cover every rotation with the identity first', () => {
  for (const type of TETROMINO_TYPES) {
    for (let from = 0; from < 4; from++) {
      for (const to of [(from + 1) % 4, (from + 3) % 4]) {
        const kicks = kickOffsets(type, from, to);
        assert.equal(kicks.length, type === 'O' ? 1 : 5, `${type} ${from}>${to}`);
        assert.deepEqual(kicks[0], { x: 0, y: 0 });
      }
    }
  }
  // Guideline values are written with y up; the board has y down.
  assert.deepEqual(kickOffsets('I', 0, 1), [
    { x: 0, y: 0 },
    { x: -2, y: 0 },
    { x: 1, y: 0 },
    { x: -2, y: 1 },
    { x: 1, y: -2 },
  ]);
});

// --- randomizer, scoring, gravity -------------------------------------------

test('the 7-bag randomizer deals every tetromino once per bag', () => {
  const bag = new SevenBag(mulberry32(7));
  const dealt = Array.from({ length: 21 }, () => bag.next());
  for (let start = 0; start < dealt.length; start += 7) {
    assert.deepEqual([...dealt.slice(start, start + 7)].sort(), [...TETROMINO_TYPES].sort());
  }
});

test('peeking shows the upcoming pieces without consuming them', () => {
  const bag = new SevenBag(mulberry32(8));
  const peeked = [...bag.peek(5)];
  assert.equal(peeked.length, 5);
  assert.deepEqual([...bag.peek(5)], peeked);
  assert.equal(bag.next(), peeked[0]);
  assert.deepEqual([...bag.peek(5)], peeked.slice(1).concat(bag.peek(5)[4]));
});

test('line clear scoring follows the Guideline', () => {
  const clear = (input) =>
    scoreLineClear({ tSpin: 'none', level: 1, combo: 0, backToBack: false, perfectClear: false, ...input });

  assert.equal(clear({ lines: 1 }).points, 100);
  assert.equal(clear({ lines: 2 }).points, 300);
  assert.equal(clear({ lines: 3 }).points, 500);
  assert.equal(clear({ lines: 4 }).points, 800);
  assert.equal(clear({ lines: 1, level: 3 }).points, 300);
  assert.equal(clear({ lines: 0 }).points, 0);

  assert.equal(clear({ lines: 0, tSpin: 'full' }).points, 400);
  assert.equal(clear({ lines: 1, tSpin: 'full' }).points, 800);
  assert.equal(clear({ lines: 2, tSpin: 'full' }).points, 1200);
  assert.equal(clear({ lines: 3, tSpin: 'full' }).points, 1600);
  assert.equal(clear({ lines: 0, tSpin: 'mini' }).points, 100);
  assert.equal(clear({ lines: 1, tSpin: 'mini' }).points, 200);

  const backToBackTetris = clear({ lines: 4, backToBack: true });
  assert.equal(backToBackTetris.points, 1200);
  assert.equal(backToBackTetris.backToBack, true);
  const brokenChain = clear({ lines: 1, backToBack: true });
  assert.equal(brokenChain.points, 100);
  assert.equal(brokenChain.backToBack, false);

  assert.equal(clear({ lines: 1, combo: 1 }).points, 150);
  assert.equal(clear({ lines: 1, combo: 2 }).points, 200);

  assert.equal(clear({ lines: 1, perfectClear: true }).points, 900);
  assert.equal(clear({ lines: 4, perfectClear: true }).points, 2800);
  assert.equal(clear({ lines: 4, perfectClear: true, backToBack: true }).points, 1200 + 3200);
});

test('gravity and levels follow the Guideline', () => {
  assert.equal(gravityIntervalMs(1), 1000);
  assert.ok(Math.abs(gravityIntervalMs(10) - 64.15) < 0.5);
  assert.ok(gravityIntervalMs(20) < 1);
  for (let level = 1; level < 20; level++) {
    assert.ok(gravityIntervalMs(level + 1) < gravityIntervalMs(level));
  }
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(25), 3);
  assert.equal(levelForLines(190), 20);
  assert.equal(levelForLines(1000), 20);
});

// --- board -------------------------------------------------------------------

test('the board reports collisions, full rows and clears rows', () => {
  const board = new Board();
  assert.ok(board.isEmpty());
  assert.equal(board.isBlocked(-1, 0), true);
  assert.equal(board.isBlocked(BOARD_WIDTH, 0), true);
  assert.equal(board.isBlocked(0, BOARD_HEIGHT), true);
  assert.equal(board.isBlocked(0, 0), false);

  fillRow(board, 39);
  board.set(0, 38, pieceId('T'));
  assert.deepEqual(board.fullRows(), [39]);
  board.clearRows([39]);
  assert.deepEqual(board.fullRows(), []);
  assert.equal(board.get(0, 39), pieceId('T'), 'the stack dropped by one row');
  assert.equal(board.occupiedCount(), 1);
});

// --- game --------------------------------------------------------------------

test('a new game spawns a piece above the playfield and fills the next queue', () => {
  const game = new Game(mulberry32(1));
  assert.equal(game.status, 'playing');
  assert.ok(game.current);
  assert.equal(game.current.rotation, 0);
  assert.equal(game.nextQueue.length, 5);
  assert.ok(game.board.isEmpty());
  for (const { x, y } of cellsOf(game.current)) {
    assert.ok(x >= 0 && x < BOARD_WIDTH);
    assert.ok(y >= HIDDEN_HEIGHT - 1 && y < BOARD_HEIGHT);
  }
});

test('the same seed produces the same sequence of pieces', () => {
  const first = new Game(mulberry32(99));
  const second = new Game(mulberry32(99));
  assert.deepEqual([...first.nextQueue], [...second.nextQueue]);
  for (let i = 0; i < 5; i++) {
    first.hardDrop();
    second.hardDrop();
  }
  assert.deepEqual(first.current, second.current);
  assert.equal(first.score, second.score);
});

test('pieces cannot be moved outside the playfield', () => {
  const game = new Game(mulberry32(2));
  for (let i = 0; i < 20; i++) game.moveLeft();
  assert.equal(Math.min(...cellsOf(game.current).map((cell) => cell.x)), 0);
  for (let i = 0; i < 20; i++) game.moveRight();
  assert.equal(Math.max(...cellsOf(game.current).map((cell) => cell.x)), BOARD_WIDTH - 1);
});

test('wall kicks keep rotated pieces inside the playfield', () => {
  const game = new Game(mulberry32(3));
  // Vertical I against the right wall: rotating needs the third kick.
  game.current = { type: 'I', rotation: 1, x: 7, y: 30 };
  assert.ok(game.rotateCounterClockwise());
  assert.equal(game.current.rotation, 0);
  assert.equal(game.current.x, 6);

  // T lying on the floor: rotating kicks it up and to the left.
  game.current = { type: 'T', rotation: 0, x: 4, y: BOARD_HEIGHT - 2 };
  assert.ok(game.rotateClockwise());
  assert.equal(game.current.rotation, 1);
  assert.equal(game.current.y, BOARD_HEIGHT - 3);
  for (const { x, y } of cellsOf(game.current)) {
    assert.ok(x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT);
  }
});

test('rotation is rejected when no kick fits', () => {
  const game = new Game(mulberry32(4));
  // A boxed-in vertical I cannot rotate in any of the five positions.
  for (const x of [4, 5]) {
    for (let y = 20; y < 24; y++) game.board.set(x, y, 1);
  }
  game.current = { type: 'I', rotation: 1, x: 2, y: 20 };
  assert.equal(game.rotateClockwise(), false);
  assert.equal(game.current.rotation, 1);
});

test('gravity drops one row per interval and soft drop is faster', () => {
  const game = new Game(mulberry32(5));
  const startY = game.current.y;
  game.update(999);
  assert.equal(game.current.y, startY);
  game.update(1);
  assert.equal(game.current.y, startY + 1);

  game.softDropping = true;
  assert.ok(game.softDropInterval < game.gravityInterval);
  game.update(game.softDropInterval);
  assert.equal(game.current.y, startY + 2);
  assert.equal(game.score, 1);
});

test('hard drop lands on the floor and scores two points per row', () => {
  const game = new Game(mulberry32(6));
  game.current = { type: 'I', rotation: 0, x: 3, y: 19 };
  const rows = game.ghostY() - 19;
  assert.equal(rows, BOARD_HEIGHT - 2 - 19);
  game.hardDrop();
  assert.equal(game.score, rows * 2);
  for (const x of [3, 4, 5, 6]) assert.equal(game.board.get(x, BOARD_HEIGHT - 1), pieceId('I'));
  assert.equal(game.board.get(2, BOARD_HEIGHT - 1), 0);
  assert.ok(game.current, 'the next piece spawned');
  assert.equal(game.board.occupiedCount(), 4);
});

test('the ghost piece marks where the piece will land', () => {
  const game = new Game(mulberry32(7));
  game.current = { type: 'O', rotation: 0, x: 4, y: 20 };
  assert.equal(game.ghostY(), BOARD_HEIGHT - 2);
  game.board.set(4, BOARD_HEIGHT - 1, 1);
  game.board.set(5, BOARD_HEIGHT - 1, 1);
  assert.equal(game.ghostY(), BOARD_HEIGHT - 3);
});

test('completing a row clears it and scores a single', () => {
  const game = new Game(mulberry32(8));
  const events = collectEvents(game);
  game.board.set(0, 30, 1); // keeps the board from being emptied completely
  fillRow(game.board, BOARD_HEIGHT - 1, [3, 4, 5, 6]);
  game.current = { type: 'I', rotation: 0, x: 3, y: 19 };
  game.hardDrop();

  assert.equal(game.lines, 1);
  assert.equal(game.status, 'clearing');
  assert.deepEqual(game.clearingRowsInProgress, [BOARD_HEIGHT - 1]);
  assert.equal(game.score, 100 + 2 * 19);
  assert.ok(game.clearProgress >= 0);

  game.update(LINE_CLEAR_DELAY_MS + 1);
  assert.equal(game.status, 'playing');
  assert.equal(game.board.occupiedCount(), 1);
  assert.equal(game.board.get(0, 31), 1, 'the block above the row dropped down');
  assert.ok(game.current);
  assert.deepEqual(
    events.map((event) => event.type),
    ['lock', 'clear'],
  );
});

test('a Tetris scores 800 and a second one in a row gets the back-to-back bonus', () => {
  const game = new Game(mulberry32(9));
  const events = collectEvents(game);
  const dropTetris = () => {
    game.board.set(5, 30, 1); // keeps the board from being emptied completely
    for (let y = BOARD_HEIGHT - 4; y < BOARD_HEIGHT; y++) fillRow(game.board, y, [0]);
    game.current = { type: 'I', rotation: 1, x: -2, y: 20 };
    game.hardDrop();
    game.update(LINE_CLEAR_DELAY_MS + 1);
  };

  dropTetris();
  assert.equal(game.lines, 4);
  assert.equal(game.score, 800 + 2 * 16);
  assert.equal(game.backToBack, true);

  dropTetris();
  assert.equal(game.lines, 8);
  // 1200 back-to-back Tetris + 50 for the first combo link + hard drop points.
  assert.equal(game.score, 800 + 32 + 1200 + 50 + 32);
  const clears = events.filter((event) => event.type === 'clear');
  assert.equal(clears[0].backToBackBonus, false);
  assert.equal(clears[1].backToBackBonus, true);
  assert.equal(clears[1].combo, 1);
});

test('clearing the last blocks on the board is a perfect clear', () => {
  const game = new Game(mulberry32(10));
  const events = collectEvents(game);
  fillRow(game.board, BOARD_HEIGHT - 1, [3, 4, 5, 6]);
  game.current = { type: 'I', rotation: 0, x: 3, y: 19 };
  game.hardDrop();

  assert.equal(game.score, 100 + 800 + 2 * 19);
  const clear = events.find((event) => event.type === 'clear');
  assert.equal(clear.perfectClear, true);
  game.update(LINE_CLEAR_DELAY_MS + 1);
  assert.ok(game.board.isEmpty());
});

test('rotating a T into a slot is recognised as a T-spin', () => {
  const game = new Game(mulberry32(11));
  // Three corners of the T bounding box are filled, the T points down.
  game.board.set(3, BOARD_HEIGHT - 1, 1);
  game.board.set(5, BOARD_HEIGHT - 1, 1);
  game.board.set(3, BOARD_HEIGHT - 3, 1);
  game.current = { type: 'T', rotation: 1, x: 3, y: BOARD_HEIGHT - 3 };

  assert.ok(game.rotateClockwise());
  game.hardDrop();
  assert.equal(game.score, 400, 'T-spin without lines');
});

test('a T-spin that completes a row scores a T-spin single', () => {
  const game = new Game(mulberry32(12));
  const events = collectEvents(game);
  fillRow(game.board, BOARD_HEIGHT - 2, [3, 4, 5]);
  game.board.set(3, BOARD_HEIGHT - 1, 1);
  game.board.set(5, BOARD_HEIGHT - 1, 1);
  game.board.set(3, BOARD_HEIGHT - 3, 1);
  game.current = { type: 'T', rotation: 1, x: 3, y: BOARD_HEIGHT - 3 };

  assert.ok(game.rotateClockwise());
  game.hardDrop();
  assert.equal(game.score, 800);
  assert.equal(game.lines, 1);
  const clear = events.find((event) => event.type === 'clear');
  assert.equal(clear.tSpin, 'full');
});

test('a T that dropped into a slot without rotating is not a T-spin', () => {
  const game = new Game(mulberry32(13));
  fillRow(game.board, BOARD_HEIGHT - 2, [3, 4, 5]);
  game.board.set(3, BOARD_HEIGHT - 1, 1);
  game.board.set(5, BOARD_HEIGHT - 1, 1);
  game.board.set(3, BOARD_HEIGHT - 3, 1);
  game.current = { type: 'T', rotation: 2, x: 3, y: BOARD_HEIGHT - 3 };

  game.hardDrop();
  assert.equal(game.score, 100, 'plain single');
});

test('hold swaps the piece and is limited to once per lock', () => {
  const game = new Game(mulberry32(14));
  const first = game.current.type;
  const upcoming = game.nextQueue[0];

  assert.ok(game.holdPiece());
  assert.equal(game.hold, first);
  assert.equal(game.current.type, upcoming);
  assert.equal(game.holdUsed, true);
  assert.equal(game.holdPiece(), false, 'a second hold is refused');

  game.hardDrop();
  assert.equal(game.holdUsed, false);
  const afterDrop = game.current.type;
  assert.ok(game.holdPiece());
  assert.equal(game.hold, afterDrop);
  assert.equal(game.current.type, first);
});

test('a grounded piece waits for the lock delay and then locks', () => {
  const game = new Game(mulberry32(15));
  game.current = { type: 'O', rotation: 0, x: 0, y: BOARD_HEIGHT - 2 };

  game.update(LOCK_DELAY_MS - 1);
  assert.ok(game.board.isEmpty(), 'not locked yet');
  game.update(1);
  assert.equal(game.board.occupiedCount(), 4);
  assert.ok(game.current, 'the next piece spawned');
});

test('moves extend the lock delay but only a limited number of times', () => {
  const game = new Game(mulberry32(16));
  game.current = { type: 'O', rotation: 0, x: 4, y: BOARD_HEIGHT - 2 };

  for (let reset = 0; reset < MAX_LOCK_RESETS; reset++) {
    assert.ok(game.moveRight() || game.moveLeft(), 'move succeeded');
    game.update(LOCK_DELAY_MS - 1);
    assert.ok(game.board.isEmpty(), `still resting after ${reset + 1} resets`);
  }
  game.update(LOCK_DELAY_MS);
  assert.equal(game.board.occupiedCount(), 4, 'the resets ran out');
});

test('pausing freezes the game', () => {
  const game = new Game(mulberry32(17));
  const startY = game.current.y;
  game.pause();
  assert.equal(game.status, 'paused');
  game.update(5000);
  assert.equal(game.current.y, startY);
  assert.equal(game.moveLeft(), false);

  game.togglePause();
  assert.equal(game.status, 'playing');
  game.update(1000);
  assert.equal(game.current.y, startY + 1);
});

test('the game ends when the spawn area is blocked', () => {
  const game = new Game(mulberry32(18));
  const events = collectEvents(game);
  for (const y of [HIDDEN_HEIGHT - 1, HIDDEN_HEIGHT]) {
    for (const x of [3, 4, 5, 6]) game.board.set(x, y, 1);
  }
  game.hardDrop();

  assert.equal(game.status, 'over');
  assert.equal(game.current, null);
  assert.equal(events.at(-1).type, 'gameOver');
});

test('the game ends when a piece locks above the visible field', () => {
  const game = new Game(mulberry32(19));
  fillRow(game.board, HIDDEN_HEIGHT);
  game.current = { type: 'O', rotation: 0, x: 0, y: HIDDEN_HEIGHT - 2 };
  game.hardDrop();
  assert.equal(game.status, 'over');
});

test('restart resets the whole game', () => {
  const game = new Game(mulberry32(20));
  game.holdPiece();
  game.hardDrop();
  game.hardDrop();
  game.score = 1234;

  game.restart();
  assert.equal(game.status, 'playing');
  assert.equal(game.score, 0);
  assert.equal(game.lines, 0);
  assert.equal(game.level, 1);
  assert.equal(game.hold, null);
  assert.ok(game.board.isEmpty());
  assert.ok(game.current);
});

test('random play never breaks the game state', () => {
  const random = mulberry32(42);
  const game = new Game(random);
  const actions = [
    () => game.moveLeft(),
    () => game.moveRight(),
    () => game.rotateClockwise(),
    () => game.rotateCounterClockwise(),
    () => game.holdPiece(),
    () => game.hardDrop(),
  ];

  let locks = 0;
  game.on((event) => {
    if (event.type === 'lock') locks++;
  });

  for (let step = 0; step < 20000 && game.status !== 'over'; step++) {
    if (random() < 0.4) actions[Math.floor(random() * actions.length)]();
    game.update(16);

    assert.ok(game.score >= 0);
    assert.ok(game.lines >= 0);
    assert.equal(game.level, levelForLines(game.lines));
    if (game.status === 'playing') {
      assert.ok(game.current);
      for (const { x, y } of cellsOf(game.current)) {
        assert.ok(x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT);
      }
      assert.deepEqual(game.board.fullRows(), [], 'no full row is left behind');
    }
  }
  assert.ok(locks > 10, 'the fuzz run actually played pieces');
});

// --- static server -----------------------------------------------------------

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function rawGet(port, path) {
  return new Promise((resolve, reject) => {
    const clientRequest = request({ host: '127.0.0.1', port, path }, (response) => {
      response.resume();
      response.on('end', () => resolve(response.statusCode));
    });
    clientRequest.on('error', reject);
    clientRequest.end();
  });
}

test('the static server serves the game and refuses to leave its folder', async (t) => {
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, [fileURLToPath(new URL('../server.mjs', import.meta.url))], {
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  t.after(() => child.kill());

  let page;
  for (let attempt = 0; attempt < 100 && !page; attempt++) {
    try {
      page = await fetch(`${base}/`);
    } catch {
      await delay(50);
    }
  }
  assert.ok(page, 'the server started');

  assert.equal(page.status, 200);
  assert.match(page.headers.get('content-type') ?? '', /text\/html/);
  assert.match(await page.text(), /dist\/main\.js/);

  const script = await fetch(`${base}/dist/main.js`);
  assert.equal(script.status, 200);
  assert.match(script.headers.get('content-type') ?? '', /javascript/);

  const styles = await fetch(`${base}/styles.css`);
  assert.equal(styles.status, 200);

  assert.equal((await fetch(`${base}/missing.txt`)).status, 404);
  assert.equal(await rawGet(port, '/..%2f..%2fetc/passwd'), 403);

  after(() => child.kill());
});
