import { Game } from './game.js';
import { Input } from './input.js';
import { Renderer } from './renderer.js';

const MAX_FRAME_MS = 100;

function start(): void {
  const canvas = document.getElementById('game');
  if (!(canvas instanceof HTMLCanvasElement)) throw new Error('Missing #game canvas');

  const game = new Game();
  const renderer = new Renderer(canvas, game);
  const input = new Input(game, () => game.reset());
  game.onLock = (event) => renderer.notify(event);
  input.attach(window);
  window.addEventListener('resize', () => renderer.resize());

  let last = performance.now();
  const frame = (now: number): void => {
    // Clamp long frames (tab switches) so a piece never teleports.
    const delta = Math.min(now - last, MAX_FRAME_MS);
    last = now;
    input.update(delta);
    game.update(delta);
    renderer.render(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

start();
