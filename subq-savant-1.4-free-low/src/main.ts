import { Game } from './game.js';
import { Renderer } from './renderer.js';

const canvas = (id: string): HTMLCanvasElement => {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLCanvasElement)) throw new Error(`Missing canvas #${id}`);
  return element;
};

const element = (id: string): HTMLElement => {
  const target = document.getElementById(id);
  if (!target) throw new Error(`Missing element #${id}`);
  return target;
};

const game = new Game();
const renderer = new Renderer(
  canvas('board'),
  canvas('hold'),
  canvas('next'),
  element('score'),
  element('lines'),
  element('level'),
);

const DAS = 150; // delay before horizontal auto-repeat
const ARR = 40; // auto-repeat rate

let heldDirection: -1 | 0 | 1 = 0;
let dasTimer = 0;
let arrTimer = 0;

const repeat = (dt: number): void => {
  if (heldDirection === 0) return;
  dasTimer += dt;
  if (dasTimer < DAS) return;
  arrTimer += dt;
  while (arrTimer >= ARR) {
    arrTimer -= ARR;
    if (heldDirection === -1) game.moveLeft();
    else game.moveRight();
  }
};

const setDirection = (direction: -1 | 0 | 1): void => {
  if (heldDirection === direction) return;
  heldDirection = direction;
  dasTimer = 0;
  arrTimer = 0;
  if (direction === -1) game.moveLeft();
  if (direction === 1) game.moveRight();
};

window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(code)) event.preventDefault();

  if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(code) && event.repeat) return;

  switch (code) {
    case 'ArrowLeft':
      setDirection(-1);
      break;
    case 'ArrowRight':
      setDirection(1);
      break;
    case 'ArrowDown':
      game.setSoftDrop(true);
      break;
    case 'ArrowUp':
    case 'KeyX':
      game.rotate(1);
      break;
    case 'KeyZ':
    case 'ControlLeft':
      game.rotate(-1);
      break;
    case 'Space':
      game.hardDrop();
      break;
    case 'KeyC':
      game.hold();
      break;
    case 'KeyR':
      if (game.gameOver) game.reset();
      break;
  }
});

window.addEventListener('keyup', (event) => {
  switch (event.code) {
    case 'ArrowLeft':
      if (heldDirection === -1) setDirection(0);
      break;
    case 'ArrowRight':
      if (heldDirection === 1) setDirection(0);
      break;
    case 'ArrowDown':
      game.setSoftDrop(false);
      break;
  }
});

window.addEventListener('blur', () => {
  heldDirection = 0;
  game.setSoftDrop(false);
});

let last = performance.now();
const frame = (now: number): void => {
  const dt = Math.min(now - last, 100);
  last = now;
  repeat(dt);
  game.update(dt);
  renderer.draw(game);
  requestAnimationFrame(frame);
};

requestAnimationFrame(frame);
