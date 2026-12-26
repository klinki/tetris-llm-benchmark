import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { ARR, DAS } from '../src/constants.js';
import { Game } from '../src/game.js';
import { InputController, KeyTarget } from '../src/input.js';

/** Records the listeners an InputController subscribes to and replays key events. */
class FakeKeyboard implements KeyTarget {
  private readonly listeners = new Map<string, Set<EventListener>>();

  addEventListener(type: string, listener: EventListener): void {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type)!.add(listener);
  }

  removeEventListener(type: string, listener: EventListener): void {
    this.listeners.get(type)?.delete(listener);
  }

  private emit(type: string, code: string, init: { repeat?: boolean } = {}): void {
    const event = { code, repeat: init.repeat ?? false, preventDefault() {} } as unknown as Event;
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }

  keyDown(code: string, repeat = false): void {
    this.emit('keydown', code, { repeat });
  }

  keyUp(code: string): void {
    this.emit('keyup', code);
  }

  blur(): void {
    for (const listener of this.listeners.get('blur') ?? []) listener({} as Event);
  }

  get listenerCount(): number {
    return [...this.listeners.values()].reduce((sum, set) => sum + set.size, 0);
  }
}

function setup(): { game: Game; keyboard: FakeKeyboard; input: InputController } {
  const game = new Game(() => 0.5);
  game.board.forEach((row) => row.fill(null));
  game.piece = { type: 'T', rotation: 0, x: 3, y: 5 };
  const keyboard = new FakeKeyboard();
  const input = new InputController(game, keyboard);
  return { game, keyboard, input };
}

test('holding a direction moves once, waits for DAS, then repeats at ARR', () => {
  const { game, keyboard, input } = setup();

  keyboard.keyDown('ArrowLeft');
  assert.equal(game.piece!.x, 2, 'immediate move');

  input.update(DAS - 0.01);
  assert.equal(game.piece!.x, 2, 'no repeat before the auto shift delay');

  input.update(0.02); // crosses DAS
  assert.equal(game.piece!.x, 2, 'charged, first repeat waits for ARR');

  input.update(ARR * 2 + 0.01);
  assert.equal(game.piece!.x, 0, 'two repeats');

  input.update(ARR);
  assert.equal(game.piece!.x, 0, 'the wall stops the repeat');

  keyboard.keyUp('ArrowLeft');
  game.piece = { ...game.piece!, x: 5 };
  input.update(1);
  assert.equal(game.piece!.x, 5, 'released key stops repeating');
});

test('releasing one direction hands over to the other held direction', () => {
  const { game, keyboard } = setup();

  keyboard.keyDown('ArrowLeft');
  keyboard.keyDown('ArrowRight');
  assert.equal(game.piece!.x, 3, 'right key wins after being pressed last');

  keyboard.keyUp('ArrowRight');
  assert.equal(game.piece!.x, 2, 'left key takes over immediately');
});

test('key mappings follow the README', () => {
  const { game, keyboard } = setup();

  keyboard.keyDown('ArrowUp');
  assert.equal(game.piece!.rotation, 1, 'up rotates clockwise');
  keyboard.keyDown('KeyZ');
  assert.equal(game.piece!.rotation, 0, 'z rotates counter-clockwise');
  keyboard.keyDown('KeyX');
  assert.equal(game.piece!.rotation, 1, 'x rotates clockwise');
  keyboard.keyDown('ControlLeft');
  assert.equal(game.piece!.rotation, 0, 'left ctrl rotates counter-clockwise');
  keyboard.keyUp('ControlLeft');

  keyboard.keyDown('ArrowDown');
  assert.equal(game.softDropping, true);
  keyboard.keyUp('ArrowDown');
  assert.equal(game.softDropping, false);

  keyboard.keyDown('KeyC');
  assert.equal(game.hold, 'T');

  keyboard.keyDown('Space');
  assert.equal(game.piece!.y, 0, 'space locks the piece and spawns the next');
  assert.equal(game.board.flat().filter((cell) => cell !== null).length, 4, 'four cells locked');
});

test('held key auto-repeat events from the OS are ignored', () => {
  const { game, keyboard } = setup();

  keyboard.keyDown('ArrowLeft');
  keyboard.keyDown('ArrowLeft', true);
  keyboard.keyDown('ArrowLeft', true);
  assert.equal(game.piece!.x, 2, 'only the first press moves');
});

test('r restarts after game over and is ignored during play', () => {
  const { game, keyboard } = setup();

  game.score = 50;
  keyboard.keyDown('KeyR');
  assert.equal(game.score, 50, 'no restart while playing');

  game.hardDrop();
  game.state = 'gameover';
  keyboard.keyDown('KeyR');
  assert.equal(game.state, 'playing');
  assert.equal(game.score, 0);
});

test('losing focus releases every key', () => {
  const { game, keyboard, input } = setup();

  keyboard.keyDown('ArrowLeft');
  keyboard.keyDown('ArrowDown');
  keyboard.blur();
  input.update(1);

  assert.equal(game.softDropping, false);
  assert.equal(game.piece!.x, 2, 'no auto shift continues after blur');
});

test('dispose removes the event listeners', () => {
  const { keyboard, input } = setup();
  assert.equal(keyboard.listenerCount, 3);
  input.dispose();
  assert.equal(keyboard.listenerCount, 0);
});
