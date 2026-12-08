import { Game } from './game.js';
import { Renderer } from './renderer.js';

const canvas = document.querySelector<HTMLCanvasElement>('#game');
if (!canvas) throw new Error('Missing #game canvas');

const game = new Game();
const renderer = new Renderer(canvas, game);

const DAS_MS = 150;
const ARR_MS = 40;

const directions = new Set<'left' | 'right'>();
let direction: -1 | 0 | 1 = 0;
let dasTimer = 0;
let arrTimer = 0;

function refreshDirection(): void {
  const next: -1 | 0 | 1 = directions.has('right') ? 1 : directions.has('left') ? -1 : 0;
  if (next === direction) return;
  direction = next;
  dasTimer = 0;
  arrTimer = 0;
  if (next === -1) game.moveLeft();
  else if (next === 1) game.moveRight();
}

function updateHorizontal(deltaMs: number): void {
  if (direction === 0) return;
  dasTimer += deltaMs;
  if (dasTimer < DAS_MS) return;
  arrTimer += deltaMs;
  while (arrTimer >= ARR_MS) {
    arrTimer -= ARR_MS;
    if (direction === -1) game.moveLeft();
    else game.moveRight();
  }
}

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(key)) {
    event.preventDefault();
  }
  if (event.repeat) return;

  switch (key) {
    case 'arrowleft':
      directions.add('left');
      refreshDirection();
      break;
    case 'arrowright':
      directions.add('right');
      refreshDirection();
      break;
    case 'arrowdown':
      game.setSoftDrop(true);
      break;
    case 'arrowup':
    case 'x':
      game.rotate(1);
      break;
    case 'z':
    case 'control':
      game.rotate(-1);
      break;
    case ' ':
      game.hardDrop();
      break;
    case 'c':
      game.hold();
      break;
    case 'r':
      if (game.status === 'gameover') game.reset();
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'arrowleft') {
    directions.delete('left');
    refreshDirection();
  } else if (key === 'arrowright') {
    directions.delete('right');
    refreshDirection();
  } else if (key === 'arrowdown') {
    game.setSoftDrop(false);
  }
});

window.addEventListener('blur', () => {
  directions.clear();
  direction = 0;
  game.setSoftDrop(false);
});

let lastTime = performance.now();

function frame(now: number): void {
  const deltaMs = Math.min(now - lastTime, 100);
  lastTime = now;
  updateHorizontal(deltaMs);
  game.update(deltaMs);
  renderer.render();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
