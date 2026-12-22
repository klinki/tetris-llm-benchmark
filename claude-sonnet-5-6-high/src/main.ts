import { Game } from './game.js';
import { Input, type Action } from './input.js';
import { Renderer } from './renderer.js';

/** Longest time step simulated, so a stalled tab does not fast-forward the game. */
const MAX_FRAME = 100;

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

const game = new Game();
const renderer = new Renderer({
  board: element<HTMLCanvasElement>('board'),
  hold: element<HTMLCanvasElement>('hold'),
  next: element<HTMLCanvasElement>('next'),
});
const hud = {
  score: element('score'),
  level: element('level'),
  lines: element('lines'),
  message: element('message'),
  overlay: element('overlay'),
  overlayTitle: element('overlay-title'),
  overlayHint: element('overlay-hint'),
};

let paused = false;
let drawn = '';

const input = new Input(handle);

function handle(action: Action): void {
  if (game.over) {
    if (action === 'restart') game.restart();
    return;
  }
  if (action === 'pause') paused = !paused;
  if (paused) return;

  switch (action) {
    case 'left':
      game.move(-1);
      break;
    case 'right':
      game.move(1);
      break;
    case 'rotateCw':
      game.rotate(1);
      break;
    case 'rotateCcw':
      game.rotate(-1);
      break;
    case 'hardDrop':
      game.hardDrop();
      break;
    case 'hold':
      game.hold();
      break;
  }
}

/** Redraws the canvases and text, but only when something has changed. */
function render(): void {
  const state = `${game.version}:${game.score}:${game.over}:${paused}`;
  if (state === drawn) return;
  drawn = state;

  renderer.draw(game);
  hud.score.textContent = game.score.toLocaleString('en-US');
  hud.level.textContent = String(game.level);
  hud.lines.textContent = String(game.lines);
  hud.message.textContent = game.message;

  hud.overlay.hidden = !game.over && !paused;
  hud.overlayTitle.textContent = game.over ? 'Game over' : 'Paused';
  hud.overlayHint.textContent = game.over ? 'Press R to play again' : 'Press P to resume';
}

let previous: number | undefined;

function frame(now: number): void {
  const elapsed = Math.min(now - (previous ?? now), MAX_FRAME);
  previous = now;

  if (!paused && !game.over) {
    input.update(elapsed);
    game.setSoftDrop(input.isHeld('softDrop'));
    game.update(elapsed);
  }
  render();
  requestAnimationFrame(frame);
}

input.attach(window);
window.addEventListener('blur', () => {
  input.reset();
  if (!game.over) paused = true;
});
requestAnimationFrame(frame);
