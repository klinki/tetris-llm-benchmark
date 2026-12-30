import { COLORS, Piece, PieceType, cells } from './pieces.js';
import { Game, HEIGHT, WIDTH } from './game.js';

const canvas = document.querySelector<HTMLCanvasElement>('#board')!;
const ctx = canvas.getContext('2d')!;
const holdCanvas = document.querySelector<HTMLCanvasElement>('#hold')!;
const nextList = document.querySelector<HTMLDivElement>('#next-list')!;
const overlay = document.querySelector<HTMLDivElement>('#overlay')!;
const overlayTitle = document.querySelector<HTMLHeadingElement>('#overlay-title')!;
const overlayMessage = document.querySelector<HTMLParagraphElement>('#overlay-message')!;
const overlayButton = document.querySelector<HTMLButtonElement>('#overlay-button')!;
const pauseButton = document.querySelector<HTMLButtonElement>('#pause')!;
const soundButton = document.querySelector<HTMLButtonElement>('#sound')!;
const clearToast = document.querySelector<HTMLDivElement>('#clear-toast')!;
const scoreEl = document.querySelector<HTMLOutputElement>('#score')!;
const linesEl = document.querySelector<HTMLOutputElement>('#lines')!;
const levelEl = document.querySelector<HTMLOutputElement>('#level')!;
const bestEl = document.querySelector<HTMLOutputElement>('#best')!;
const statusText = document.querySelector<HTMLSpanElement>('#status-text')!;
const timerEl = document.querySelector<HTMLSpanElement>('#timer')!;
const progressEl = document.querySelector<HTMLDivElement>('#level-progress')!;
const progressLabel = document.querySelector<HTMLParagraphElement>('#progress-label')!;
const emptyHold = document.querySelector<HTMLSpanElement>('.empty-label')!;

const game = new Game();
let best = 0;
try { best = Number(localStorage.getItem('tetrisjs-best')) || 0; } catch { /* storage may be unavailable */ }
let soundEnabled = false;
let audio: AudioContext | null = null;
let toastTimeout = 0;

const nextCanvases = Array.from({ length: 5 }, () => {
  const box = document.createElement('div');
  box.className = 'next-piece';
  const preview = document.createElement('canvas');
  preview.width = 180;
  preview.height = 110;
  preview.setAttribute('aria-label', 'Next piece');
  box.append(preview);
  nextList.append(box);
  return preview;
});

function tone(frequency: number, duration = 0.06, type: OscillatorType = 'sine'): void {
  if (!soundEnabled) return;
  try {
    audio ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume();
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.045, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch { /* Audio is an optional enhancement. */ }
}

function drawBlock(context: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, ghost = false): void {
  const gap = Math.max(1, size * 0.055);
  const px = x * size + gap;
  const py = y * size + gap;
  const side = size - gap * 2;
  context.save();
  if (ghost) {
    context.strokeStyle = color;
    context.globalAlpha = 0.34;
    context.lineWidth = Math.max(1, size * 0.07);
    context.strokeRect(px + 2, py + 2, side - 4, side - 4);
  } else {
    const gradient = context.createLinearGradient(px, py, px, py + side);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, color + 'b8');
    context.fillStyle = gradient;
    context.beginPath();
    context.roundRect(px, py, side, side, Math.max(2, size * 0.09));
    context.fill();
    context.fillStyle = 'rgba(255,255,255,.23)';
    context.fillRect(px + side * 0.13, py + side * 0.1, side * 0.74, side * 0.08);
    context.fillStyle = 'rgba(0,0,0,.15)';
    context.fillRect(px + side * 0.13, py + side * 0.82, side * 0.74, side * 0.08);
  }
  context.restore();
}

function drawPiece(context: CanvasRenderingContext2D, piece: Piece, size: number, ghost = false): void {
  for (const { x, y } of cells(piece)) {
    if (y >= 0) drawBlock(context, x, y, size, COLORS[piece.type], ghost);
  }
}

function drawBoard(): void {
  const w = canvas.width;
  const h = canvas.height;
  const size = w / WIDTH;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#080d17';
  ctx.fillRect(0, 0, w, h);
  // Subtle grid makes cell positions easy to read without visual clutter.
  ctx.strokeStyle = 'rgba(91,110,151,.075)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < WIDTH; x++) { ctx.moveTo(x * size, 0); ctx.lineTo(x * size, h); }
  for (let y = 1; y < HEIGHT; y++) { ctx.moveTo(0, y * size); ctx.lineTo(w, y * size); }
  ctx.stroke();
  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const type = game.board[y][x];
      if (type) drawBlock(ctx, x, y, size, COLORS[type]);
    }
  }
  if (game.active) {
    const ghost = game.ghost();
    if (ghost) drawPiece(ctx, ghost, size, true);
    drawPiece(ctx, game.active, size);
  }
}

function drawPreview(context: CanvasRenderingContext2D, type: PieceType | null): void {
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  if (!type) return;
  const size = 23;
  const shape = cells({ type, rotation: 0, x: 0, y: 0 });
  const minX = Math.min(...shape.map(p => p.x));
  const maxX = Math.max(...shape.map(p => p.x));
  const minY = Math.min(...shape.map(p => p.y));
  const maxY = Math.max(...shape.map(p => p.y));
  const offsetX = (context.canvas.width - (maxX - minX + 1) * size) / 2;
  const offsetY = (context.canvas.height - (maxY - minY + 1) * size) / 2;
  context.save();
  context.translate(offsetX - minX * size, offsetY - minY * size);
  for (const { x, y } of shape) drawBlock(context, x, y, size, COLORS[type]);
  context.restore();
}

function drawPreviews(): void {
  drawPreview(holdCanvas.getContext('2d')!, game.hold);
  emptyHold.classList.toggle('hidden', game.hold !== null);
  nextCanvases.forEach((preview, i) => drawPreview(preview.getContext('2d')!, game.queue[i] ?? null));
}

function formatTime(ms: number): string {
  const seconds = Math.floor(ms / 1000);
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

function updateUI(): void {
  scoreEl.textContent = game.score.toLocaleString();
  linesEl.textContent = String(game.lines);
  levelEl.textContent = String(game.level);
  bestEl.textContent = Math.max(best, game.score).toLocaleString();
  timerEl.textContent = formatTime(game.elapsed);
  const progress = game.lines % 10;
  progressEl.style.width = `${progress * 10}%`;
  progressLabel.textContent = `${progress} / 10 lines to level ${game.level + 1}`;
  const paused = game.status === 'paused';
  const over = game.status === 'over';
  overlay.classList.toggle('hidden', !paused && !over);
  pauseButton.textContent = paused ? 'Resume' : 'Pause';
  pauseButton.disabled = over;
  if (over) {
    overlayTitle.textContent = 'Game over';
    overlayMessage.textContent = `Final score: ${game.score.toLocaleString()} · ${game.lines} lines`;
    overlayButton.textContent = 'Play again';
    statusText.textContent = 'Stack topped out';
  } else if (paused) {
    overlayTitle.textContent = 'Paused';
    overlayMessage.textContent = 'Take a breath. Your stack will wait.';
    overlayButton.textContent = 'Resume';
    statusText.textContent = 'Game paused';
  } else {
    statusText.textContent = game.elapsed === 0 ? 'Ready to play' : 'Game in progress';
  }
}

game.onEvent = (event, count) => {
  if (event === 'lines' && count) {
    clearToast.textContent = game.lastClear;
    clearToast.classList.remove('show');
    // Restart the entrance transition even during back-to-back clears.
    void clearToast.offsetWidth;
    clearToast.classList.add('show');
    clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => clearToast.classList.remove('show'), 1200);
    tone(440 + count * 80, 0.15, 'triangle');
  } else if (event === 'gameOver') {
    tone(140, 0.35, 'sawtooth');
  }
  if (game.score > best) best = game.score;
  updateUI();
  drawPreviews();
};

function saveBest(): void {
  try { localStorage.setItem('tetrisjs-best', String(best)); } catch { /* no-op */ }
}

function activate(action: string): void {
  if (game.status === 'paused') return;
  switch (action) {
    case 'left': game.move(-1); tone(180, 0.025); break;
    case 'right': game.move(1); tone(200, 0.025); break;
    case 'down': game.softDrop(); break;
    case 'rotate-left': game.rotate(-1); tone(320, 0.045); break;
    case 'rotate-right': game.rotate(1); tone(350, 0.045); break;
    case 'drop': game.hardDrop(); tone(110, 0.09, 'triangle'); break;
    case 'hold': game.holdPiece(); tone(280, 0.07); break;
  }
  updateUI();
}

function togglePause(): void {
  game.togglePause();
  updateUI();
}

const keyActions: Record<string, string> = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'down', ArrowUp: 'rotate-right',
  x: 'rotate-right', X: 'rotate-right', z: 'rotate-left', Z: 'rotate-left',
  Control: 'rotate-left', ' ': 'drop', c: 'hold', C: 'hold',
};
const held = new Set<string>();
const repeatTimers = new Map<string, number>();

function clearInput(): void {
  held.clear();
  repeatTimers.clear();
}

window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLButtonElement && (event.code === 'Space' || event.code === 'Enter')) return;
  if (event.code === 'KeyR' && game.status === 'over') { game.restart(); clearInput(); return; }
  if (event.code === 'KeyP' || event.code === 'Escape') { event.preventDefault(); togglePause(); return; }
  const action = keyActions[event.key];
  if (!action) return;
  event.preventDefault();
  if (event.repeat || held.has(event.code)) return;
  held.add(event.code);
  if (action === 'left' || action === 'right') {
    repeatTimers.set(event.code, 150);
  } else if (action === 'down') {
    repeatTimers.set(event.code, 45);
  }
  activate(action);
});

window.addEventListener('keyup', event => {
  held.delete(event.code);
  repeatTimers.delete(event.code);
});
window.addEventListener('blur', clearInput);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearInput();
    saveBest();
    if (game.status === 'playing') { game.togglePause(); updateUI(); }
  }
});

overlayButton.addEventListener('click', () => {
  if (game.status === 'over') game.restart();
  else togglePause();
  clearInput();
});
pauseButton.addEventListener('click', togglePause);
soundButton.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundButton.classList.toggle('active', soundEnabled);
  soundButton.setAttribute('aria-label', soundEnabled ? 'Mute sound' : 'Enable sound');
  soundButton.title = soundEnabled ? 'Mute sound' : 'Enable sound';
  soundButton.setAttribute('aria-pressed', String(soundEnabled));
  if (soundEnabled) tone(520, 0.1);
});

// Touch buttons share the same actions and repeat behavior as keyboard input.
const touchTimers = new Map<string, number>();
document.querySelectorAll<HTMLButtonElement>('[data-action]').forEach(button => {
  const action = button.dataset.action!;
  const start = (event: PointerEvent): void => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    activate(action);
    if (['left', 'right', 'down'].includes(action)) {
      touchTimers.set(action, action === 'down' ? 45 : 150);
    }
  };
  const stop = (): void => { touchTimers.delete(action); };
  button.addEventListener('pointerdown', start);
  button.addEventListener('pointerup', stop);
  button.addEventListener('pointercancel', stop);
  button.addEventListener('lostpointercapture', stop);
});

let lastFrame = performance.now();
function frame(now: number): void {
  const delta = now - lastFrame;
  lastFrame = now;
  game.tick(delta);
  for (const [code, remaining] of repeatTimers) {
    const next = remaining - delta;
    if (next <= 0) {
      activate(keyActions[code]);
      repeatTimers.set(code, keyActions[code] === 'down' ? 45 : 42);
    } else repeatTimers.set(code, next);
  }
  for (const [action, remaining] of touchTimers) {
    const next = remaining - delta;
    if (next <= 0) {
      activate(action);
      touchTimers.set(action, action === 'down' ? 45 : 42);
    } else touchTimers.set(action, next);
  }
  drawBoard();
  timerEl.textContent = formatTime(game.elapsed);
  requestAnimationFrame(frame);
}

drawBoard();
drawPreviews();
updateUI();
requestAnimationFrame(frame);
