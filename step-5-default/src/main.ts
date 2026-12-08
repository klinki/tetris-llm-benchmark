import { Game, type GameEvent } from './game/game.js';
import { BoardRenderer, renderPreview } from './ui/renderer.js';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing required element #${id}.`);
  return found as T;
}

const scoreElement = element<HTMLElement>('score');
const bestElement = element<HTMLElement>('best');
const levelElement = element<HTMLElement>('level');
const linesElement = element<HTMLElement>('lines');
const statusPill = element<HTMLElement>('status-pill');
const statusText = element<HTMLElement>('status-text');
const overlay = element<HTMLElement>('game-overlay');
const overlayEyebrow = element<HTMLElement>('overlay-eyebrow');
const overlayTitle = element<HTMLElement>('overlay-title');
const overlayText = element<HTMLElement>('overlay-text');
const overlayButton = element<HTMLButtonElement>('overlay-button');
const toast = element<HTMLElement>('toast');
const holdCanvas = element<HTMLCanvasElement>('hold');
const nextCanvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('.next-piece'));

const BEST_SCORE_KEY = 'tetrisjs.best';
let bestScore = readBestScore();
let displayedScore = -1;
let displayedBest = -1;
let toastTimer: number | undefined;

function readBestScore(): number {
  try {
    const value = Number.parseInt(localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function storeBestScore(): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  } catch {
    // Storage can be unavailable in private or embedded browsing contexts.
  }
}

function showToast(message: string): void {
  window.clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('visible');
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 1500);
}

function hideToast(): void {
  window.clearTimeout(toastTimer);
  toast.classList.remove('visible');
}

function handleEvent(event: GameEvent): void {
  if (event.type === 'restart') {
    hideToast();
    return;
  }
  if (event.type === 'clear') {
    showToast(`${event.label}  +${event.points.toLocaleString()}`);
  } else if (event.type === 'level') {
    showToast(`Level ${event.level}`);
  } else if (event.type === 'gameover') {
    hideToast();
  }
  syncUI();
}

const game = new Game({ onEvent: handleEvent });

function renderStats(): void {
  if (game.score > bestScore) {
    bestScore = game.score;
    storeBestScore();
  }
  if (displayedScore !== game.score) {
    scoreElement.textContent = game.score.toLocaleString();
    displayedScore = game.score;
  }
  if (displayedBest !== bestScore) {
    bestElement.textContent = bestScore.toLocaleString();
    displayedBest = bestScore;
  }
  levelElement.textContent = String(game.level);
  linesElement.textContent = String(game.lines);
}

function syncUI(): void {
  renderStats();
  renderPreview(holdCanvas, game.held);
  nextCanvases.forEach((canvas, index) => {
    const type = game.nextPieces[index] ?? null;
    renderPreview(canvas, type);
    canvas.setAttribute('aria-label', type ? `Next piece ${index + 1}: ${type}` : `Next piece ${index + 1}: empty`);
  });

  statusPill.classList.toggle('paused', game.status === 'paused');
  statusPill.classList.toggle('gameover', game.status === 'gameover');
  statusText.textContent = game.status === 'playing' ? 'Playing' : game.status === 'paused' ? 'Paused' : 'Game over';
  overlay.hidden = game.status === 'playing';

  if (game.status === 'paused') {
    overlayEyebrow.textContent = 'Take a breath';
    overlayTitle.textContent = 'Paused';
    overlayText.textContent = 'Press P or Escape to jump back in.';
    overlayButton.textContent = 'Resume game';
  } else if (game.status === 'gameover') {
    overlayEyebrow.textContent = 'Nice run';
    overlayTitle.textContent = 'Game over';
    overlayText.textContent = `You scored ${game.score.toLocaleString()} points across ${game.lines} lines.`;
    overlayButton.textContent = 'Play again';
  }
}

type Action = 'left' | 'right' | 'rotate' | 'rotate-ccw' | 'down' | 'drop' | 'hold' | 'pause' | 'restart';

function performAction(action: Action): void {
  switch (action) {
    case 'left':
      game.moveHorizontal(-1);
      break;
    case 'right':
      game.moveHorizontal(1);
      break;
    case 'rotate':
      game.rotate(1);
      break;
    case 'rotate-ccw':
      game.rotate(-1);
      break;
    case 'down':
      game.moveDown(true);
      break;
    case 'drop':
      game.hardDrop();
      break;
    case 'hold':
      game.hold();
      break;
    case 'pause':
      game.togglePause();
      break;
    case 'restart':
      game.reset();
      hideToast();
      break;
  }
  syncUI();
}

const handledKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'a', 's', 'd', 'x', 'z', 'c', 'r', 'p',
]);

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  const isControlLeft = event.code === 'ControlLeft';
  if ((event.ctrlKey || event.metaKey || event.altKey) && !isControlLeft) return;
  if (!handledKeys.has(key) && !isControlLeft && key !== 'Escape') return;
  event.preventDefault();

  if (key === 'ArrowLeft' || key === 'a') {
    performAction('left');
  } else if (key === 'ArrowRight' || key === 'd') {
    performAction('right');
  } else if (key === 'ArrowUp' || key === 'x') {
    if (!event.repeat) performAction('rotate');
  } else if (key === 'z' || isControlLeft) {
    if (!event.repeat) performAction('rotate-ccw');
  } else if (key === 'ArrowDown' || key === 's') {
    game.setSoftDropping(true);
    if (!event.repeat) game.moveDown(true);
    syncUI();
  } else if (key === ' ') {
    if (!event.repeat) performAction('drop');
  } else if (key === 'c') {
    if (!event.repeat) performAction('hold');
  } else if (key === 'r') {
    if (!event.repeat) performAction('restart');
  } else if (key === 'p' || key === 'Escape') {
    if (!event.repeat) performAction('pause');
  }
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowDown' || event.key.toLowerCase() === 's') game.setSoftDropping(false);
});

window.addEventListener('blur', () => game.setSoftDropping(false));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.status === 'playing') game.togglePause();
});

overlayButton.addEventListener('click', () => {
  if (game.status === 'gameover') game.reset();
  else game.togglePause();
  syncUI();
});

document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
  const action = button.dataset.action;
  if (!action) return;

  if (action === 'down') {
    button.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      button.setPointerCapture(event.pointerId);
      game.setSoftDropping(true);
      game.moveDown(true);
      syncUI();
    });
    const stopSoftDrop = () => game.setSoftDropping(false);
    button.addEventListener('pointerup', stopSoftDrop);
    button.addEventListener('pointercancel', stopSoftDrop);
    button.addEventListener('lostpointercapture', stopSoftDrop);
    return;
  }

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    performAction(action as Exclude<Action, 'down'>);
  });
  button.addEventListener('click', (event) => {
    // Keyboard activation produces a click with detail 0.
    if (event.detail === 0) performAction(action as Exclude<Action, 'down'>);
  });
});

const boardCanvas = element<HTMLCanvasElement>('board');
const renderer = new BoardRenderer(boardCanvas, game);
window.addEventListener('resize', () => renderer.resize());

syncUI();
renderer.resize();

let previousTime = performance.now();
function frame(now: number): void {
  const delta = now - previousTime;
  previousTime = now;
  game.update(delta);
  renderStats();
  renderer.render();
  window.requestAnimationFrame(frame);
}
window.requestAnimationFrame(frame);
