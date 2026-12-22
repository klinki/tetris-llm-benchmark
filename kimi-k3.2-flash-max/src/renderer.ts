import { BOARD_HEIGHT, BOARD_WIDTH, COLORS } from './constants.js';
import { getCells, getRelativeCells } from './pieces.js';
import type { TetrisGame } from './game.js';
import type { Piece, TetrominoType } from './types.js';

export const BOARD_CELL_SIZE = 30;
export const BOARD_LOGICAL_WIDTH = BOARD_WIDTH * BOARD_CELL_SIZE;
export const BOARD_LOGICAL_HEIGHT = BOARD_HEIGHT * BOARD_CELL_SIZE;

function prepareCanvas(canvas: HTMLCanvasElement, logicalWidth: number, logicalHeight: number): CanvasRenderingContext2D | null {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  const targetWidth = Math.round(logicalWidth * dpr);
  const targetHeight = Math.round(logicalHeight * dpr);
  if (canvas.width !== targetWidth) canvas.width = targetWidth;
  if (canvas.height !== targetHeight) canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function drawBlock(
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
  ctx.fillRect(x, y, size, size);

  const bevel = Math.max(2, Math.round(size * 0.12));
  ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
  ctx.fillRect(x, y, size, bevel);
  ctx.fillRect(x, y, bevel, size);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
  ctx.fillRect(x, y + size - bevel, size, bevel);
  ctx.fillRect(x + size - bevel, y, bevel, size);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
  ctx.fillRect(x + bevel, y + bevel, size - bevel * 2, Math.max(1, bevel * 0.6));

  ctx.strokeStyle = 'rgba(4, 8, 20, 0.55)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
  ctx.restore();
}

function drawGhostBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  ctx.save();
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
  ctx.globalAlpha = 0.78;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1.5, y + 1.5, size - 3, size - 3);
  ctx.restore();
}

export function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  type: TetrominoType,
  centerX: number,
  centerY: number,
  cellSize: number,
  alpha = 1,
): void {
  const cells = getRelativeCells(type, 0);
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
  const width = (maxX - minX + 1) * cellSize;
  const height = (maxY - minY + 1) * cellSize;
  const startX = centerX - width / 2 - minX * cellSize;
  const startY = centerY - height / 2 - minY * cellSize;

  for (const cell of cells) {
    drawBlock(
      ctx,
      startX + cell.x * cellSize,
      startY + cell.y * cellSize,
      cellSize,
      COLORS[type],
      alpha,
    );
  }
}

export class Renderer {
  constructor(
    private readonly game: TetrisGame,
    private readonly boardCanvas: HTMLCanvasElement,
    private readonly holdCanvas: HTMLCanvasElement | null,
    private readonly nextCanvas: HTMLCanvasElement | null,
  ) {}

  render(): void {
    this.renderBoard();
    this.renderHold();
    this.renderNext();
  }

  private renderBoard(): void {
    const ctx = prepareCanvas(this.boardCanvas, BOARD_LOGICAL_WIDTH, BOARD_LOGICAL_HEIGHT);
    if (!ctx) return;

    const width = BOARD_LOGICAL_WIDTH;
    const height = BOARD_LOGICAL_HEIGHT;
    const cell = BOARD_CELL_SIZE;

    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#0d1528');
    gradient.addColorStop(1, '#090e1c');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.075)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < BOARD_WIDTH; x += 1) {
      ctx.moveTo(x * cell + 0.5, 0);
      ctx.lineTo(x * cell + 0.5, height);
    }
    for (let y = 1; y < BOARD_HEIGHT; y += 1) {
      ctx.moveTo(0, y * cell + 0.5);
      ctx.lineTo(width, y * cell + 0.5);
    }
    ctx.stroke();

    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const value = this.game.board[y]?.[x];
        if (value) drawBlock(ctx, x * cell, y * cell, cell, COLORS[value]);
      }
    }

    const active = this.game.activePiece;
    if (active && !this.game.gameOver) {
      const ghostY = this.getGhostY(active);
      const color = COLORS[active.type];
      for (const { x, y } of getCells({ ...active, y: ghostY })) {
        if (y >= 0) drawGhostBlock(ctx, x * cell, y * cell, cell, color);
      }
      for (const { x, y } of getCells(active)) {
        if (y >= 0) drawBlock(ctx, x * cell, y * cell, cell, color);
      }
    }

    if (this.game.gameOver) {
      ctx.fillStyle = 'rgba(6, 10, 22, 0.52)';
      ctx.fillRect(0, 0, width, height);
    } else if (this.game.paused) {
      ctx.fillStyle = 'rgba(6, 10, 22, 0.45)';
      ctx.fillRect(0, 0, width, height);
    }
  }

  private getGhostY(piece: Piece): number {
    // Avoid drawing a ghost on top of the falling piece when they occupy the same cells.
    return this.game.getGhostY(piece);
  }

  private renderHold(): void {
    if (!this.holdCanvas) return;
    const width = 132;
    const height = 104;
    const ctx = prepareCanvas(this.holdCanvas, width, height);
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    if (this.game.holdPiece) {
      drawMiniPiece(ctx, this.game.holdPiece, width / 2, height / 2, 22, this.game.canHold ? 1 : 0.35);
    } else {
      ctx.fillStyle = 'rgba(148, 163, 184, 0.28)';
      ctx.font = '600 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('EMPTY', width / 2, height / 2);
    }
  }

  private renderNext(): void {
    if (!this.nextCanvas) return;
    const count = 5;
    const slotHeight = 68;
    const width = 132;
    const height = count * slotHeight + 8;
    const ctx = prepareCanvas(this.nextCanvas, width, height);
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);

    const upcoming = this.game.nextQueue.slice(0, count);
    upcoming.forEach((type, index) => {
      const centerY = 4 + slotHeight * index + slotHeight / 2;
      if (index > 0) {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(18, 4 + slotHeight * index + 0.5);
        ctx.lineTo(width - 18, 4 + slotHeight * index + 0.5);
        ctx.stroke();
      }
      drawMiniPiece(ctx, type, width / 2, centerY, index === 0 ? 20 : 17);
    });
  }
}
