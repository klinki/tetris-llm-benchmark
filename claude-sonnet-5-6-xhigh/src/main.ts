import { Game } from './game.js';
import { Keyboard } from './input.js';
import { Renderer } from './renderer.js';

/** Longest time one frame may advance the game, so a stall cannot skip ahead. */
const MAX_FRAME_MS = 100;

const game = new Game();
const keyboard = new Keyboard(game, window);
const renderer = new Renderer(document);

let previous = performance.now();

function frame(now: number): void {
  const dt = Math.min(Math.max(now - previous, 0), MAX_FRAME_MS);
  previous = now;
  keyboard.update(dt);
  game.update(dt);
  renderer.draw(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
