import { Tetris } from './game.js';
import { Input } from './input.js';
import { Renderer, type View } from './renderer.js';

/** Longest step the game takes at once, so returning to the tab does not fast-forward it. */
const MAX_STEP_MS = 100;

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (found === null) throw new Error(`The page is missing the element #${id}`);
  return found as T;
}

const view: View = {
  board: element('board'),
  hold: element('hold'),
  next: element('next'),
  score: element('score'),
  level: element('level'),
  lines: element('lines'),
  overlay: element('overlay'),
};

const game = new Tetris();
const input = new Input(game);
const renderer = new Renderer(view);

let previous = performance.now();

function frame(now: number): void {
  const elapsed = Math.min(now - previous, MAX_STEP_MS);
  previous = now;

  input.update(elapsed);
  game.update(elapsed);
  renderer.render(game);

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
