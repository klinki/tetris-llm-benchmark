import type { TetrisGame } from './game.js';
import { PIECE_COLORS, PIECE_SHAPES } from './tetrominoes.js';
import {
  BOARD_COLS,
  BUFFER_ROWS,
  NEXT_QUEUE_SIZE,
  VISIBLE_ROWS,
  type PieceType,
} from './types.js';

const CELL_SIZE = 30;
const PEEK_ROWS = 2;
const RENDER_ROWS = VISIBLE_ROWS + PEEK_ROWS;
const FIRST_RENDER_ROW = BUFFER_ROWS - PEEK_ROWS;

const HOLD_WIDTH = 120;
const HOLD_HEIGHT = 80;
const NEXT_WIDTH = 120;
const NEXT_SLOT_HEIGHT = 72;
const NEXT_HEIGHT = NEXT_SLOT_HEIGHT * NEXT_QUEUE_SIZE;
const PREVIEW_CELL = 22;

export interface RendererElements {
  boardCanvas: HTMLCanvasElement;
  holdCanvas: HTMLCanvasElement;
  nextCanvas: HTMLCanvasElement;
}

export class GameRenderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;

  constructor(elements: RendererElements) {
    this.boardCtx = setupCanvas(
      elements.boardCanvas,
      BOARD_COLS * CELL_SIZE,
      RENDER_ROWS * CELL_SIZE,
    );
    this.holdCtx = setupCanvas(elements.holdCanvas, HOLD_WIDTH, HOLD_HEIGHT);
    this.nextCtx = setupCanvas(elements.nextCanvas, NEXT_WIDTH, NEXT_HEIGHT);
  }

  public render(game: TetrisGame): void {
    this.renderBoard(game);
    this.renderHold(game);
    this.renderNext(game);
  }

  private renderBoard(game: TetrisGame): void {
    const ctx = this.boardCtx;
    const width = BOARD_COLS * CELL_SIZE;
    const height = RENDER_ROWS * CELL_SIZE;
    const skylineY = PEEK_ROWS * CELL_SIZE;

    ctx.clearRect(0, 0, width, height);

    // Subtle open spawn-buffer background above skyline
    ctx.fillStyle = '#0d111a';
    ctx.fillRect(0, 0, width, skylineY);

    // Main 10x20 visible playfield background
    ctx.fillStyle = '#131826';
    ctx.fillRect(0, skylineY, width, VISIBLE_ROWS * CELL_SIZE);

    // Grid lines inside visible playfield
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let col = 1; col < BOARD_COLS; col++) {
      const x = col * CELL_SIZE + 0.5;
      ctx.moveTo(x, skylineY);
      ctx.lineTo(x, height);
    }
    for (let row = 1; row < VISIBLE_ROWS; row++) {
      const y = skylineY + row * CELL_SIZE + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Skyline border line
    const dangerTop = this.hasDangerStack(game);
    ctx.strokeStyle = dangerTop
      ? 'rgba(255, 78, 78, 0.85)'
      : 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, skylineY);
    ctx.lineTo(width, skylineY);
    ctx.stroke();

    // Locked blocks (including buffer peek rows)
    for (let row = FIRST_RENDER_ROW; row < BUFFER_ROWS + VISIBLE_ROWS; row++) {
      const drawRow = row - FIRST_RENDER_ROW;
      const boardRow = game.board[row];
      for (let col = 0; col < BOARD_COLS; col++) {
        const cell = boardRow[col];
        if (cell !== null) {
          drawMino(
            ctx,
            col * CELL_SIZE,
            drawRow * CELL_SIZE,
            CELL_SIZE,
            PIECE_COLORS[cell],
            game.gameOver ? 0.45 : 1,
          );
        }
      }
    }

    // Ghost piece & active piece
    if (game.activePiece && !game.gameOver) {
      const color = PIECE_COLORS[game.activePiece.type];

      for (const [gx, gy] of game.getGhostCells()) {
        if (gy >= FIRST_RENDER_ROW) {
          drawGhostMino(
            ctx,
            gx * CELL_SIZE,
            (gy - FIRST_RENDER_ROW) * CELL_SIZE,
            CELL_SIZE,
            color,
          );
        }
      }

      const lockProgress = game.getLockProgress();
      const activeAlpha = lockProgress > 0 ? 1 - lockProgress * 0.32 : 1;
      for (const [ax, ay] of game.getActiveCells()) {
        if (ay >= FIRST_RENDER_ROW) {
          drawMino(
            ctx,
            ax * CELL_SIZE,
            (ay - FIRST_RENDER_ROW) * CELL_SIZE,
            CELL_SIZE,
            color,
            activeAlpha,
          );
        }
      }
    }
  }

  private renderHold(game: TetrisGame): void {
    const ctx = this.holdCtx;
    ctx.clearRect(0, 0, HOLD_WIDTH, HOLD_HEIGHT);
    if (!game.holdPiece) {
      return;
    }
    drawCenteredPreview(
      ctx,
      game.holdPiece,
      0,
      0,
      HOLD_WIDTH,
      HOLD_HEIGHT,
      PREVIEW_CELL,
      game.canHold ? 1 : 0.35,
    );
  }

  private renderNext(game: TetrisGame): void {
    const ctx = this.nextCtx;
    ctx.clearRect(0, 0, NEXT_WIDTH, NEXT_HEIGHT);

    const queue = game.getNextQueue(NEXT_QUEUE_SIZE);
    for (let i = 0; i < queue.length; i++) {
      const slotY = i * NEXT_SLOT_HEIGHT;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(12, slotY + 0.5);
        ctx.lineTo(NEXT_WIDTH - 12, slotY + 0.5);
        ctx.stroke();
      }
      const cellSize = i === 0 ? PREVIEW_CELL + 2 : PREVIEW_CELL - 2;
      drawCenteredPreview(
        ctx,
        queue[i],
        0,
        slotY,
        NEXT_WIDTH,
        NEXT_SLOT_HEIGHT,
        cellSize,
        1,
      );
    }
  }

  private hasDangerStack(game: TetrisGame): boolean {
    for (let row = BUFFER_ROWS - 1; row <= BUFFER_ROWS + 2; row++) {
      if (game.board[row].some((cell) => cell !== null)) {
        return true;
      }
    }
    return false;
  }
}

function setupCanvas(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
): CanvasRenderingContext2D {
  const dpr = Math.max(1, window.devicePixelRatio || 1);
  canvas.width = Math.round(logicalWidth * dpr);
  canvas.height = Math.round(logicalHeight * dpr);
  canvas.style.width = `${logicalWidth}px`;
  canvas.style.height = `${logicalHeight}px`;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Failed to obtain 2D canvas context');
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

function drawCenteredPreview(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  cellSize: number,
  alpha: number,
): void {
  const cells = PIECE_SHAPES[type][0];
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const [cx, cy] of cells) {
    if (cx < minX) minX = cx;
    if (cx > maxX) maxX = cx;
    if (cy < minY) minY = cy;
    if (cy > maxY) maxY = cy;
  }

  const pieceW = (maxX - minX + 1) * cellSize;
  const pieceH = (maxY - minY + 1) * cellSize;
  const offsetX = boxX + Math.round((boxW - pieceW) / 2) - minX * cellSize;
  const offsetY = boxY + Math.round((boxH - pieceH) / 2) - minY * cellSize;
  const color = PIECE_COLORS[type];

  for (const [cx, cy] of cells) {
    drawMino(
      ctx,
      offsetX + cx * cellSize,
      offsetY + cy * cellSize,
      cellSize,
      color,
      alpha,
    );
  }
}

function drawMino(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha: number,
): void {
  const pad = 1;
  const innerX = x + pad;
  const innerY = y + pad;
  const innerSize = size - pad * 2;
  const bevel = Math.max(2, Math.floor(size * 0.14));

  ctx.save();
  ctx.globalAlpha = alpha;

  // Base fill
  ctx.fillStyle = color;
  ctx.fillRect(innerX, innerY, innerSize, innerSize);

  // Top & left bright bevel
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.fillRect(innerX, innerY, innerSize, bevel);
  ctx.fillRect(innerX, innerY, bevel, innerSize);

  // Bottom & right dark bevel
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(innerX, innerY + innerSize - bevel, innerSize, bevel);
  ctx.fillRect(innerX + innerSize - bevel, innerY, bevel, innerSize);

  // Subtle center sheen
  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.fillRect(
    innerX + bevel,
    innerY + bevel,
    innerSize - bevel * 2,
    innerSize - bevel * 2,
  );

  ctx.restore();
}

function drawGhostMino(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const pad = 2;
  ctx.save();
  ctx.globalAlpha = 0.16;
  ctx.fillStyle = color;
  ctx.fillRect(x + pad, y + pad, size - pad * 2, size - pad * 2);

  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(
    x + pad + 0.5,
    y + pad + 0.5,
    size - pad * 2 - 1,
    size - pad * 2 - 1,
  );
  ctx.restore();
}
