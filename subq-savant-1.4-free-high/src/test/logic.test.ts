import { SevenBag } from '../bag.js';
import { Board } from '../board.js';
import { Game } from '../game.js';
import { getKicks, getRotationCells, PIECE_TYPES, type PieceType } from '../pieces.js';
import { gravityIntervalMs, scoreLineClear } from '../scoring.js';

declare const process: { exitCode?: number };

function mulberry32(seed: number): () => number {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let t = Math.imul(value ^ (value >>> 15), 1 | value);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const failures: string[] = [];
let count = 0;

function test(name: string, fn: () => void): void {
  count++;
  try {
    fn();
    console.log(`ok ${count} - ${name}`);
  } catch (error) {
    failures.push(name);
    console.error(`not ok ${count} - ${name}`);
    console.error(error);
  }
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

function assertEqual<T>(actual: T, expected: T, message = ''): void {
  if (actual !== expected) {
    throw new Error(`${message} expected ${String(expected)}, got ${String(actual)}`);
  }
}

test('7-bag yields every piece once per bag', () => {
  const bag = new SevenBag(mulberry32(42));
  for (let round = 0; round < 50; round++) {
    const seen = new Set<PieceType>();
    for (let i = 0; i < 7; i++) seen.add(bag.next());
    assertEqual(seen.size, 7, 'bag should contain 7 unique pieces');
    for (const type of PIECE_TYPES) assert(seen.has(type), `missing ${type}`);
  }
});

test('board clears a full row and shifts the rest down', () => {
  const board = new Board();
  for (let x = 0; x < board.width - 1; x++) board.set(x, board.height - 1, 'T');
  board.set(0, board.height - 2, 'I');
  assertEqual(board.clearLines(), 0, 'an incomplete row is kept');
  board.set(board.width - 1, board.height - 1, 'Z');
  assertEqual(board.clearLines(), 1, 'one row cleared');
  assertEqual(board.get(0, board.height - 1), 'I', 'row above shifted down');
  assertEqual(board.get(0, board.height - 2), null);
});

test('gravity speeds up with level', () => {
  assertEqual(gravityIntervalMs(1), 1000);
  assert(gravityIntervalMs(5) < gravityIntervalMs(1), 'level 5 is faster than 1');
  assert(gravityIntervalMs(10) < gravityIntervalMs(5), 'level 10 is faster than 5');
  assert(gravityIntervalMs(30) > 0, 'gravity stays positive');
});

test('SRS rotation states match the guideline', () => {
  const spawn = getRotationCells('I', 0);
  const clockwise = getRotationCells('I', 1);
  assertEqual(spawn.length, 4);
  assert(spawn.every((cell) => cell.y === 1), 'spawn I is horizontal on row 1');
  assert(clockwise.every((cell) => cell.x === 2), 'clockwise I is vertical in column 2');
  assertEqual(JSON.stringify(getRotationCells('I', 4)), JSON.stringify(spawn), '4 rotations wrap');
});

test('every rotation transition has kick offsets', () => {
  const types: PieceType[] = ['I', 'J', 'L', 'S', 'T', 'Z'];
  for (const type of types) {
    for (let from = 0; from < 4; from++) {
      const to = (from + 1) % 4;
      assert(getKicks(type, from, to).length >= 5, `${type} ${from}>${to} should have 5 kicks`);
    }
  }
  assertEqual(getKicks('O', 0, 1).length, 1, 'O piece needs no kicks');
});

test('guideline line clear scoring', () => {
  const base = {
    level: 1,
    tSpin: 'none' as const,
    combo: 0,
    backToBack: false,
    perfectClear: false,
  };
  assertEqual(scoreLineClear({ ...base, lines: 1 }).points, 100);
  assertEqual(scoreLineClear({ ...base, lines: 2 }).points, 300);
  assertEqual(scoreLineClear({ ...base, lines: 3 }).points, 500);
  assertEqual(scoreLineClear({ ...base, lines: 4 }).points, 800);
  assertEqual(scoreLineClear({ ...base, lines: 4, level: 2 }).points, 1600);
  assertEqual(scoreLineClear({ ...base, lines: 4, backToBack: true }).points, 1200);
  assertEqual(scoreLineClear({ ...base, lines: 1, combo: 2 }).points, 200);
  assertEqual(scoreLineClear({ ...base, lines: 1, perfectClear: true }).points, 900);

  const tSpinDouble = scoreLineClear({ ...base, lines: 2, tSpin: 'full' });
  assertEqual(tSpinDouble.points, 1200);
  assertEqual(tSpinDouble.backToBack, true);
  assertEqual(scoreLineClear({ ...base, lines: 2, tSpin: 'mini' }).points, 400);
});

test('hard drop locks the piece and awards points', () => {
  const game = new Game({ random: mulberry32(7) });
  const active = game.active;
  assert(active, 'game starts with an active piece');
  const type = active.type;
  game.hardDrop();

  assert(game.score > 0, 'hard drop awards distance points');
  assert(game.active, 'a new piece spawned');
  let locked = 0;
  for (let y = 0; y < game.board.height; y++) {
    for (let x = 0; x < game.board.width; x++) {
      if (game.board.get(x, y) === type) locked++;
    }
  }
  assertEqual(locked, 4, 'four cells were locked');
});

test('hold swaps once per piece', () => {
  const game = new Game({ random: mulberry32(3) });
  assert(game.active, 'game starts with an active piece');
  const first = game.active.type;

  game.hold();
  assertEqual(game.holdType, first);
  assertEqual(game.canHold, false);

  const second = game.active?.type;
  game.hold();
  assertEqual(game.active?.type, second, 'hold is ignored until the piece locks');

  game.hardDrop();
  assertEqual(game.canHold, true, 'hold is available again after locking');
});

test('blocked spawn ends the game', () => {
  const game = new Game({ random: mulberry32(11) });
  for (let x = 0; x < game.board.width - 1; x++) {
    game.board.set(x, 0, 'I');
    game.board.set(x, 1, 'I');
  }
  game.hardDrop();
  assertEqual(game.status, 'gameover');
});

test('lock delay locks a grounded piece', () => {
  const game = new Game({ random: mulberry32(5) });
  assert(game.active, 'game starts with an active piece');
  const type = game.active.type;
  game.update(30000);

  let locked = 0;
  for (let y = 0; y < game.board.height; y++) {
    for (let x = 0; x < game.board.width; x++) {
      if (game.board.get(x, y) === type) locked++;
    }
  }
  assertEqual(locked, 4, 'the grounded piece locked after the delay');
});

if (failures.length > 0) {
  console.error(`\n${failures.length} of ${count} tests failed`);
  process.exitCode = 1;
} else {
  console.log(`\nAll ${count} tests passed`);
}
