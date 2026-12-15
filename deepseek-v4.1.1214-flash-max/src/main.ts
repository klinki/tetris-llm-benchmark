import { NEXT_QUEUE_SIZE, TetrisEngine } from './game/engine.js';
import { PIECE_COLORS, SHAPES, type PieceType } from './game/tetromino.js';

declare global {
  interface Window {
    __tetris?: TetrisEngine;
  }
}

const CELL = 30;
const BOARD_WIDTH = 10 * CELL;
const BOARD_HEIGHT = 20 * CELL;

const PREVIEW_WIDTH = 144;
const PREVIEW_CELL = 16;
const HOLD_HEIGHT = 84;
const NEXT_SLOT_HEIGHT = 66;
const NEXT_HEIGHT = NEXT_SLOT_HEIGHT * NEXT_QUEUE_SIZE;

const DPR = Math.max(1, Math.min(window.devicePixelRatio || 1, 3));

function mustElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function setupCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  canvas.width = Math.round(width * DPR);
  canvas.height = Math.round(height * DPR);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas is not supported in this browser');
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  return ctx;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function paintBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
): void {
  const gap = Math.max(1, size * 0.045);
  const x = px + gap;
  const y = py + gap;
  const s = size - gap * 2;
  const radius = Math.max(2, size * 0.16);

  ctx.fillStyle = color;
  roundRect(ctx, x, y, s, s, radius);
  ctx.fill();

  // Glossy highlight near the top.
  ctx.save();
  const gloss = ctx.createLinearGradient(0, y, 0, y + s * 0.5);
  gloss.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
  gloss.addColorStop(1, 'rgba(255, 255, 255, 0.04)');
  ctx.fillStyle = gloss;
  roundRect(ctx, x + s * 0.1, y + s * 0.08, s * 0.8, s * 0.36, radius * 0.55);
  ctx.fill();
  ctx.restore();

  // Shade near the bottom.
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
  roundRect(ctx, x + s * 0.08, y + s * 0.68, s * 0.84, s * 0.24, radius * 0.55);
  ctx.fill();
  ctx.restore();

  // Dark outline.
  ctx.save();
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.55)';
  ctx.lineWidth = Math.max(1, size * 0.04);
  roundRect(ctx, x + 0.5, y + 0.5, s - 1, s - 1, radius);
  ctx.stroke();
  ctx.restore();
}

const tileCache = new Map<string, HTMLCanvasElement>();

function getTile(color: string, size: number): HTMLCanvasElement {
  const key = `${color}|${size}|${DPR}`;
  const cached = tileCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  const pixelSize = Math.max(1, Math.round(size * DPR));
  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(pixelSize / size, pixelSize / size);
    paintBlock(ctx, 0, 0, size, color);
  }
  tileCache.set(key, canvas);
  return canvas;
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
): void {
  ctx.drawImage(getTile(color, size), px, py, size, size);
}

function drawGhostBlock(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  size: number,
  color: string,
): void {
  const gap = Math.max(1, size * 0.045);
  const x = px + gap;
  const y = py + gap;
  const s = size - gap * 2;
  const radius = Math.max(2, size * 0.16);

  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = color;
  roundRect(ctx, x, y, s, s, radius);
  ctx.fill();
  ctx.globalAlpha = 0.72;
  ctx.lineWidth = Math.max(1.5, size * 0.055);
  ctx.strokeStyle = color;
  roundRect(ctx, x + 1, y + 1, s - 2, s - 2, Math.max(1, radius - 1));
  ctx.stroke();
  ctx.restore();
}

function renderBoard(ctx: CanvasRenderingContext2D, engine: TetrisEngine): void {
  ctx.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  const background = ctx.createLinearGradient(0, 0, 0, BOARD_HEIGHT);
  background.addColorStop(0, '#0c1428');
  background.addColorStop(1, '#070b16');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

  // Subtle grid lines.
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let col = 1; col < 10; col++) {
    const x = col * CELL + 0.5;
    ctx.moveTo(x, 0);
    ctx.lineTo(x, BOARD_HEIGHT);
  }
  for (let row = 1; row < 20; row++) {
    const y = row * CELL + 0.5;
    ctx.moveTo(0, y);
    ctx.lineTo(BOARD_WIDTH, y);
  }
  ctx.stroke();
  ctx.restore();

  // Locked blocks.
  for (let row = 0; row < 20; row++) {
    const boardRow = engine.board[row];
    for (let col = 0; col < 10; col++) {
      const type = boardRow[col];
      if (type) {
        drawBlock(ctx, col * CELL, row * CELL, CELL, PIECE_COLORS[type]);
      }
    }
  }

  const active = engine.active;
  if (active && !engine.gameOver) {
    const color = PIECE_COLORS[active.type];
    const cells = SHAPES[active.type][active.rotation];

    // Ghost piece showing where a hard drop would land.
    const ghostY = engine.getGhostY();
    if (ghostY !== active.y) {
      for (const [cx, cy] of cells) {
        const gx = active.x + cx;
        const gy = ghostY + cy;
        if (gy >= 0 && gy < 20 && gx >= 0 && gx < 10) {
          drawGhostBlock(ctx, gx * CELL, gy * CELL, CELL, color);
        }
      }
    }

    // Active falling piece.
    for (const [cx, cy] of cells) {
      const ax = active.x + cx;
      const ay = active.y + cy;
      if (ay >= 0 && ay < 20 && ax >= 0 && ax < 10) {
        drawBlock(ctx, ax * CELL, ay * CELL, CELL, color);
      }
    }
  }

  // Soft top glow to frame the board.
  const topGlow = ctx.createLinearGradient(0, 0, 0, 70);
  topGlow.addColorStop(0, 'rgba(34, 211, 238, 0.08)');
  topGlow.addColorStop(1, 'rgba(34, 211, 238, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, BOARD_WIDTH, 70);
}

function drawSlotBackground(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  highlight = false,
): void {
  ctx.save();
  ctx.fillStyle = highlight ? 'rgba(34, 211, 238, 0.08)' : 'rgba(148, 163, 184, 0.045)';
  roundRect(ctx, x + 2, y + 2, width - 4, height - 4, 9);
  ctx.fill();
  ctx.strokeStyle = highlight ? 'rgba(34, 211, 238, 0.22)' : 'rgba(148, 163, 184, 0.08)';
  ctx.lineWidth = 1;
  roundRect(ctx, x + 2.5, y + 2.5, width - 5, height - 5, 9);
  ctx.stroke();
  ctx.restore();
}

function drawPreviewPiece(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  slotX: number,
  slotY: number,
  slotWidth: number,
  slotHeight: number,
  cell: number,
): void {
  const cells = SHAPES[type][0];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [cx, cy] of cells) {
    minX = Math.min(minX, cx);
    maxX = Math.max(maxX, cx);
    minY = Math.min(minY, cy);
    maxY = Math.max(maxY, cy);
  }

  const pieceWidth = (maxX - minX + 1) * cell;
  const pieceHeight = (maxY - minY + 1) * cell;
  const originX = slotX + (slotWidth - pieceWidth) / 2 - minX * cell;
  const originY = slotY + (slotHeight - pieceHeight) / 2 - minY * cell;
  const color = PIECE_COLORS[type];

  for (const [cx, cy] of cells) {
    drawBlock(ctx, originX + cx * cell, originY + cy * cell, cell, color);
  }
}

function renderHold(ctx: CanvasRenderingContext2D, engine: TetrisEngine): void {
  ctx.clearRect(0, 0, PREVIEW_WIDTH, HOLD_HEIGHT);
  drawSlotBackground(ctx, 0, 0, PREVIEW_WIDTH, HOLD_HEIGHT);
  if (engine.heldPiece) {
    drawPreviewPiece(ctx, engine.heldPiece, 0, 0, PREVIEW_WIDTH, HOLD_HEIGHT, PREVIEW_CELL);
  }
}

function renderNext(ctx: CanvasRenderingContext2D, engine: TetrisEngine): void {
  ctx.clearRect(0, 0, PREVIEW_WIDTH, NEXT_HEIGHT);
  for (let i = 0; i < NEXT_QUEUE_SIZE; i++) {
    const slotY = i * NEXT_SLOT_HEIGHT;
    drawSlotBackground(ctx, 0, slotY, PREVIEW_WIDTH, NEXT_SLOT_HEIGHT, i === 0);
    const type = engine.queue[i];
    if (type) {
      drawPreviewPiece(
        ctx,
        type,
        0,
        slotY,
        PREVIEW_WIDTH,
        NEXT_SLOT_HEIGHT,
        PREVIEW_CELL,
      );
    }
  }
}

function setText(element: HTMLElement, value: string | number): void {
  const text = String(value);
  if (element.textContent !== text) element.textContent = text;
}

function main(): void {
  const boardCanvas = mustElement<HTMLCanvasElement>('board-canvas');
  const holdCanvas = mustElement<HTMLCanvasElement>('hold-canvas');
  const nextCanvas = mustElement<HTMLCanvasElement>('next-canvas');
  const scoreEl = mustElement<HTMLElement>('score');
  const levelEl = mustElement<HTMLElement>('level');
  const linesEl = mustElement<HTMLElement>('lines');
  const finalScoreEl = mustElement<HTMLElement>('final-score');
  const messageEl = mustElement<HTMLElement>('message');
  const overlayEl = mustElement<HTMLElement>('game-over');

  const boardCtx = setupCanvas(boardCanvas, BOARD_WIDTH, BOARD_HEIGHT);
  const holdCtx = setupCanvas(holdCanvas, PREVIEW_WIDTH, HOLD_HEIGHT);
  const nextCtx = setupCanvas(nextCanvas, PREVIEW_WIDTH, NEXT_HEIGHT);

  const engine = new TetrisEngine();
  window.__tetris = engine;

  let lastShownResultId = 0;
  let messageUntil = 0;

  function render(now: number): void {
    renderBoard(boardCtx, engine);
    renderHold(holdCtx, engine);
    renderNext(nextCtx, engine);

    setText(scoreEl, engine.score);
    setText(levelEl, engine.level);
    setText(linesEl, engine.lines);

    const isGameOver = engine.gameOver;
    overlayEl.classList.toggle('hidden', !isGameOver);
    if (isGameOver) {
      setText(finalScoreEl, engine.score);
      messageEl.classList.remove('visible');
    }

    const result = engine.lastResult;
    if (result && result.id !== lastShownResultId) {
      lastShownResultId = result.id;
      messageEl.textContent = `${result.label} +${result.points}`;
      messageEl.classList.add('visible');
      messageUntil = now + 1400;
    }
    if (now > messageUntil) {
      messageEl.classList.remove('visible');
    }
  }

  window.addEventListener('keydown', (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }

    const key = event.key;
    const code = event.code;

    // Left Control rotates counter-clockwise (per the controls list).
    const isLeftControl =
      key === 'Control' && code !== 'ControlRight' && event.location !== 2;
    if (isLeftControl) {
      event.preventDefault();
      if (!event.repeat) engine.rotateCCW();
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    if (key === 'ArrowLeft' || code === 'ArrowLeft') {
      event.preventDefault();
      engine.moveLeft();
    } else if (key === 'ArrowRight' || code === 'ArrowRight') {
      event.preventDefault();
      engine.moveRight();
    } else if (key === 'ArrowUp' || code === 'ArrowUp') {
      event.preventDefault();
      if (!event.repeat) engine.rotateCW();
    } else if (key === 'ArrowDown' || code === 'ArrowDown') {
      event.preventDefault();
      engine.setSoftDrop(true);
    } else if (key === ' ' || key === 'Spacebar' || code === 'Space') {
      event.preventDefault();
      if (!event.repeat) engine.hardDrop();
    } else if (key === 'x' || key === 'X' || code === 'KeyX') {
      event.preventDefault();
      if (!event.repeat) engine.rotateCW();
    } else if (key === 'z' || key === 'Z' || code === 'KeyZ') {
      event.preventDefault();
      if (!event.repeat) engine.rotateCCW();
    } else if (key === 'c' || key === 'C' || code === 'KeyC') {
      event.preventDefault();
      if (!event.repeat) engine.hold();
    } else if (key === 'r' || key === 'R' || code === 'KeyR') {
      event.preventDefault();
      if (!event.repeat && engine.gameOver) engine.restart();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.key === 'ArrowDown' || event.code === 'ArrowDown') {
      engine.setSoftDrop(false);
    }
  });

  window.addEventListener('blur', () => {
    engine.setSoftDrop(false);
  });

  let lastTime = 0;
  function frame(now: number): void {
    if (lastTime === 0) lastTime = now;
    const delta = Math.min(Math.max(now - lastTime, 0), 100);
    lastTime = now;

    engine.update(delta);
    render(now);
    requestAnimationFrame(frame);
  }

  render(performance.now());
  requestAnimationFrame(frame);
}

main();
