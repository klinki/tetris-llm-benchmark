import { TetrisGame } from './game.js';
import { BoardRenderer, renderPreview } from './renderer.js';

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing UI element: #${id}`);
  return found as T;
}

const boardCanvas = element<HTMLCanvasElement>('game-board');
const holdCanvas = element<HTMLCanvasElement>('hold-canvas');
const nextCanvases = Array.from({ length: 5 }, (_, index) => element<HTMLCanvasElement>(`next-${index}`));
const scoreElement = element('score');
const bestScoreElement = element('best-score');
const linesElement = element('lines');
const levelElement = element('level');
const levelBadgeElement = element('level-badge');
const timeElement = element('time');
const comboElement = element('combo-label');
const progressElement = element<HTMLSpanElement>('level-progress-bar');
const progressLabel = element('progress-label');
const holdPlaceholder = element('hold-placeholder');
const pauseButton = element<HTMLButtonElement>('pause-button');
const pauseLabel = element('pause-label');
const statusLabel = element('status-label');
const statusText = statusLabel.querySelector('span')!;
const overlay = element('game-overlay');
const overlayKicker = element('overlay-kicker');
const overlayTitle = element('overlay-title');
const overlayMessage = element('overlay-message');
const overlayScore = element('overlay-score');
const overlayResume = element<HTMLButtonElement>('overlay-resume');
const overlayRestart = element<HTMLButtonElement>('overlay-restart');
const toast = element('event-toast');
const helpModal = element('help-modal');
const helpButton = element<HTMLButtonElement>('help-button');

const game = new TetrisGame();
const renderer = new BoardRenderer(boardCanvas);
const numberFormatter = new Intl.NumberFormat('en-US');
let bestScore = readBestScore();
let previousQueue = '';
let previousHold: string | null | undefined;
let previousEventId = 0;
let previousFrame = performance.now();
let pausedBeforeHelp = false;
let toastTimeout = 0;

function readBestScore(): number {
  try {
    const saved = Number.parseInt(localStorage.getItem('tetrisjs-best') || '0', 10);
    return Number.isFinite(saved) ? Math.max(0, saved) : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(): void {
  try {
    localStorage.setItem('tetrisjs-best', String(bestScore));
  } catch {
    // Storage can be disabled in private browsing; the current session still works.
  }
}

function formatScore(score: number): string {
  return numberFormatter.format(score);
}

function formatTime(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function showEvent(text: string): void {
  window.clearTimeout(toastTimeout);
  toast.classList.remove('show');
  // Restart the CSS animation even when two clears happen in quick succession.
  void toast.offsetWidth;
  toast.textContent = text;
  toast.classList.add('show');
  toastTimeout = window.setTimeout(() => toast.classList.remove('show'), 1750);
}

function updatePreviews(): void {
  const queueSignature = game.queue.join('');
  if (queueSignature !== previousQueue) {
    nextCanvases.forEach((canvas, index) => renderPreview(canvas, game.queue[index] || null, index === 0 ? 21 : 16));
    previousQueue = queueSignature;
  }
  if (game.held !== previousHold) {
    renderPreview(holdCanvas, game.held, 20);
    holdPlaceholder.hidden = game.held !== null;
    previousHold = game.held;
  }
}

function updateOverlay(): void {
  if (game.gameOver) {
    overlay.hidden = false;
    overlayKicker.textContent = 'THE STACK REACHED THE TOP';
    overlayTitle.textContent = 'GAME OVER';
    overlayMessage.textContent = 'Good run. One more shot at a personal best?';
    overlayScore.hidden = false;
    overlayScore.textContent = `${formatScore(game.score)} PTS  ·  ${game.lines} LINES`;
    overlayResume.hidden = true;
    overlayRestart.hidden = false;
  } else if (game.paused) {
    overlay.hidden = false;
    overlayKicker.textContent = 'TAKE A BREATH';
    overlayTitle.textContent = 'PAUSED';
    overlayMessage.textContent = 'Your stack is waiting for you.';
    overlayScore.hidden = true;
    overlayResume.hidden = false;
    overlayRestart.hidden = false;
  } else {
    overlay.hidden = true;
  }
}

function updateUI(): void {
  if (game.score > bestScore) {
    bestScore = game.score;
    saveBestScore();
  }
  scoreElement.textContent = formatScore(game.score);
  bestScoreElement.textContent = formatScore(bestScore);
  linesElement.textContent = String(game.lines);
  levelElement.textContent = String(game.level).padStart(2, '0');
  levelBadgeElement.textContent = String(game.level).padStart(2, '0');
  timeElement.textContent = formatTime(game.elapsed);
  const levelProgress = game.lines % 10;
  progressElement.style.width = `${levelProgress * 10}%`;
  progressLabel.textContent = `${levelProgress} / 10`;
  comboElement.textContent = game.combo > 0
    ? `COMBO ×${game.combo}`
    : game.backToBack ? 'B2B ACTIVE' : game.lines > 0 ? 'KEEP GOING' : 'READY';

  pauseLabel.textContent = game.paused ? 'RESUME' : 'PAUSE';
  pauseButton.disabled = game.gameOver;
  statusLabel.classList.toggle('is-paused', game.paused && !game.gameOver);
  statusLabel.classList.toggle('is-over', game.gameOver);
  statusText.textContent = game.gameOver ? 'GAME OVER' : game.paused ? 'PAUSED' : 'LIVE GAME';

  updatePreviews();
  updateOverlay();
  if (game.lastEvent && game.lastEvent.id !== previousEventId) {
    if (game.lastEvent.kind === 'clear') showEvent(game.lastEvent.text);
    previousEventId = game.lastEvent.id;
  }
}

function restart(): void {
  game.reset();
  previousQueue = '';
  previousHold = undefined;
  previousEventId = 0;
  toast.classList.remove('show');
  previousFrame = performance.now();
  updateUI();
  boardCanvas.focus({ preventScroll: true });
}

function togglePause(): void {
  game.togglePause();
  previousFrame = performance.now();
  updateUI();
}

function openHelp(): void {
  pausedBeforeHelp = game.paused;
  game.pause();
  helpModal.hidden = false;
  element<HTMLButtonElement>('close-help').focus({ preventScroll: true });
}

function closeHelp(): void {
  helpModal.hidden = true;
  if (!pausedBeforeHelp && !game.gameOver) game.resume();
  previousFrame = performance.now();
  helpButton.focus({ preventScroll: true });
  updateUI();
}

type GameAction = 'left' | 'right' | 'rotate' | 'rotate-ccw' | 'down' | 'drop' | 'hold';

function performAction(action: GameAction): void {
  if (!helpModal.hidden || game.gameOver) return;
  switch (action) {
    case 'left': game.moveLeft(); break;
    case 'right': game.moveRight(); break;
    case 'rotate': game.rotateClockwise(); break;
    case 'rotate-ccw': game.rotateCounterClockwise(); break;
    case 'down': game.softDrop(); break;
    case 'drop': game.hardDrop(); break;
    case 'hold': game.holdPiece(); break;
  }
  updateUI();
}

const controlledKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ', 'Spacebar']);

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (controlledKeys.has(event.key) || event.code === 'Space') event.preventDefault();

  if (!helpModal.hidden) {
    if (key === 'escape') closeHelp();
    return;
  }
  if (event.metaKey || event.altKey) return;

  if (key === 'escape' || key === 'p') {
    if (!event.repeat) togglePause();
    return;
  }
  if (key === 'enter' && game.paused && !game.gameOver) {
    if (!event.repeat) togglePause();
    return;
  }
  if (key === 'r') {
    if (!event.repeat && game.gameOver) restart();
    return;
  }
  if (game.paused || game.gameOver) return;

  switch (event.code === 'Space' ? 'space' : key) {
    case 'arrowleft': game.moveLeft(); break;
    case 'arrowright': game.moveRight(); break;
    case 'arrowup':
    case 'x':
      if (!event.repeat) game.rotateClockwise();
      break;
    case 'z':
      if (!event.repeat) game.rotateCounterClockwise();
      break;
    case 'control':
      if (!event.repeat && event.location === KeyboardEvent.DOM_KEY_LOCATION_LEFT) game.rotateCounterClockwise();
      break;
    case 'arrowdown':
      game.setSoftDrop(true);
      if (!event.repeat) game.softDrop();
      break;
    case 'space':
      if (!event.repeat) game.hardDrop();
      break;
    case 'c':
      if (!event.repeat) game.holdPiece();
      break;
    default:
      return;
  }
  updateUI();
});

window.addEventListener('keyup', (event) => {
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    game.setSoftDrop(false);
  }
});

window.addEventListener('blur', () => game.setSoftDrop(false));
document.addEventListener('visibilitychange', () => {
  game.setSoftDrop(false);
  if (document.hidden && !game.gameOver && helpModal.hidden) {
    game.pause();
    updateUI();
  }
});

pauseButton.addEventListener('click', togglePause);
overlayResume.addEventListener('click', togglePause);
overlayRestart.addEventListener('click', restart);
helpButton.addEventListener('click', openHelp);
element<HTMLButtonElement>('close-help').addEventListener('click', closeHelp);
element<HTMLButtonElement>('help-done').addEventListener('click', closeHelp);
document.querySelector('[data-close-help]')?.addEventListener('click', closeHelp);

document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
  button.addEventListener('click', () => performAction(button.dataset.action as GameAction));
});

// Helpful for browser-based smoke tests and debugging without coupling the UI to the engine.
Object.assign(window, { tetris: game });

function frame(now: number): void {
  const elapsed = Math.min(100, Math.max(0, now - previousFrame));
  previousFrame = now;
  game.update(elapsed);
  renderer.render(game);
  updateUI();
  requestAnimationFrame(frame);
}

updateUI();
requestAnimationFrame(frame);
