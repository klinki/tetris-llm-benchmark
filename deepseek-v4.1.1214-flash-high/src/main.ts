import { Game, type ActivePiece } from './game.js';
import { COLS, HIDDEN_ROWS, ROWS, VISIBLE_ROWS } from './board.js';
import {
  getPieceCells,
  PIECE_COLORS,
  type PieceType,
} from './pieces.js';

const CELL = 30;
const BOARD_WIDTH = COLS * CELL;
const BOARD_HEIGHT = VISIBLE_ROWS * CELL;
const DPR = Math.min(window.devicePixelRatio || 1, 3);

const PREVIEW_WIDTH = 120;
const PREVIEW_SLOT_HEIGHT = 74;
const PREVIEW_CELL = 18;
const NEXT_SLOTS = 5;

const DAS_MS = 150;
const ARR_MS = 35;
const SOFT_DROP_MS = 35;

type Ctx = CanvasRenderingContext2D;

function setupCanvas(canvas: HTMLCanvasElement, width: number, height: number): Ctx {
  canvas.width = Math.round(width * DPR);
  canvas.height = Math.round(height * DPR);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Unable to acquire 2D canvas context');
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  return ctx;
}

function roundedRect(
  ctx: Ctx,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawBlock(
  ctx: Ctx,
  px: number,
  py: number,
  size: number,
  color: string,
  ghost = false,
): void {
  const gap = Math.max(1, size * 0.045);
  const x = px + gap;
  const y = py + gap;
  const s = size - gap * 2;
  const radius = Math.max(2, size * 0.16);

  if (ghost) {
    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = color;
    roundedRect(ctx, x, y, s, s, radius);
    ctx.fill();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = color;
    ctx.lineWidth = Math.max(1.5, size * 0.07);
    roundedRect(ctx, x + 1, y + 1, s - 2, s - 2, radius);
    ctx.stroke();
    ctx.restore();
    return;
  }

  ctx.save();
  ctx.fillStyle = color;
  roundedRect(ctx, x, y, s, s, radius);
  ctx.fill();

  // Subtle top-left highlight and bottom-right shade give each block depth.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
  roundedRect(ctx, x + s * 0.12, y + s * 0.1, s * 0.76, s * 0.22, radius * 0.55);
  ctx.fill();

  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  roundedRect(ctx, x + s * 0.12, y + s * 0.7, s * 0.76, s * 0.19, radius * 0.55);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = Math.max(1, size * 0.045);
  roundedRect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, radius);
  ctx.stroke();
  ctx.restore();
}

function drawPiece(
  ctx: Ctx,
  piece: ActivePiece,
  cellSize: number,
  offsetX: number,
  offsetY: number,
  ghost = false,
): void {
  const color = PIECE_COLORS[piece.type];
  for (const cell of getPieceCells(piece.type, piece.rotation, piece.x, piece.y)) {
    const visibleRow = cell.y - HIDDEN_ROWS;
    if (visibleRow < 0 || visibleRow >= VISIBLE_ROWS) continue;
    if (cell.x < 0 || cell.x >= COLS) continue;
    drawBlock(ctx, offsetX + cell.x * cellSize, offsetY + visibleRow * cellSize, cellSize, color, ghost);
  }
}

function drawPreviewPiece(
  ctx: Ctx,
  type: PieceType,
  boxX: number,
  boxY: number,
  boxWidth: number,
  boxHeight: number,
): void {
  const cells = getPieceCells(type, 0, 0, 0);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const cell of cells) {
    minX = Math.min(minX, cell.x);
    maxX = Math.max(maxX, cell.x);
    minY = Math.min(minY, cell.y);
    maxY = Math.max(maxY, cell.y);
  }
  const width = (maxX - minX + 1) * PREVIEW_CELL;
  const height = (maxY - minY + 1) * PREVIEW_CELL;
  const originX = boxX + (boxWidth - width) / 2 - minX * PREVIEW_CELL;
  const originY = boxY + (boxHeight - height) / 2 - minY * PREVIEW_CELL;
  const color = PIECE_COLORS[type];

  for (const cell of cells) {
    drawBlock(
      ctx,
      originX + cell.x * PREVIEW_CELL,
      originY + cell.y * PREVIEW_CELL,
      PREVIEW_CELL,
      color,
    );
  }
}

function createGame(): Game {
  return new Game();
}

const game = createGame();

const boardCanvas = document.getElementById('board') as HTMLCanvasElement;
const holdCanvas = document.getElementById('hold') as HTMLCanvasElement;
const nextCanvas = document.getElementById('next') as HTMLCanvasElement;
const scoreEl = document.getElementById('score') as HTMLElement;
const levelEl = document.getElementById('level') as HTMLElement;
const linesEl = document.getElementById('lines') as HTMLElement;
const overlayEl = document.getElementById('overlay') as HTMLElement;
const overlayTitleEl = document.getElementById('overlay-title') as HTMLElement;
const overlayTextEl = document.getElementById('overlay-text') as HTMLElement;

const boardCtx = setupCanvas(boardCanvas, BOARD_WIDTH, BOARD_HEIGHT);
const holdCtx = setupCanvas(holdCanvas, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT);
const nextCtx = setupCanvas(
  nextCanvas,
  PREVIEW_WIDTH,
  PREVIEW_SLOT_HEIGHT * NEXT_SLOTS,
);

function renderBoard(): void {
  const ctx = boardCtx;
  ctx.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  // Playfield background.
  const gradient = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT);
  gradient.addColorStop(0, '#0b1426');
  gradient.addColorStop(1, '#070c18');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  // Grid.
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, BOARD_HEIGHT);
  }
  for (let y = 1; y < VISIBLE_ROWS; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(BOARD_WIDTH, y * CELL + 0.5);
  }
  ctx.stroke();

  // Locked blocks.
  for (let y = HIDDEN_ROWS; y < ROWS; y++) {
    const row = game.board[y];
    for (let x = 0; x < COLS; x++) {
      const cell = row[x];
      if (cell !== null) {
        drawBlock(
          ctx,
          x * CELL,
          (y - HIDDEN_ROWS) * CELL,
          CELL,
          PIECE_COLORS[cell],
        );
      }
    }
  }

  // Ghost and active piece.
  const ghost = game.getGhostPiece();
  if (ghost) {
    drawPiece(ctx, ghost, CELL, 0, 0, true);
  }
  if (game.current) {
    drawPiece(ctx, game.current, CELL, 0, 0, false);
  }

  // Inner border.
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, BOARD_WIDTH - 1, BOARD_HEIGHT - 1);
}

function renderHold(): void {
  const ctx = holdCtx;
  ctx.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT);
  if (game.hold !== null) {
    ctx.save();
    if (!game.canHold) ctx.globalAlpha = 0.4;
    drawPreviewPiece(
      ctx,
      game.hold,
      0,
      0,
      PREVIEW_WIDTH,
      PREVIEW_SLOT_HEIGHT,
    );
    ctx.restore();
  }
}

function renderNext(): void {
  const ctx = nextCtx;
  ctx.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT * NEXT_SLOTS);
  for (let i = 0; i < Math.min(NEXT_SLOTS, game.queue.length); i++) {
    drawPreviewPiece(
      ctx,
      game.queue[i],
      0,
      i * PREVIEW_SLOT_HEIGHT,
      PREVIEW_WIDTH,
      PREVIEW_SLOT_HEIGHT,
    );
  }
}

let lastOverlayKey = '';
function renderHud(): void {
  if (scoreEl.textContent !== String(game.score)) scoreEl.textContent = String(game.score);
  if (levelEl.textContent !== String(game.level)) levelEl.textContent = String(game.level);
  if (linesEl.textContent !== String(game.lines)) linesEl.textContent = String(game.lines);

  const overlayKey =
    game.state === 'playing' ? '' : `${game.state}:${game.score}`;
  if (overlayKey === lastOverlayKey) return;
  lastOverlayKey = overlayKey;

  if (game.state === 'gameover') {
    overlayTitleEl.textContent = 'GAME OVER';
    overlayTextEl.textContent = `Score ${game.score} · Press R to restart`;
    overlayEl.classList.remove('hidden');
  } else if (game.state === 'paused') {
    overlayTitleEl.textContent = 'PAUSED';
    overlayTextEl.textContent = 'Press P to resume';
    overlayEl.classList.remove('hidden');
  } else {
    overlayEl.classList.add('hidden');
  }
}

function render(): void {
  renderBoard();
  renderHold();
  renderNext();
  renderHud();
}

// ---------------------------------------------------------------------------
// Input handling
// ---------------------------------------------------------------------------

let leftHeld = false;
let rightHeld = false;
let lastHorizontal: -1 | 0 | 1 = 0;
let dasTimer = 0;
let softDropHeld = false;
let softDropTimer = 0;

const HANDLED_CODES = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Space',
  'KeyX',
  'KeyZ',
  'KeyC',
  'KeyR',
  'KeyP',
  'Escape',
  'ControlLeft',
  'ControlRight',
]);

function resetInput(): void {
  leftHeld = false;
  rightHeld = false;
  lastHorizontal = 0;
  dasTimer = 0;
  softDropHeld = false;
  softDropTimer = 0;
}

function startHorizontal(direction: -1 | 1): void {
  if (direction === -1) {
    leftHeld = true;
    game.moveLeft();
  } else {
    rightHeld = true;
    game.moveRight();
  }
  lastHorizontal = direction;
  dasTimer = DAS_MS;
}

function stopHorizontal(direction: -1 | 1): void {
  if (direction === -1) {
    leftHeld = false;
  } else {
    rightHeld = false;
  }
  if (lastHorizontal === direction) {
    if (leftHeld) {
      lastHorizontal = -1;
      dasTimer = DAS_MS;
    } else if (rightHeld) {
      lastHorizontal = 1;
      dasTimer = DAS_MS;
    } else {
      lastHorizontal = 0;
    }
  }
}

function processRepeats(dt: number): void {
  if (lastHorizontal !== 0) {
    const held = lastHorizontal === -1 ? leftHeld : rightHeld;
    if (!held) {
      lastHorizontal = leftHeld ? -1 : rightHeld ? 1 : 0;
    } else {
      dasTimer -= dt;
      while (dasTimer <= 0) {
        if (lastHorizontal === -1) game.moveLeft();
        else game.moveRight();
        dasTimer += ARR_MS;
      }
    }
  }

  if (softDropHeld) {
    softDropTimer -= dt;
    while (softDropTimer <= 0) {
      game.softDrop();
      softDropTimer += SOFT_DROP_MS;
    }
  }
}

window.addEventListener('keydown', (event) => {
  const code = event.code;
  if (!HANDLED_CODES.has(code)) return;

  // Leave modifier combinations (e.g. Ctrl+C) to the browser, except for
  // the dedicated Ctrl rotation keys.
  if ((event.ctrlKey || event.metaKey || event.altKey) && code !== 'ControlLeft' && code !== 'ControlRight') {
    return;
  }

  event.preventDefault();
  if (event.repeat) return;

  switch (code) {
    case 'ArrowLeft':
      startHorizontal(-1);
      break;
    case 'ArrowRight':
      startHorizontal(1);
      break;
    case 'ArrowDown':
      softDropHeld = true;
      softDropTimer = SOFT_DROP_MS;
      game.softDrop();
      break;
    case 'ArrowUp':
    case 'KeyX':
      game.rotateClockwise();
      break;
    case 'KeyZ':
    case 'ControlLeft':
    case 'ControlRight':
      game.rotateCounterClockwise();
      break;
    case 'Space':
      game.hardDrop();
      break;
    case 'KeyC':
      game.holdPiece();
      break;
    case 'KeyR':
      resetInput();
      game.restart();
      lastOverlayKey = '';
      break;
    case 'KeyP':
    case 'Escape':
      game.togglePause();
      break;
  }
});

window.addEventListener('keyup', (event) => {
  switch (event.code) {
    case 'ArrowLeft':
      stopHorizontal(-1);
      break;
    case 'ArrowRight':
      stopHorizontal(1);
      break;
    case 'ArrowDown':
      softDropHeld = false;
      break;
  }
});

window.addEventListener('blur', resetInput);

// ---------------------------------------------------------------------------
// Main loop
// ---------------------------------------------------------------------------

let lastTime = performance.now();

function frame(now: number): void {
  const dt = Math.min(Math.max(now - lastTime, 0), 100);
  lastTime = now;

  if (game.state === 'playing') {
    processRepeats(dt);
    game.update(dt);
  }
  render();
  requestAnimationFrame(frame);
}

// Expose for debugging / automated smoke checks in the browser console.
(window as unknown as { tetris?: Game }).tetris = game;

render();
requestAnimationFrame(frame);
