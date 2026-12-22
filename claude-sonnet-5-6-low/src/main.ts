import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './renderer.js';

/** Longest step simulated at once, so a stalled tab doesn't teleport pieces. */
const MAX_FRAME = 100;

let game = new Game();
let drawnVersion = -1;
const renderer = new Renderer();
const input = new Input(() => game, () => {
  game = new Game();
  drawnVersion = -1;
});
input.attach(window);

let previous = performance.now();
function frame(now: number): void {
  const elapsed = Math.min(Math.max(now - previous, 0), MAX_FRAME);
  previous = now;
  input.update(elapsed);
  game.update(elapsed);
  if (game.version !== drawnVersion) {
    renderer.draw(game);
    drawnVersion = game.version;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
