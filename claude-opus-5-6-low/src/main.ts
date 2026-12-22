import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './renderer.js';

/** Longest step to simulate, so a stalled frame does not make pieces jump. */
const MAX_FRAME_TIME = 100;

const game = new Game();
const input = new Input(game);
const renderer = new Renderer(game);
input.attach(window);

let previousTime = performance.now();

function frame(time: number): void {
  const elapsed = Math.min(Math.max(time - previousTime, 0), MAX_FRAME_TIME);
  previousTime = time;
  input.update(elapsed);
  game.update(elapsed);
  renderer.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
