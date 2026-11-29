import { TetrisGame } from './game.js';
import { TetrisRenderer } from './renderer.js';

const DAS_MS = 160;
const ARR_MS = 45;

function requireEl<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) {
    throw new Error(`Missing required element #${id}`);
  }
  return el as T;
}

const game = new TetrisGame();
const renderer = new TetrisRenderer({
  boardCanvas: requireEl<HTMLCanvasElement>('board'),
  holdCanvas: requireEl<HTMLCanvasElement>('hold'),
  nextCanvas: requireEl<HTMLCanvasElement>('next'),
  scoreEl: requireEl('score'),
  levelEl: requireEl('level'),
  linesEl: requireEl('lines'),
  actionEl: requireEl('action'),
  overlayEl: requireEl('overlay'),
  overlayTitleEl: requireEl('overlay-title'),
  overlaySubEl: requireEl('overlay-sub'),
});

let moveDir: -1 | 0 | 1 = 0;
let dasElapsed = 0;
let arrElapsed = 0;
const pressedDirs = new Set<'left' | 'right'>();

function updateHorizontal(dtMs: number): void {
  if (moveDir === 0) {
    return;
  }
  dasElapsed += dtMs;
  if (dasElapsed < DAS_MS) {
    return;
  }
  arrElapsed += dtMs;
  while (arrElapsed >= ARR_MS) {
    arrElapsed -= ARR_MS;
    if (moveDir === -1) {
      game.moveLeft();
    } else {
      game.moveRight();
    }
  }
}

window.addEventListener('keydown', (e: KeyboardEvent) => {
  const code = e.code;
  if (
    code === 'ArrowLeft' ||
    code === 'ArrowRight' ||
    code === 'ArrowDown' ||
    code === 'ArrowUp' ||
    code === 'Space'
  ) {
    e.preventDefault();
  }

  if (e.repeat) {
    return;
  }

  const snapshot = game.getSnapshot();
  if (snapshot.gameOver) {
    if (code === 'KeyR') {
      game.reset();
      renderer.render(game.getSnapshot());
    }
    return;
  }

  switch (code) {
    case 'ArrowLeft':
      pressedDirs.add('left');
      moveDir = -1;
      dasElapsed = 0;
      arrElapsed = 0;
      game.moveLeft();
      break;
    case 'ArrowRight':
      pressedDirs.add('right');
      moveDir = 1;
      dasElapsed = 0;
      arrElapsed = 0;
      game.moveRight();
      break;
    case 'ArrowDown':
      game.setSoftDrop(true);
      game.softDropStep();
      break;
    case 'ArrowUp':
    case 'KeyX':
      game.rotateCW();
      break;
    case 'KeyZ':
    case 'ControlLeft':
      game.rotateCCW();
      break;
    case 'Space':
      game.hardDrop();
      break;
    case 'KeyC':
      game.holdPiece();
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (e: KeyboardEvent) => {
  switch (e.code) {
    case 'ArrowLeft':
      pressedDirs.delete('left');
      moveDir = pressedDirs.has('right') ? 1 : 0;
      dasElapsed = 0;
      arrElapsed = 0;
      break;
    case 'ArrowRight':
      pressedDirs.delete('right');
      moveDir = pressedDirs.has('left') ? -1 : 0;
      dasElapsed = 0;
      arrElapsed = 0;
      break;
    case 'ArrowDown':
      game.setSoftDrop(false);
      break;
    default:
      break;
  }
});

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(now - lastTime, 100);
  lastTime = now;

  updateHorizontal(dt);
  game.tick(dt);
  renderer.render(game.getSnapshot());

  requestAnimationFrame(frame);
}

renderer.render(game.getSnapshot());
requestAnimationFrame(frame);
