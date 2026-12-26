// Browser front end: canvas rendering, keyboard/touch input, game loop.

import { Game, HIDDEN_ROWS, VISIBLE_HEIGHT, BOARD_WIDTH } from './game.js';
import { COLORS, getCells, type PieceType } from './pieces.js';

const CELL = 30;
const DAS_MS = 150;
const ARR_MS = 40;

const boardCanvas = document.getElementById('board') as HTMLCanvasElement;
const holdCanvas = document.getElementById('hold') as HTMLCanvasElement;
const nextCanvas = document.getElementById('next') as HTMLCanvasElement;
const scoreEl = document.getElementById('score') as HTMLElement;
const levelEl = document.getElementById('level') as HTMLElement;
const linesEl = document.getElementById('lines') as HTMLElement;
const timeEl = document.getElementById('time') as HTMLElement;
const messageEl = document.getElementById('message') as HTMLElement;
const overlayEl = document.getElementById('overlay') as HTMLElement;
const overlayTitleEl = document.getElementById('overlay-title') as HTMLElement;
const overlayTextEl = document.getElementById('overlay-text') as HTMLElement;
const holdPanelEl = document.getElementById('hold-panel') as HTMLElement;

const game = new Game();
let paused = false;
let shownLabel = '';
let labelExpiresAt = 0;

// --- Input state -----------------------------------------------------------
const heldDirections: number[] = []; // stack of -1 / 1, most recent last
let dasStartMs: number | null = null;
let arrAccumulatorMs = 0;
let activeDirection = 0;
const softDropHeld = new Set<string>();

function pressDirection(dir: number): void {
  game.move(dir);
  if (!heldDirections.includes(dir)) heldDirections.push(dir);
  activeDirection = dir;
  dasStartMs = performance.now();
  arrAccumulatorMs = 0;
}

function releaseDirection(dir: number): void {
  const index = heldDirections.indexOf(dir);
  if (index >= 0) heldDirections.splice(index, 1);
  activeDirection = heldDirections[heldDirections.length - 1] ?? 0;
  dasStartMs = activeDirection !== 0 ? performance.now() : null;
  arrAccumulatorMs = 0;
}

function handleAutoRepeat(now: number): void {
  if (activeDirection === 0 || dasStartMs === null) return;
  const heldMs = now - dasStartMs;
  if (heldMs < DAS_MS) return;
  arrAccumulatorMs += 16;
  while (arrAccumulatorMs >= ARR_MS) {
    arrAccumulatorMs -= ARR_MS;
    game.move(activeDirection);
  }
}

function restart(): void {
  game.reset();
  paused = false;
  heldDirections.length = 0;
  activeDirection = 0;
  dasStartMs = null;
  shownLabel = '';
}

window.addEventListener('keydown', (event) => {
  switch (event.code) {
    case 'ArrowLeft':
      event.preventDefault();
      if (!event.repeat) pressDirection(-1);
      break;
    case 'ArrowRight':
      event.preventDefault();
      if (!event.repeat) pressDirection(1);
      break;
    case 'ArrowDown':
      event.preventDefault();
      softDropHeld.add(event.code);
      break;
    case 'ArrowUp':
    case 'KeyX':
      event.preventDefault();
      if (!event.repeat && !paused) game.rotate(1);
      break;
    case 'KeyZ':
    case 'ControlLeft':
    case 'ControlRight':
      event.preventDefault();
      if (!event.repeat && !paused) game.rotate(-1);
      break;
    case 'Space':
      event.preventDefault();
      if (!event.repeat && !paused) game.hardDrop();
      break;
    case 'KeyC':
      if (!event.repeat && !paused) game.hold();
      break;
    case 'KeyR':
      if (!event.repeat && game.gameOver) restart();
      break;
    case 'KeyP':
    case 'Escape':
      if (!event.repeat && !game.gameOver) paused = !paused;
      break;
  }
});

window.addEventListener('keyup', (event) => {
  if (event.code === 'ArrowLeft') releaseDirection(-1);
  if (event.code === 'ArrowRight') releaseDirection(1);
  if (event.code === 'ArrowDown') softDropHeld.delete(event.code);
});

window.addEventListener('blur', () => {
  heldDirections.length = 0;
  activeDirection = 0;
  dasStartMs = null;
  softDropHeld.clear();
  if (!game.gameOver) paused = true;
});

// Touch / on-screen buttons.
function bindButton(id: string, onPress: () => void, onRelease?: () => void): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    onPress();
  });
  if (onRelease) {
    el.addEventListener('pointerup', onRelease);
    el.addEventListener('pointerleave', onRelease);
    el.addEventListener('pointercancel', onRelease);
  }
}
bindButton('btn-left', () => pressDirection(-1), () => releaseDirection(-1));
bindButton('btn-right', () => pressDirection(1), () => releaseDirection(1));
bindButton('btn-down', () => softDropHeld.add('ArrowDown'), () => softDropHeld.delete('ArrowDown'));
bindButton('btn-rotate-cw', () => { if (!paused) game.rotate(1); });
bindButton('btn-rotate-ccw', () => { if (!paused) game.rotate(-1); });
bindButton('btn-drop', () => { if (!paused) game.hardDrop(); });
bindButton('btn-hold', () => { if (!paused) game.hold(); });
bindButton('btn-restart', () => restart());

// --- Rendering -------------------------------------------------------------
function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(x + 1, y + 1, size - 2, 3);
  ctx.fillRect(x + 1, y + 1, 3, size - 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(x + 1, y + size - 4, size - 2, 3);
  ctx.fillRect(x + size - 4, y + 1, 3, size - 2);
  ctx.restore();
}

function drawPiecePreview(
  ctx: CanvasRenderingContext2D,
  type: PieceType | null,
  cx: number,
  cy: number,
  cell: number,
  dimmed: boolean,
): void {
  if (!type) return;
  const cells = getCells(type, 0);
  const minX = Math.min(...cells.map(([x]) => x));
  const maxX = Math.max(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const maxY = Math.max(...cells.map(([, y]) => y));
  const width = (maxX - minX + 1) * cell;
  const height = (maxY - minY + 1) * cell;
  for (const [x, y] of cells) {
    drawBlock(
      ctx,
      cx - width / 2 + (x - minX) * cell,
      cy - height / 2 + (y - minY) * cell,
      cell,
      COLORS[type],
      dimmed ? 0.3 : 1,
    );
  }
}

function renderBoard(now: number): void {
  const ctx = boardCanvas.getContext('2d') as CanvasRenderingContext2D;
  const w = BOARD_WIDTH * CELL;
  const h = VISIBLE_HEIGHT * CELL;
  ctx.fillStyle = '#101018';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, h);
  }
  for (let y = 1; y < VISIBLE_HEIGHT; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(w, y * CELL + 0.5);
  }
  ctx.stroke();

  for (let y = HIDDEN_ROWS; y < game.board.length; y++) {
    const row = game.board[y];
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const cell = row[x];
      if (cell) drawBlock(ctx, x * CELL, (y - HIDDEN_ROWS) * CELL, CELL, COLORS[cell]);
    }
  }

  const piece = game.active;
  if (piece && !game.gameOver) {
    const ghostY = game.getGhostY();
    if (ghostY !== piece.y) {
      for (const [cx, cy] of getCells(piece.type, piece.rotation)) {
        const by = ghostY + cy - HIDDEN_ROWS;
        if (by >= 0) {
          drawBlock(ctx, (piece.x + cx) * CELL, by * CELL, CELL, COLORS[piece.type], 0.22);
        }
      }
    }
    for (const [cx, cy] of getCells(piece.type, piece.rotation)) {
      const by = piece.y + cy - HIDDEN_ROWS;
      if (by >= 0) {
        drawBlock(ctx, (piece.x + cx) * CELL, by * CELL, CELL, COLORS[piece.type]);
      }
    }
  }

  // Hold / next panels.
  const holdCtx = holdCanvas.getContext('2d') as CanvasRenderingContext2D;
  holdCtx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
  drawPiecePreview(holdCtx, game.holdPiece, holdCanvas.width / 2, holdCanvas.height / 2, 22, !game.canHold);
  holdPanelEl.classList.toggle('dimmed', !game.canHold);

  const nextCtx = nextCanvas.getContext('2d') as CanvasRenderingContext2D;
  nextCtx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
  const previews = game.getNextPieces(5);
  previews.forEach((type, i) => {
    drawPiecePreview(nextCtx, type, nextCanvas.width / 2, 42 + i * 68, i === 0 ? 22 : 18, i > 0);
  });

  // Stats and messages.
  scoreEl.textContent = String(game.score);
  levelEl.textContent = String(game.level);
  linesEl.textContent = String(game.lines);
  const totalSeconds = Math.floor(game.timeMs / 1000);
  const mm = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  timeEl.textContent = `${mm}:${ss}`;

  const label = game.lastLockInfo?.label ?? '';
  if (label && label !== shownLabel) {
    shownLabel = label;
    labelExpiresAt = now + 1600;
  }
  if (label && now < labelExpiresAt) {
    messageEl.textContent = label;
    messageEl.style.opacity = '1';
  } else {
    messageEl.style.opacity = '0';
  }

  overlayEl.classList.toggle('visible', paused || game.gameOver);
  if (game.gameOver) {
    overlayTitleEl.textContent = 'GAME OVER';
    overlayTextEl.textContent = `Score ${game.score} - ${game.lines} lines. Press R to restart.`;
  } else if (paused) {
    overlayTitleEl.textContent = 'PAUSED';
    overlayTextEl.textContent = 'Press P to resume.';
  }
}

// --- Main loop -------------------------------------------------------------
let lastTimestamp = performance.now();
function frame(now: number): void {
  const dtMs = Math.min(now - lastTimestamp, 100);
  lastTimestamp = now;
  if (!paused && !game.gameOver) {
    handleAutoRepeat(now);
    game.update(dtMs, { softDrop: softDropHeld.size > 0 });
  }
  renderBoard(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
