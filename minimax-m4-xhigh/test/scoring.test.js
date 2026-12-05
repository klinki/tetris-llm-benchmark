import assert from 'node:assert/strict';
import test from 'node:test';
import { MAX_LEVEL } from '../dist/constants.js';
import { gravityIntervalMs, levelForLines, Scorer } from '../dist/scoring.js';

test('gravity starts at one second a row and speeds up every level', () => {
  assert.equal(gravityIntervalMs(1), 1000);
  assert.equal(gravityIntervalMs(2), 1000 * (0.8 - 0.007));
  for (let level = 2; level <= MAX_LEVEL; level++) {
    assert.ok(gravityIntervalMs(level) < gravityIntervalMs(level - 1), `level ${level}`);
  }
});

test('the level rises every ten lines and stops at the maximum', () => {
  assert.equal(levelForLines(0), 1);
  assert.equal(levelForLines(9), 1);
  assert.equal(levelForLines(10), 2);
  assert.equal(levelForLines(19), 2);
  assert.equal(levelForLines(20), 3);
  assert.equal(levelForLines(190), MAX_LEVEL);
  assert.equal(levelForLines(10_000), MAX_LEVEL);
});

test('plain clears score 100, 300, 500 and 800', () => {
  const scores = [1, 2, 3, 4].map((lines) => {
    const scorer = new Scorer();
    scorer.addLock(lines, 'none', false);
    return scorer.score;
  });
  assert.deepEqual(scores, [100, 300, 500, 800]);
});

test('a piece that clears nothing scores nothing', () => {
  const scorer = new Scorer();
  scorer.addLock(0, 'none', false);
  assert.equal(scorer.score, 0);
  assert.equal(scorer.lines, 0);
});

test('T-spins score more than plain clears', () => {
  const score = (lines, tSpin) => {
    const scorer = new Scorer();
    scorer.addLock(lines, tSpin, false);
    return scorer.score;
  };
  assert.equal(score(0, 'full'), 400);
  assert.equal(score(1, 'full'), 800);
  assert.equal(score(2, 'full'), 1200);
  assert.equal(score(3, 'full'), 1600);
  assert.equal(score(0, 'mini'), 100);
  assert.equal(score(1, 'mini'), 200);
  assert.equal(score(2, 'mini'), 400);
});

test('a second Tetris in a row is worth one and a half times as much', () => {
  const scorer = new Scorer();
  scorer.addLock(4, 'none', false);
  scorer.addLock(4, 'none', false); // 1200 for the chain, plus a combo of 50
  assert.equal(scorer.score, 800 + 1200 + 50);
});

test('a plain clear breaks the back-to-back chain', () => {
  const scorer = new Scorer();
  scorer.addLock(4, 'none', false);
  scorer.addLock(1, 'none', false); // 100, plus a combo of 50
  scorer.addLock(4, 'none', false); // 800 again, plus a combo of 100
  assert.equal(scorer.score, 800 + 150 + 900);
});

test('T-spin clears keep the back-to-back chain alive', () => {
  const scorer = new Scorer();
  scorer.addLock(1, 'full', false);
  scorer.addLock(4, 'none', false); // 1200 for the chain, plus a combo of 50
  assert.equal(scorer.score, 800 + 1200 + 50);
});

test('consecutive clears earn a growing combo bonus', () => {
  const scorer = new Scorer();
  scorer.addLock(1, 'none', false);
  assert.equal(scorer.score, 100);
  scorer.addLock(1, 'none', false);
  assert.equal(scorer.score, 100 + 150);
  scorer.addLock(1, 'none', false);
  assert.equal(scorer.score, 100 + 150 + 200);
});

test('a piece that clears nothing ends the combo', () => {
  const scorer = new Scorer();
  scorer.addLock(1, 'none', false);
  scorer.addLock(1, 'none', false);
  scorer.addLock(0, 'none', false);
  scorer.addLock(1, 'none', false);
  assert.equal(scorer.score, 100 + 150 + 100);
});

test('the level multiplies the points', () => {
  const scorer = new Scorer();
  // Ten singles at level 1, with combo bonuses of 50 x 0 to 50 x 9.
  for (let i = 0; i < 10; i++) scorer.addLock(1, 'none', false);
  assert.equal(scorer.lines, 10);
  assert.equal(scorer.level, 2);
  assert.equal(scorer.score, 10 * 100 + 50 * 45);

  // The eleventh single is worth 200, plus a combo of 50 x 10 at level 2.
  const before = scorer.score;
  scorer.addLock(1, 'none', false);
  assert.equal(scorer.score - before, 200 + 50 * 10 * 2);
});

test('emptying the field earns a perfect clear bonus', () => {
  const single = new Scorer();
  single.addLock(1, 'none', true);
  assert.equal(single.score, 100 + 800);

  const tetris = new Scorer();
  tetris.addLock(4, 'none', true);
  assert.equal(tetris.score, 800 + 2000);
});

test('a back-to-back Tetris perfect clear earns the biggest bonus', () => {
  const scorer = new Scorer();
  scorer.addLock(4, 'none', false);
  scorer.addLock(4, 'none', true); // 1200 for the chain, 3200 for the clear, 50 for the combo
  assert.equal(scorer.score, 800 + 1200 + 3200 + 50);
});

test('drops score one point a row, or two for a hard drop', () => {
  const scorer = new Scorer();
  scorer.addSoftDrop(3);
  assert.equal(scorer.score, 3);
  scorer.addHardDrop(3);
  assert.equal(scorer.score, 9);
});

test('reset puts the score back to zero', () => {
  const scorer = new Scorer();
  scorer.addLock(4, 'none', true);
  scorer.reset();
  assert.equal(scorer.score, 0);
  assert.equal(scorer.lines, 0);
  assert.equal(scorer.level, 1);
});
