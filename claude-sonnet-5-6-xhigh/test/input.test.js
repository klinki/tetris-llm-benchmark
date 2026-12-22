import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARR_MS, DAS_MS, Keyboard } from '../dist/input.js';
import { newGame } from './helpers.js';

/** A keyboard wired to a fresh game, driven by synthetic events. */
function setUp(...types) {
  const game = newGame(...types);
  const target = new EventTarget();
  const keyboard = new Keyboard(game, target);
  const send = (kind, code, extra = {}) => {
    const event = new Event(kind, { cancelable: true });
    target.dispatchEvent(Object.assign(event, { code, key: code, repeat: false, ...extra }));
    return event;
  };
  return {
    game,
    keyboard,
    down: (code, extra) => send('keydown', code, extra),
    up: (code) => send('keyup', code),
    blur: () => send('blur'),
  };
}

test('a held direction repeats after the delay', () => {
  const { game, keyboard, down, up } = setUp('T');
  down('ArrowLeft');
  assert.equal(game.piece.x, 2, 'moves at once');
  keyboard.update(DAS_MS - 1);
  assert.equal(game.piece.x, 2);
  keyboard.update(1);
  assert.equal(game.piece.x, 1);
  keyboard.update(ARR_MS);
  assert.equal(game.piece.x, 0);
  up('ArrowLeft');
});

test('the latest direction wins', () => {
  const { game, keyboard, down, up } = setUp('T');
  down('ArrowLeft');
  down('ArrowRight');
  assert.equal(game.piece.x, 3);
  keyboard.update(DAS_MS);
  assert.equal(game.piece.x, 4);
  up('ArrowRight');
  keyboard.update(DAS_MS);
  assert.equal(game.piece.x, 3);
});

test('every listed control is bound', () => {
  const { game, down } = setUp('T', 'I');
  for (const [code, rotation] of [['ArrowUp', 1], ['KeyX', 2], ['KeyZ', 1], ['ControlLeft', 0]]) {
    down(code);
    assert.equal(game.piece.rotation, rotation, code);
  }
  down('KeyC');
  assert.equal(game.held, 'T');
  down('ArrowDown');
  assert.equal(game.softDrop, true);
  down('Space');
  assert.ok(!game.board.isEmpty());
});

test('Z is recognised by its letter on QWERTZ layouts', () => {
  const { game, down } = setUp('T');
  down('KeyY', { key: 'z' });
  assert.equal(game.piece.rotation, 3);
});

test('R restarts only after game over, and browser shortcuts pass through', () => {
  const { game, down } = setUp('T');
  game.hardDrop();
  down('KeyR', { key: 'r' });
  assert.ok(!game.board.isEmpty());

  game.phase = 'over';
  assert.equal(down('KeyR', { key: 'r', metaKey: true }).defaultPrevented, false);
  assert.equal(game.phase, 'over');
  down('KeyR', { key: 'r' });
  assert.equal(game.phase, 'playing');
  assert.ok(game.board.isEmpty());
});

test('losing focus pauses and releases held keys', () => {
  const { game, keyboard, down, blur } = setUp('T');
  down('ArrowLeft');
  down('ArrowDown');
  blur();
  assert.equal(game.phase, 'paused');
  assert.equal(game.softDrop, false);
  down('Escape');
  keyboard.update(DAS_MS * 2);
  assert.equal(game.piece.x, 2);
});
