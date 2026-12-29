import { TetrisGame, type GameEvent } from './engine.js';
import { Renderer } from './renderer.js';

function element<T extends HTMLElement>(id: string): T {
  const result = document.getElementById(id);
  if (!result) throw new Error(`Missing element #${id}`);
  return result as T;
}

const canvas = element<HTMLCanvasElement>('board');
const holdCanvas = element<HTMLCanvasElement>('hold');
const nextCanvas = element<HTMLCanvasElement>('next');
const scoreEl = element('score');
const levelEl = element('level');
const linesEl = element('lines');
const overlay = element('overlay');
const overlayTitle = element('overlay-title');
const overlayText = element('overlay-text');
const overlayButton = element<HTMLButtonElement>('overlay-button');
const pauseButton = element<HTMLButtonElement>('pause');
const announcement = element('announcement');
const renderer = new Renderer(canvas, holdCanvas, nextCanvas);

let announcementUntil = 0;
let game: TetrisGame;

function onEvent(event: GameEvent): void {
  if (event.type === 'clear') {
    const names = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'];
    announcement.textContent = `${event.tspin ? 'T-SPIN ' : ''}${names[event.count]}`;
    announcementUntil = performance.now() + 1000;
    renderer.flash();
  } else if (event.type === 'level') {
    announcement.textContent = `LEVEL ${event.level}`;
    announcementUntil = performance.now() + 1200;
  } else if (event.type === 'restart') {
    announcement.textContent = '';
  }
  updateOverlay();
}

game = new TetrisGame(Math.random, onEvent);

function updateOverlay(): void {
  if (game.gameOver) {
    overlayTitle.textContent = 'GAME OVER';
    overlayText.textContent = `Score ${game.score.toLocaleString()} · Press R to restart`;
    overlayButton.textContent = 'Play again';
    overlayButton.dataset.action = 'restart';
    overlay.classList.remove('hidden');
  } else if (game.paused) {
    overlayTitle.textContent = 'PAUSED';
    overlayText.textContent = 'Press P or Escape to resume';
    overlayButton.textContent = 'Resume';
    overlayButton.dataset.action = 'resume';
    overlay.classList.remove('hidden');
  } else {
    overlay.classList.add('hidden');
  }
  pauseButton.textContent = game.paused ? 'Resume P' : 'Pause P';
}

function restart(): void {
  game.reset();
  canvas.focus({ preventScroll: true });
}

function togglePause(): void {
  game.togglePause();
  updateOverlay();
}

overlayButton.addEventListener('click', () => {
  if (overlayButton.dataset.action === 'restart') restart();
  else {
    togglePause();
    canvas.focus({ preventScroll: true });
  }
});
pauseButton.addEventListener('click', () => {
  togglePause();
  canvas.focus({ preventScroll: true });
});
canvas.addEventListener('pointerdown', () => canvas.focus({ preventScroll: true }));

// Delayed Auto Shift: hold a direction briefly before it starts repeating.
const held = new Set<string>();
const repeatAt = new Map<string, number>();
const DAS = 150;
const ARR = 40;
const SOFT_DROP_INTERVAL = 35;

function handleAutoRepeat(now: number): void {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) {
    if (!held.has(key)) continue;
    const due = repeatAt.get(key) ?? Infinity;
    if (now < due) continue;
    if (key === 'ArrowDown') game.softDrop();
    else game.move(key === 'ArrowLeft' ? -1 : 1, 0);
    repeatAt.set(key, now + (key === 'ArrowDown' ? SOFT_DROP_INTERVAL : ARR));
  }
}

window.addEventListener('keydown', (event) => {
  if (event.target instanceof HTMLButtonElement && (event.code === 'Space' || event.code === 'Enter')) return;
  const codes = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyZ', 'KeyX', 'KeyC', 'KeyR', 'KeyP', 'Escape', 'ControlLeft', 'ControlRight'];
  if (!codes.includes(event.code)) return;
  event.preventDefault();
  if (event.repeat) return;
  held.add(event.code);

  if (event.code === 'KeyR') {
    if (game.gameOver) restart();
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    togglePause();
    return;
  }
  if (game.gameOver || game.paused) return;

  switch (event.code) {
    case 'ArrowLeft': game.move(-1, 0); break;
    case 'ArrowRight': game.move(1, 0); break;
    case 'ArrowUp':
    case 'KeyX': game.rotate(1); break;
    case 'KeyZ':
    case 'ControlLeft':
    case 'ControlRight': game.rotate(-1); break;
    case 'ArrowDown': game.softDrop(); break;
    case 'Space': game.hardDrop(); break;
    case 'KeyC': game.hold(); break;
  }
  repeatAt.set(event.code, performance.now() + (event.code.startsWith('Arrow') ? DAS : Infinity));
});

window.addEventListener('keyup', (event) => {
  held.delete(event.code);
  repeatAt.delete(event.code);
});

function pauseIfPlaying(): void {
  held.clear();
  repeatAt.clear();
  if (!game.paused && !game.gameOver) {
    game.togglePause();
    updateOverlay();
  }
}
window.addEventListener('blur', pauseIfPlaying);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseIfPlaying();
});
window.addEventListener('resize', () => renderer.resize());

let previous = performance.now();
function frame(now: number): void {
  const delta = Math.min(now - previous, 100);
  previous = now;
  handleAutoRepeat(now);
  game.update(delta);
  renderer.draw(game);
  scoreEl.textContent = game.score.toLocaleString();
  levelEl.textContent = String(game.level);
  linesEl.textContent = String(game.lines);
  if (announcement.textContent && now > announcementUntil) announcement.textContent = '';
  requestAnimationFrame(frame);
}

updateOverlay();
renderer.draw(game);
requestAnimationFrame(frame);
