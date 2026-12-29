import { SoundEngine } from './audio.js';
import { TetrisGame } from './game.js';
import { GameRenderer } from './renderer.js';
import type { GameEvent } from './types.js';

function element<T extends HTMLElement>(selector: string): T {
  const found = document.querySelector<T>(selector);
  if (!found) throw new Error(`Missing required element: ${selector}`);
  return found;
}

function canvasElement(selector: string): HTMLCanvasElement {
  const found = document.querySelector<HTMLCanvasElement>(selector);
  if (!found) throw new Error(`Missing required canvas: ${selector}`);
  return found;
}

function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The game remains fully playable when storage is unavailable.
  }
}

const BEST_KEY = 'tetrisjs.best';
const SOUND_KEY = 'tetrisjs.sound';
const storedBest = Number.parseInt(readStorage(BEST_KEY) ?? '0', 10);
let bestScore = Number.isFinite(storedBest) ? storedBest : 0;

const sound = new SoundEngine();
sound.enabled = readStorage(SOUND_KEY) !== 'off';

const scoreValue = element<HTMLElement>('#score-value');
const levelValue = element<HTMLElement>('#level-value');
const linesValue = element<HTMLElement>('#lines-value');
const bestValue = element<HTMLElement>('#best-value');
const statusPill = element<HTMLElement>('#status-pill');
const statusText = element<HTMLElement>('#status-text');
const overlay = element<HTMLElement>('#game-overlay');
const overlayKicker = element<HTMLElement>('#overlay-kicker');
const overlayTitle = element<HTMLElement>('#overlay-title');
const overlayCopy = element<HTMLElement>('#overlay-copy');
const overlayAction = element<HTMLButtonElement>('#overlay-action');
const pauseButton = element<HTMLButtonElement>('#pause-button');
const soundButton = element<HTMLButtonElement>('#sound-toggle');
const soundLabel = element<HTMLElement>('#sound-label');
const holdPanel = element<HTMLElement>('#hold-panel');
const boardFrame = element<HTMLElement>('#board-frame');
const announcer = element<HTMLElement>('#announcer');

const nextCanvases = Array.from(document.querySelectorAll<HTMLCanvasElement>('[data-next]'));
const renderer = new GameRenderer(
  canvasElement('#board-canvas'),
  canvasElement('#hold-canvas'),
  nextCanvases,
);

const game = new TetrisGame({ onEvent: handleGameEvent });
let keyboardSoftDrop = false;
let pointerSoftDrop = false;

function saveBestScore(): void {
  if (game.score <= bestScore) return;
  bestScore = game.score;
  writeStorage(BEST_KEY, String(bestScore));
}

function updateStats(): void {
  scoreValue.textContent = game.score.toLocaleString('en-US');
  levelValue.textContent = String(game.level);
  linesValue.textContent = String(game.lines);
  bestValue.textContent = bestScore.toLocaleString('en-US');
  holdPanel.classList.toggle('is-used', !game.canHold && game.status !== 'ready');
}

function syncOverlay(): void {
  const isPlaying = game.status === 'playing';
  overlay.classList.toggle('is-hidden', isPlaying);
  overlay.setAttribute('aria-hidden', String(isPlaying));
  statusPill.dataset.status = game.status;
  pauseButton.disabled = game.status === 'ready' || game.status === 'gameover';
  pauseButton.textContent = game.status === 'paused' ? '▶' : 'Ⅱ';
  pauseButton.setAttribute('aria-label', game.status === 'paused' ? 'Resume game' : 'Pause game');

  if (game.status === 'ready') {
    statusText.textContent = 'Ready';
    overlayKicker.textContent = 'Ready to play';
    overlayTitle.textContent = 'Find your flow.';
    overlayCopy.textContent = 'Stack the pieces, clear the lines, and chase your best score.';
    overlayAction.textContent = 'Start game';
  } else if (game.status === 'paused') {
    statusText.textContent = 'Paused';
    overlayKicker.textContent = 'Paused';
    overlayTitle.textContent = 'Take a breather.';
    overlayCopy.textContent = 'Your stack will be right here when you get back.';
    overlayAction.textContent = 'Resume';
  } else if (game.status === 'gameover') {
    statusText.textContent = 'Game over';
    overlayKicker.textContent = 'Game over';
    overlayTitle.textContent = game.score >= bestScore && game.score > 0 ? 'New best!' : 'Nice run.';
    overlayCopy.textContent = `You scored ${game.score.toLocaleString('en-US')} points and cleared ${game.lines} ${game.lines === 1 ? 'line' : 'lines'}.`;
    overlayAction.textContent = 'Play again';
  } else {
    statusText.textContent = 'Playing';
  }
  updateStats();
}

function updateSoundButton(): void {
  soundLabel.textContent = sound.enabled ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(sound.enabled));
  soundButton.classList.toggle('is-muted', !sound.enabled);
}

function animateBoard(className: string): void {
  boardFrame.classList.remove(className);
  void boardFrame.offsetWidth;
  boardFrame.classList.add(className);
}

function handleGameEvent(event: GameEvent): void {
  switch (event.type) {
    case 'start':
      saveBestScore();
      syncOverlay();
      announcer.textContent = 'Game started.';
      sound.play('start');
      break;
    case 'update':
      saveBestScore();
      updateStats();
      break;
    case 'rotate':
      sound.play('rotate');
      break;
    case 'hold':
      sound.play('hold');
      updateStats();
      break;
    case 'drop':
      sound.play('drop');
      animateBoard('hard-drop');
      break;
    case 'lock':
      if (event.result) {
        sound.play(event.result.lines === 4 ? 'tetris' : 'clear');
        if (event.result.lines === 4) animateBoard('tetris-clear');
        announcer.textContent = `${event.result.lines} ${event.result.lines === 1 ? 'line' : 'lines'} cleared. Plus ${event.result.points} points.`;
      } else {
        sound.play('lock');
      }
      saveBestScore();
      updateStats();
      break;
    case 'levelup':
      sound.play('levelup');
      announcer.textContent = `Level ${event.level}.`;
      break;
    case 'pause':
    case 'resume':
      syncOverlay();
      break;
    case 'gameover':
      saveBestScore();
      syncOverlay();
      sound.play('gameover');
      announcer.textContent = `Game over. Final score ${event.score}.`;
      break;
  }
}

function startOrResume(): void {
  sound.unlock();
  if (game.status === 'paused') game.resume();
  else if (game.status !== 'playing') game.start();
}

overlayAction.addEventListener('click', startOrResume);
pauseButton.addEventListener('click', () => {
  sound.unlock();
  game.togglePause();
});
soundButton.addEventListener('click', () => {
  sound.setEnabled(!sound.enabled);
  writeStorage(SOUND_KEY, sound.enabled ? 'on' : 'off');
  updateSoundButton();
  if (sound.enabled) sound.play('rotate');
});

const handledKeys = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyX',
  'KeyZ',
  'ControlLeft',
  'ControlRight',
  'KeyC',
  'KeyR',
  'KeyP',
  'Escape',
  'Enter',
]);

window.addEventListener('keydown', (event) => {
  if (event.metaKey || event.altKey || !handledKeys.has(event.code)) return;
  event.preventDefault();
  sound.unlock();

  if (event.code === 'Enter' && game.status !== 'playing') {
    if (!event.repeat) startOrResume();
    return;
  }
  if (event.code === 'KeyR' && game.status === 'gameover') {
    if (!event.repeat) game.start();
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    if (!event.repeat) game.togglePause();
    return;
  }
  if (game.status !== 'playing') return;

  switch (event.code) {
    case 'ArrowLeft':
      game.move(-1);
      break;
    case 'ArrowRight':
      game.move(1);
      break;
    case 'ArrowDown':
      keyboardSoftDrop = true;
      game.softDropStep();
      break;
    case 'ArrowUp':
    case 'KeyX':
      if (!event.repeat) game.rotate(1);
      break;
    case 'KeyZ':
    case 'ControlLeft':
    case 'ControlRight':
      if (!event.repeat) game.rotate(-1);
      break;
    case 'Space':
      if (!event.repeat) game.hardDrop();
      break;
    case 'KeyC':
      if (!event.repeat) game.holdPiece();
      break;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowDown') keyboardSoftDrop = false;
});

window.addEventListener('blur', () => {
  keyboardSoftDrop = false;
  pointerSoftDrop = false;
  clearTouchRepeat();
  if (game.status === 'playing') game.pause();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.status === 'playing') game.pause();
});

type TouchAction = 'left' | 'right' | 'rotate-cw' | 'rotate-ccw' | 'soft-drop' | 'hard-drop' | 'hold';

function runAction(action: TouchAction): void {
  switch (action) {
    case 'left':
      game.move(-1);
      break;
    case 'right':
      game.move(1);
      break;
    case 'rotate-cw':
      game.rotate(1);
      break;
    case 'rotate-ccw':
      game.rotate(-1);
      break;
    case 'soft-drop':
      game.softDropStep();
      break;
    case 'hard-drop':
      game.hardDrop();
      break;
    case 'hold':
      game.holdPiece();
      break;
  }
}

let repeatTimeout: number | null = null;
let repeatInterval: number | null = null;

function clearTouchRepeat(): void {
  if (repeatTimeout !== null) window.clearTimeout(repeatTimeout);
  if (repeatInterval !== null) window.clearInterval(repeatInterval);
  repeatTimeout = null;
  repeatInterval = null;
}

const touchButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-action]'));
for (const button of touchButtons) {
  const action = button.dataset.action as TouchAction;

  const release = () => {
    button.classList.remove('is-pressed');
    clearTouchRepeat();
    if (action === 'soft-drop') pointerSoftDrop = false;
  };

  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    sound.unlock();
    if (game.status !== 'playing') return;
    button.classList.add('is-pressed');
    button.setPointerCapture(event.pointerId);
    clearTouchRepeat();
    runAction(action);

    if (action === 'soft-drop') {
      pointerSoftDrop = true;
    } else if (action === 'left' || action === 'right') {
      repeatTimeout = window.setTimeout(() => {
        repeatInterval = window.setInterval(() => runAction(action), 55);
      }, 150);
    }
  });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('click', (event) => {
    // Keyboard activation produces a click with detail 0; pointer input is
    // handled above so it does not trigger the action twice.
    if (event.detail === 0 && game.status === 'playing') runAction(action);
  });
}

updateSoundButton();
syncOverlay();

let previousTime = performance.now();
function frame(time: number): void {
  const delta = Math.min(time - previousTime, 100);
  previousTime = time;
  game.update(delta, keyboardSoftDrop || pointerSoftDrop);
  renderer.draw(game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
