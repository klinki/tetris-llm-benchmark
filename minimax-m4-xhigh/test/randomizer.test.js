import assert from 'node:assert/strict';
import test from 'node:test';
import { SevenBag } from '../dist/randomizer.js';
import { PIECE_TYPES } from '../dist/tetrominoes.js';
import { seededRng } from './helpers.js';

test('each bag deals one of every shape', () => {
  const bag = new SevenBag(seededRng(1));
  for (let round = 0; round < 10; round++) {
    const dealt = Array.from({ length: 7 }, () => bag.next()).sort();
    assert.deepEqual(dealt, [...PIECE_TYPES].sort(), `bag ${round}`);
  }
});

test('the same seed deals the same sequence', () => {
  const first = new SevenBag(seededRng(42));
  const second = new SevenBag(seededRng(42));
  for (let i = 0; i < 28; i++) {
    assert.equal(first.next(), second.next());
  }
});

test('no shape comes up more than twice in a row', () => {
  const bag = new SevenBag(seededRng(7));
  let previous = '';
  let streak = 0;
  for (let i = 0; i < 700; i++) {
    const shape = bag.next();
    streak = shape === previous ? streak + 1 : 1;
    previous = shape;
    assert.ok(streak <= 2, `${shape} came up ${streak} times in a row`);
  }
});
