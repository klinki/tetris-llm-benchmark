import test from 'node:test';
import assert from 'node:assert/strict';
import { Game, LOCK_MS, MAX_RESETS, PREVIEWS } from '../dist/game.js';
import { cells, KINDS, shuffledBag } from '../dist/pieces.js';
import { emptyRow, HEIGHT, HIDDEN, WIDTH, newSky, STARS } from '../dist/sky.js';
import { gravityMs, Score } from '../dist/score.js';

const gem = { kind: 'O', star: false };
function field(kind = 'T', x = 3, y = 0, turn = 0) {
  const game = new Game(() => 0.1);
  game.board = Array.from({ length: HEIGHT + HIDDEN }, emptyRow);
  game.active = { kind, turn, x, y };
  return game;
}

test('each bag has seven unique shapes and previews agree with spawns', () => {
  const game = new Game();
  const sequence = [game.active.kind];
  for (let i = 1; i < 70; i++) {
    assert.ok(game.queue.length >= PREVIEWS);
    const next = game.queue[0];
    game.hardDrop();
    assert.equal(game.active.kind, next);
    assert.ok(!game.over);
    sequence.push(next);
    game.board = game.board.map(emptyRow);
  }
  for (let i = 0; i < sequence.length; i += 7) {
    assert.deepEqual(sequence.slice(i, i + 7).sort(), KINDS);
  }
  assert.notDeepEqual(shuffledBag(() => 0), shuffledBag(() => 0.99));
});

test('each shape has four cells, cycles in both directions and respects walls', () => {
  for (const kind of KINDS) {
    for (const direction of [-1, 1]) {
      const game = field(kind, 3, 5);
      const initial = { ...game.active };
      for (let i = 0; i < 4; i++) {
        assert.equal(new Set(cells(kind, i).map(String)).size, 4);
        assert.ok(game.rotate(direction));
      }
      assert.deepEqual(game.active, initial);
      while (game.move(direction)) {}
      const xs = cells(kind).map(([dx]) => dx + game.active.x);
      assert.equal(direction < 0 ? Math.min(...xs) : Math.max(...xs), direction < 0 ? 0 : WIDTH - 1);
    }
  }
});

test('wall and floor kicks use different offsets for bars and other pieces', () => {
  const tee = field('T', -1, 5, 1);
  assert.ok(tee.rotate(-1));
  assert.equal(tee.active.x, 0);
  const bar = field('I', -2, 5, 1);
  assert.ok(bar.rotate(-1));
  assert.equal(bar.active.x, 0);
  const floor = field('T', 3, HEIGHT - 2);
  assert.ok(floor.rotate(1));
  assert.deepEqual(floor.active, { kind: 'T', turn: 1, x: 2, y: HEIGHT - 3 });
});

test('a blocked rotation leaves the piece alone', () => {
  const game = field('T', 3, 6);
  for (const row of game.board) row.fill(gem);
  for (const [x, y] of cells('T')) game.board[HIDDEN + 6 + y][3 + x] = null;
  const before = { ...game.active };
  assert.equal(game.rotate(-1), false);
  assert.deepEqual(game.active, before);
});

test('hold works once per lock and resets orientation on swap without consuming a preview', () => {
  const game = field();
  game.rotate(1);
  const first = game.queue[0];
  assert.ok(game.hold());
  assert.equal(game.active.kind, first);
  assert.equal(game.held, 'T');
  assert.equal(game.hold(), false);
  game.hardDrop();
  const previews = [...game.queue];
  const second = game.active.kind;
  assert.ok(game.hold());
  assert.deepEqual(game.active, { kind: 'T', x: 3, y: 0, turn: 0 });
  assert.equal(game.held, second);
  assert.deepEqual(game.queue, previews);
});

test('gravity, soft drop and hard drop score only player-driven distance', () => {
  const game = field('O');
  game.tick(999);
  assert.equal(game.active.y, 0);
  game.tick(1);
  assert.equal(game.active.y, 1);
  game.tick(100, true);
  assert.ok(game.softDrop());
  assert.equal(game.score.total, 3);
  assert.equal(game.active.y, 4);
  const landing = game.landingY();
  assert.equal(landing, HEIGHT - 2);
  game.hardDrop();
  assert.equal(game.lastLock.piece.y, landing);
  assert.equal(game.score.total, 3 + 2 * (landing - 4));
  assert.equal(game.board.at(-1)[4].kind, 'O');
  assert.equal(gravityMs(2), 793);
  assert.ok(gravityMs(15) < gravityMs(10));
  assert.equal(gravityMs(50), gravityMs(15));
});

test('only time on the ground counts and reset attempts are capped', () => {
  const game = field('T', 3, HEIGHT - 3);
  game.tick(1000 + LOCK_MS - 1);
  assert.equal(game.lastLock, null);
  for (let i = 0; i < MAX_RESETS; i++) {
    assert.ok(game.move(i % 2 ? -1 : 1));
    game.tick(LOCK_MS - 1);
    assert.equal(game.lastLock, null);
  }
  assert.ok(game.move(-1));
  game.tick(1);
  assert.equal(game.lastLock.piece.kind, 'T');
});

test('a zero-distance drop preserves a full or mini spin', () => {
  for (const full of [true, false]) {
    const game = field('T', 3, HEIGHT - 3, 1);
    game.board.at(-3)[3] = gem;
    game.board.at(-1)[3] = gem;
    game.board.at(full ? -3 : -1)[5] = gem;
    game.rotate(-1);
    game.hardDrop();
    assert.equal(game.lastLock.spin, full ? 'full' : 'mini');
    assert.equal(game.score.total, full ? 400 : 100);
  }
});

test('line scoring includes chains, combos, perfect clears and level changes', () => {
  const score = new Score();
  assert.equal(score.award(4, 'none', false, false), 800);
  assert.equal(score.award(0, 'none', false, false), 0);
  assert.equal(score.award(4, 'none', true, false), 1200 + 3200);
  assert.equal(score.award(2, 'full', false, false), 1800 + 50);
  assert.equal(score.level, 2);
  assert.equal(score.award(1, 'none', false, false), (100 + 100) * 2);
  assert.equal(score.backToBack, false);
  assert.equal(score.award(2, 'mini', false, false), (400 + 150) * 2);
});

test('a vertical bar clears four rows at once and awards a perfect clear', () => {
  const game = field('I', 3, 0, 1);
  for (const row of game.board.slice(-4)) {
    row.fill(gem);
    row[5] = null;
  }
  game.hardDrop();
  assert.deepEqual(game.lastLock.rows, [16, 17, 18, 19]);
  assert.equal(game.score.lines, 4);
  assert.equal(game.score.total, 32 + 800 + 2000);
  assert.ok(game.board.flat().every(cell => cell === null));
});

test('all skies have three stars, no full rows and room to spawn', () => {
  for (let round = 1; round <= 10; round++) {
    const board = newSky(round);
    assert.equal(board.length, HEIGHT + HIDDEN);
    assert.ok(board.every(row => row.length === WIDTH && row.includes(null)));
    assert.ok(board.flat().every(cell => !cell || KINDS.includes(cell.kind)));
    assert.ok(board.slice(0, HIDDEN + 2).flat().every(cell => cell === null));
    assert.equal(board.flat().filter(cell => cell?.star).length, STARS);
  }
});

test('a square and a zigzag rescue the first sky without losing the running score', () => {
  const game = new Game(() => 0.3);
  assert.equal(game.active.kind, 'O');
  game.hardDrop();
  assert.equal(game.stars, 2);
  assert.equal(game.score.lines, 2);
  assert.equal(game.active.kind, 'Z');
  game.hardDrop();
  assert.equal(game.lastLock.completedSky, true);
  assert.equal(game.lastLock.earned, 1150);
  assert.equal(game.score.lines, 3);
  assert.equal(game.stars, 0);
  assert.equal(game.round, 2);
  assert.deepEqual(game.board, newSky(2));
});

test('a blocked spawn on lock or hold ends the game, and input stops', () => {
  for (const swap of [true, false]) {
    const game = field('O', 3, HEIGHT - 2);
    game.board[HIDDEN].fill(gem, 2, 8);
    if (swap) game.hold();
    else game.hardDrop();
    assert.ok(game.over);
    const before = JSON.stringify(game);
    game.move(1);
    game.softDrop();
    game.hardDrop();
    game.rotate(1);
    game.tick(1000);
    game.hold();
    assert.equal(JSON.stringify(game), before);
  }
});
