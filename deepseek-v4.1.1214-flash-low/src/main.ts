import { Game } from './game.js';
import { Renderer } from './renderer.js';

function required<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element: #${id}`);
  return element as T;
}

const boardCanvas = required<HTMLCanvasElement>('board');
const holdCanvas = required<HTMLCanvasElement>('hold');
const nextCanvas = required<HTMLCanvasElement>('next');
const scoreEl = required('score');
const levelEl = required('level');
const linesEl = required('lines');
const overlayEl = required('overlay');

// Match the internal canvas resolution to the board dimensions (10 x 20 cells).
const game = new Game();
boardCanvas.width = game.width * 32;
boardCanvas.height = game.height * 32;
holdCanvas.width = 120;
holdCanvas.height = 88;
nextCanvas.width = 120;
nextCanvas.height = 340;

const renderer = new Renderer(
  game,
  boardCanvas,
  holdCanvas,
  nextCanvas,
  scoreEl,
  levelEl,
  linesEl,
  overlayEl,
);

let softDropHeld = false;

const gameKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  ' ',
  'x',
  'X',
  'z',
  'Z',
  'Control',
  'c',
  'C',
  'r',
  'R',
]);

window.addEventListener('keydown', (event) => {
  if (gameKeys.has(event.key)) event.preventDefault();

  if (event.key === 'ArrowDown') {
    softDropHeld = true;
    return;
  }

  if (event.key === 'ArrowLeft') {
    game.moveLeft();
    return;
  }
  if (event.key === 'ArrowRight') {
    game.moveRight();
    return;
  }

  if (event.repeat) return;

  switch (event.key) {
    case 'ArrowUp':
    case 'x':
    case 'X':
      game.rotateClockwise();
      break;
    case 'z':
    case 'Z':
    case 'Control':
      game.rotateCounterClockwise();
      break;
    case ' ':
      game.hardDrop();
      break;
    case 'c':
    case 'C':
      game.holdPiece();
      break;
    case 'r':
    case 'R':
      if (game.gameOver) game.reset();
      break;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowDown') softDropHeld = false;
});

// Avoid a stuck soft-drop key if the window loses focus.
window.addEventListener('blur', () => {
  softDropHeld = false;
});

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(Math.max(now - lastTime, 0), 100);
  lastTime = now;

  game.update(dt, softDropHeld);
  renderer.render();

  requestAnimationFrame(frame);
}

renderer.render();
requestAnimationFrame(frame);
