import { Tetris } from './game.js';
import { Input } from './input.js';
import { Renderer } from './renderer.js';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const game = new Tetris();
const renderer = new Renderer(canvas);
let paused = false;

const input = new Input({
  // Movement keys are ignored while the game is paused.
  move: (dx) => !paused && game.move(dx),
  rotate: (direction) => !paused && game.rotate(direction),
  hardDrop: () => !paused && game.hardDrop(),
  hold: () => !paused && game.hold(),
  restart: () => {
    if (game.status === 'over') game.restart();
  },
  togglePause: () => {
    if (game.status !== 'over') paused = !paused;
  },
});

let last = performance.now();
function frame(now: number): void {
  // Clamp the step so a background tab does not fast-forward the game.
  const dt = Math.min((now - last) / 1000, 0.1);
  last = now;
  if (!paused) {
    game.softDropping = input.softDropping;
    input.update(dt);
    game.update(dt);
  }
  renderer.draw(game, paused);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
