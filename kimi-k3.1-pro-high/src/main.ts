import { Game } from './game.js';
import { InputController } from './input.js';
import { Renderer } from './renderer.js';

const game = new Game();
const renderer = new Renderer();
const input = new InputController(game);
const restartButton = document.getElementById('restart');

restartButton?.addEventListener('click', () => game.restart());

let previous = performance.now();
function frame(now: number): void {
  const delta = Math.min(now - previous, 100);
  previous = now;
  input.update(delta);
  game.update(delta);
  renderer.render(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
