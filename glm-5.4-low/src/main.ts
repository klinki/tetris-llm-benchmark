import { Game } from './game.js';
import { InputController } from './input.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('game') as HTMLCanvasElement | null;
if (!canvas) throw new Error('Missing #game canvas');

const game = new Game();
const renderer = new Renderer(canvas, game);
const input = new InputController(game);
renderer.draw();

// Long frames (e.g. a background tab) are capped so the game never jumps ahead.
const MAX_FRAME = 0.1;
let last = performance.now();

function frame(now: number): void {
  const dt = Math.min((now - last) / 1000, MAX_FRAME);
  last = now;

  input.update(dt);
  game.update(dt);
  renderer.draw();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
