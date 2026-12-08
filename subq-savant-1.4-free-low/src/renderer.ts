import type { Game } from './game.js';
import { COLORS, ROTATIONS, type Matrix, type PieceType } from './pieces.js';

const CELL = 30;
const MINI_CELL = 22;

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D is not supported');
  return ctx;
}

function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x + 1, y + 1, size - 2, 4);
  ctx.globalAlpha = 1;
}

function drawMatrix(
  ctx: CanvasRenderingContext2D,
  matrix: Matrix,
  originX: number,
  originY: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row]!.length; col++) {
      if (matrix[row]![col]) drawCell(ctx, originX + col * size, originY + row * size, size, color, alpha);
    }
  }
}

function matrixBounds(matrix: Matrix): { minX: number; minY: number; maxX: number; maxY: number } {
  let minX = matrix.length;
  let minY = matrix.length;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < matrix.length; y++) {
    for (let x = 0; x < matrix[y]!.length; x++) {
      if (!matrix[y]![x]) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }
  return { minX, minY, maxX, maxY };
}

export class Renderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;
  private readonly scoreEl: HTMLElement;
  private readonly linesEl: HTMLElement;
  private readonly levelEl: HTMLElement;

  constructor(
    boardCanvas: HTMLCanvasElement,
    holdCanvas: HTMLCanvasElement,
    nextCanvas: HTMLCanvasElement,
    scoreEl: HTMLElement,
    linesEl: HTMLElement,
    levelEl: HTMLElement,
  ) {
    this.boardCtx = context(boardCanvas);
    this.holdCtx = context(holdCanvas);
    this.nextCtx = context(nextCanvas);
    this.scoreEl = scoreEl;
    this.linesEl = linesEl;
    this.levelEl = levelEl;
  }

  draw(game: Game): void {
    this.drawBoard(game);
    this.drawHold(game);
    this.drawNext(game);
    this.scoreEl.textContent = game.score.toLocaleString();
    this.linesEl.textContent = String(game.lines);
    this.levelEl.textContent = String(game.level);
  }

  private drawBoard(game: Game): void {
    const ctx = this.boardCtx;
    const { width, height, grid } = game.board;
    ctx.clearRect(0, 0, width * CELL, height * CELL);
    ctx.fillStyle = '#10131a';
    ctx.fillRect(0, 0, width * CELL, height * CELL);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    for (let x = 1; x < width; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, height * CELL);
      ctx.stroke();
    }
    for (let y = 1; y < height; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(width * CELL, y * CELL + 0.5);
      ctx.stroke();
    }

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const type = grid[y]![x];
        if (type) drawCell(ctx, x * CELL, y * CELL, CELL, COLORS[type]);
      }
    }

    const piece = game.active;
    if (piece) {
      const ghostY = game.ghostY();
      if (ghostY !== piece.y) drawMatrix(ctx, piece.matrix, piece.x * CELL, ghostY * CELL, CELL, COLORS[piece.type], 0.22);
      drawMatrix(ctx, piece.matrix, piece.x * CELL, piece.y * CELL, CELL, COLORS[piece.type]);
    }

    if (game.gameOver) {
      ctx.fillStyle = 'rgba(5, 7, 10, 0.75)';
      ctx.fillRect(0, 0, width * CELL, height * CELL);
      ctx.fillStyle = '#f2f4f8';
      ctx.font = 'bold 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GAME OVER', (width * CELL) / 2, (height * CELL) / 2 - 10);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#9aa3b2';
      ctx.fillText('Press R to restart', (width * CELL) / 2, (height * CELL) / 2 + 24);
    }
  }

  private drawHold(game: Game): void {
    const canvas = this.holdCtx.canvas;
    this.holdCtx.clearRect(0, 0, canvas.width, canvas.height);
    if (game.holdType) this.drawMini(this.holdCtx, game.holdType, 0, 0, canvas.width, canvas.height);
  }

  private drawNext(game: Game): void {
    const canvas = this.nextCtx.canvas;
    this.nextCtx.clearRect(0, 0, canvas.width, canvas.height);
    game.nextQueue.forEach((type, index) => {
      this.drawMini(this.nextCtx, type, 0, index * 92, canvas.width, 92);
    });
  }

  private drawMini(
    ctx: CanvasRenderingContext2D,
    type: PieceType,
    boxX: number,
    boxY: number,
    boxWidth: number,
    boxHeight: number,
  ): void {
    const matrix = ROTATIONS[type][0]!;
    const bounds = matrixBounds(matrix);
    const cols = bounds.maxX - bounds.minX + 1;
    const rows = bounds.maxY - bounds.minY + 1;
    const originX = boxX + (boxWidth - cols * MINI_CELL) / 2 - bounds.minX * MINI_CELL;
    const originY = boxY + (boxHeight - rows * MINI_CELL) / 2 - bounds.minY * MINI_CELL;
    drawMatrix(ctx, matrix, originX, originY, MINI_CELL, COLORS[type]);
  }
}
