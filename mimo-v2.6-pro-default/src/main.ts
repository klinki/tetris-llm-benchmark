// Entry point: wires the game, renderer and input into the animation loop.

import { TetrisGame } from './game.js';
import { Renderer, CANVAS_HEIGHT, CANVAS_WIDTH } from './render.js';
import { Input } from './input.js';

const canvas = document.getElementById('game');
if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('canvas #game not found');
}

canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;

const game = new TetrisGame();
const renderer = new Renderer(canvas);
const input = new Input(game, window);

let last = performance.now();

function frame(now: number): void {
  const dt = Math.min(now - last, 250);
  last = now;
  input.update(dt);
  game.update(dt);
  renderer.draw(game);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
