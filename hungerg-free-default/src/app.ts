import { TetrisGame } from './game.js';
import { BoardRenderer, drawPiecePreview } from './renderer.js';
import type { ClearResult, Direction, GamePhase } from './types.js';

const DAS_MS = 150;
const ARR_MS = 40;
const BEST_SCORE_KEY = 'tetrisjs.best-score';
const numberFormat = new Intl.NumberFormat('en-US');

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element: ${id}`);
  return found as T;
}

const canvas = element<HTMLCanvasElement>('gameCanvas');
const holdPreview = element<HTMLCanvasElement>('holdPreview');
const nextPreviews = Array.from(document.querySelectorAll<HTMLCanvasElement>('.next-list canvas'));
const overlay = element<HTMLDivElement>('gameOverlay');
const overlayKicker = element<HTMLParagraphElement>('overlayKicker');
const overlayTitle = element<HTMLHeadingElement>('overlayTitle');
const overlayText = element<HTMLParagraphElement>('overlayText');
const overlayButton = element<HTMLButtonElement>('overlayButton');
const overlayButtonLabel = element<HTMLSpanElement>('overlayButtonLabel');
const finalScore = element<HTMLDivElement>('finalScore');
const finalScoreValue = element<HTMLElement>('finalScoreValue');
const pauseButton = element<HTMLButtonElement>('pauseButton');
const pauseLabel = element<HTMLSpanElement>('pauseLabel');
const restartButton = element<HTMLButtonElement>('restartButton');
const holdEmpty = element<HTMLSpanElement>('holdEmpty');
const holdPanel = document.querySelector<HTMLElement>('.hold-panel')!;
const stateLabel = element<HTMLSpanElement>('stateLabel');
const scoreValue = element<HTMLElement>('scoreValue');
const bestValue = element<HTMLElement>('bestValue');
const levelValue = element<HTMLElement>('levelValue');
const linesValue = element<HTMLElement>('linesValue');
const comboValue = element<HTMLElement>('comboValue');
const levelChip = element<HTMLElement>('levelChip');
const b2bBadge = element<HTMLElement>('b2bBadge');
const playState = document.querySelector<HTMLElement>('.play-state')!;
const toast = element<HTMLDivElement>('actionToast');
const liveStatus = element<HTMLParagraphElement>('liveStatus');

const game = new TetrisGame();
const renderer = new BoardRenderer(canvas);

let bestScore = readBestScore();
let previewKey = '';
let toastTimer: number | undefined;
let lastPhase: GamePhase = game.phase;

const pressedHorizontal = new Map<string, Direction>();
let horizontalDirection: Direction | null = null;
let dasTimer = 0;
let arrTimer = 0;

function readBestScore(): number {
  try {
    const value = Number.parseInt(localStorage.getItem(BEST_SCORE_KEY) ?? '0', 10);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(bestScore));
  } catch {
    // Storage may be unavailable in private browsing; the game still works.
  }
}

function setText(target: HTMLElement, value: string): void {
  if (target.textContent !== value) target.textContent = value;
}

function syncHud(): void {
  setText(scoreValue, numberFormat.format(game.score));
  setText(bestValue, numberFormat.format(bestScore));
  setText(levelValue, String(game.level));
  setText(linesValue, String(game.lines));
  setText(comboValue, game.combo < 0 ? '—' : `${game.combo + 1}×`);
  setText(levelChip, `LEVEL ${String(game.level).padStart(2, '0')}`);

  setText(b2bBadge, game.backToBack ? 'ON' : 'OFF');
  b2bBadge.classList.toggle('active', game.backToBack);
  holdPanel.classList.toggle('hold-used', !game.canHold);

  if (game.score > bestScore) {
    bestScore = game.score;
    setText(bestValue, numberFormat.format(bestScore));
  }
}

function syncPreviews(): void {
  const key = `${game.hold ?? '-'}|${game.queue.join('')}`;
  if (key === previewKey) return;
  previewKey = key;
  drawPiecePreview(holdPreview, game.hold);
  holdEmpty.hidden = game.hold !== null;
  nextPreviews.forEach((preview, index) => drawPiecePreview(preview, game.queue[index] ?? null));
}

function syncOverlay(): void {
  playState.classList.remove('playing', 'paused', 'gameover');
  pauseButton.disabled = game.phase !== 'playing' && game.phase !== 'paused';
  setText(pauseLabel, game.phase === 'paused' ? 'Resume' : 'Pause');
  pauseButton.setAttribute('aria-label', game.phase === 'paused' ? 'Resume game' : 'Pause game');

  const labels: Record<GamePhase, string> = {
    ready: 'Ready',
    playing: 'Playing',
    paused: 'Paused',
    gameover: 'Game over',
  };
  setText(stateLabel, labels[game.phase]);
  if (game.phase !== 'ready') playState.classList.add(game.phase);
  if (lastPhase !== game.phase) {
    liveStatus.textContent = `${labels[game.phase]}. Score ${numberFormat.format(game.score)}.`;
    lastPhase = game.phase;
  }

  if (game.phase === 'playing') {
    overlay.hidden = true;
    return;
  }

  overlay.hidden = false;
  finalScore.hidden = game.phase !== 'gameover';
  if (game.phase === 'ready') {
    setText(overlayKicker, 'STACK. CLEAR. REPEAT.');
    setText(overlayTitle, 'Ready to play?');
    overlayText.innerHTML = 'Seven pieces. Endless possibilities.<br />How high can you climb?';
    setText(overlayButtonLabel, 'Start game');
  } else if (game.phase === 'paused') {
    setText(overlayKicker, 'TAKE A BREATHER');
    setText(overlayTitle, 'Game paused');
    overlayText.innerHTML = 'Your stack will be right here.<br />Ready when you are.';
    setText(overlayButtonLabel, 'Resume game');
  } else {
    setText(overlayKicker, 'GAME OVER');
    setText(overlayTitle, 'Nice stack.');
    overlayText.textContent = `${numberFormat.format(game.lines)} lines cleared · Level ${game.level}`;
    setText(finalScoreValue, numberFormat.format(game.score));
    setText(overlayButtonLabel, 'Play again');
  }
}

function showToast(message: string): void {
  if (toastTimer !== undefined) window.clearTimeout(toastTimer);
  setText(toast, message);
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');
  toastTimer = window.setTimeout(() => {
    toast.classList.remove('show');
    toastTimer = undefined;
  }, 1300);
}

function clearLabel(result: ClearResult): string {
  if (result.perfectClear) return 'PERFECT CLEAR';
  if (result.spin === 'full') return `T-SPIN ${['', 'SINGLE', 'DOUBLE', 'TRIPLE'][result.lines] ?? ''}`.trim();
  if (result.spin === 'mini') return 'MINI T-SPIN';
  return ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS!'][result.lines] ?? '';
}

game.on((event) => {
  if (event.type === 'clear' && event.result && event.result.lines > 0) {
    renderer.flashRows(event.result.rows);
    const prefix = event.result.backToBack ? 'B2B · ' : '';
    showToast(`${prefix}${clearLabel(event.result)} · +${numberFormat.format(event.result.points)}`);
    liveStatus.textContent = `${clearLabel(event.result)}. ${numberFormat.format(event.result.points)} points.`;
  } else if (event.type === 'lock' && event.result && event.result.spin !== 'none' && event.result.lines === 0) {
    showToast(`${clearLabel(event.result)} · +${numberFormat.format(event.result.points)}`);
  } else if (event.type === 'levelup') {
    liveStatus.textContent = `Level ${game.level}.`;
  }
  syncHud();
  if (event.type === 'lock' || event.type === 'gameover') saveBestScore();
  syncOverlay();
  syncPreviews();
});

function startGame(): void {
  releaseAllInputs();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  game.start();
  syncHud();
  syncOverlay();
  syncPreviews();
}

function togglePause(): void {
  if (game.phase !== 'playing' && game.phase !== 'paused') return;
  releaseAllInputs();
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  game.togglePause();
  syncHud();
  syncOverlay();
}

overlayButton.addEventListener('click', () => {
  if (game.phase === 'paused') togglePause();
  else startGame();
});
pauseButton.addEventListener('click', togglePause);
restartButton.addEventListener('click', startGame);

function beginHorizontal(direction: Direction, source: string): void {
  pressedHorizontal.delete(source);
  pressedHorizontal.set(source, direction);
  if (horizontalDirection !== direction) {
    horizontalDirection = direction;
    dasTimer = 0;
    arrTimer = 0;
    game.moveHorizontal(direction);
  }
}

function endHorizontal(source: string): void {
  pressedHorizontal.delete(source);
  const remaining = Array.from(pressedHorizontal.values()).at(-1) ?? null;
  if (remaining !== horizontalDirection) {
    horizontalDirection = remaining;
    dasTimer = 0;
    arrTimer = 0;
    if (remaining) game.moveHorizontal(remaining);
  }
}

function releaseAllInputs(): void {
  pressedHorizontal.clear();
  horizontalDirection = null;
  dasTimer = 0;
  arrTimer = 0;
  game.setSoftDropping(false);
  document.querySelectorAll<HTMLButtonElement>('.touch-controls button.pressed').forEach((button) => {
    button.classList.remove('pressed');
  });
}

function updateHorizontal(deltaMs: number): void {
  if (!horizontalDirection || game.phase !== 'playing') return;
  dasTimer += deltaMs;
  if (dasTimer < DAS_MS) return;
  arrTimer += deltaMs;
  if (arrTimer < ARR_MS) return;
  const moves = Math.floor(arrTimer / ARR_MS);
  arrTimer %= ARR_MS;
  for (let index = 0; index < moves; index += 1) game.moveHorizontal(horizontalDirection);
}

const controlledKeys = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space',
  'KeyX', 'KeyZ', 'KeyC', 'KeyP', 'KeyR', 'Escape', 'ControlLeft', 'ControlRight', 'Enter',
]);

window.addEventListener('keydown', (event) => {
  if (!controlledKeys.has(event.code)) return;
  const targetIsButton = event.target instanceof HTMLButtonElement;
  if (targetIsButton && (event.code === 'Enter' || event.code === 'Space')) return;
  if ((event.ctrlKey || event.metaKey || event.altKey) && event.code !== 'ControlLeft' && event.code !== 'ControlRight') return;
  event.preventDefault();
  if (event.repeat) return;

  if (event.code === 'ArrowLeft') {
    beginHorizontal(-1, event.code);
    return;
  }
  if (event.code === 'ArrowRight') {
    beginHorizontal(1, event.code);
    return;
  }
  if (event.code === 'ArrowDown') {
    game.setSoftDropping(true);
    return;
  }
  if (event.code === 'ArrowUp' || event.code === 'KeyX') {
    game.rotate(1);
    return;
  }
  if (event.code === 'KeyZ' || event.code === 'ControlLeft' || event.code === 'ControlRight') {
    game.rotate(-1);
    return;
  }
  if (event.code === 'Space') {
    if (game.phase === 'playing') game.hardDrop();
    else if (game.phase !== 'paused') startGame();
    else togglePause();
    return;
  }
  if (event.code === 'KeyC') {
    game.holdPiece();
    return;
  }
  if (event.code === 'KeyP' || event.code === 'Escape') {
    togglePause();
    return;
  }
  if (event.code === 'KeyR' || event.code === 'Enter') {
    if (game.phase === 'paused') togglePause();
    else startGame();
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') {
    endHorizontal(event.code);
  }
  if (event.code === 'ArrowDown') game.setSoftDropping(false);
});

function runTouchAction(action: string, button: HTMLButtonElement): void {
  if (action === 'left') beginHorizontal(-1, `pointer-${button.dataset.pointerId ?? 'left'}`);
  else if (action === 'right') beginHorizontal(1, `pointer-${button.dataset.pointerId ?? 'right'}`);
  else if (action === 'soft') game.setSoftDropping(true);
  else if (action === 'hard') game.hardDrop();
  else if (action === 'hold') game.holdPiece();
  else if (action === 'rotate-cw') game.rotate(1);
  else if (action === 'rotate-ccw') game.rotate(-1);
}

function endTouchAction(action: string, button: HTMLButtonElement): void {
  if (action === 'left' || action === 'right') endHorizontal(`pointer-${button.dataset.pointerId ?? action}`);
  if (action === 'soft') game.setSoftDropping(false);
}

document.querySelectorAll<HTMLButtonElement>('.touch-controls button').forEach((button) => {
  const action = button.dataset.action!;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.dataset.pointerId = String(event.pointerId);
    button.setPointerCapture(event.pointerId);
    button.classList.add('pressed');
    runTouchAction(action, button);
  });
  const release = (event: PointerEvent): void => {
    if (button.dataset.pointerId !== String(event.pointerId)) return;
    button.classList.remove('pressed');
    endTouchAction(action, button);
    delete button.dataset.pointerId;
  };
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
  button.addEventListener('contextmenu', (event) => event.preventDefault());
});

window.addEventListener('blur', () => {
  releaseAllInputs();
  if (game.phase === 'playing') {
    game.togglePause();
    syncOverlay();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') {
    releaseAllInputs();
    game.togglePause();
    syncOverlay();
  }
});

window.addEventListener('resize', () => {
  previewKey = '';
  syncPreviews();
});

let previousTime = performance.now();
function frame(now: number): void {
  const delta = Math.min(100, Math.max(0, now - previousTime));
  previousTime = now;
  updateHorizontal(delta);
  game.update(delta);
  renderer.draw(game, now);
  syncHud();
  window.requestAnimationFrame(frame);
}

syncHud();
syncOverlay();
syncPreviews();
window.requestAnimationFrame(frame);
