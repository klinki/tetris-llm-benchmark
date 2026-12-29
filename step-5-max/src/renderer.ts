import { PIECE_COLORS, forEachBlock, getShape } from './pieces.js';
import type { TetrisGame } from './game.js';
import type { PieceType } from './types.js';

interface CanvasMetrics {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function drawBlock(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  ghost = false,
  glow = false,
): void {
  const padding = Math.max(1, size * 0.055);
  const drawX = x + padding;
  const drawY = y + padding;
  const drawSize = size - padding * 2;
  const radius = Math.max(2, size * 0.13);

  context.save();
  if (ghost) {
    context.globalAlpha = 0.16;
    context.fillStyle = color;
    roundedRect(context, drawX, drawY, drawSize, drawSize, radius);
    context.fill();
    context.globalAlpha = 0.58;
    context.strokeStyle = color;
    context.lineWidth = Math.max(1, size * 0.065);
    roundedRect(context, drawX + 1, drawY + 1, drawSize - 2, drawSize - 2, radius);
    context.stroke();
    context.restore();
    return;
  }

  if (glow) {
    context.shadowColor = color;
    context.shadowBlur = size * 0.35;
  }
  context.fillStyle = color;
  roundedRect(context, drawX, drawY, drawSize, drawSize, radius);
  context.fill();
  context.shadowBlur = 0;

  context.fillStyle = 'rgba(255, 255, 255, 0.28)';
  roundedRect(
    context,
    drawX + drawSize * 0.12,
    drawY + drawSize * 0.1,
    drawSize * 0.76,
    drawSize * 0.16,
    radius * 0.6,
  );
  context.fill();

  context.fillStyle = 'rgba(0, 0, 0, 0.16)';
  roundedRect(
    context,
    drawX + drawSize * 0.1,
    drawY + drawSize * 0.76,
    drawSize * 0.8,
    drawSize * 0.14,
    radius * 0.6,
  );
  context.fill();

  context.strokeStyle = 'rgba(255, 255, 255, 0.12)';
  context.lineWidth = 1;
  roundedRect(context, drawX + 0.5, drawY + 0.5, drawSize - 1, drawSize - 1, radius);
  context.stroke();
  context.restore();
}

export class GameRenderer {
  private readonly metrics = new Map<HTMLCanvasElement, CanvasMetrics>();
  private readonly observer: ResizeObserver;

  constructor(
    private readonly boardCanvas: HTMLCanvasElement,
    private readonly holdCanvas: HTMLCanvasElement,
    private readonly nextCanvases: HTMLCanvasElement[],
  ) {
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.boardCanvas);
    this.observer.observe(this.holdCanvas);
    for (const canvas of this.nextCanvases) this.observer.observe(canvas);
    this.resize();
  }

  resize(): void {
    for (const canvas of [this.boardCanvas, this.holdCanvas, ...this.nextCanvases]) {
      this.measure(canvas);
    }
  }

  draw(game: TetrisGame): void {
    const { context, width, height, dpr } = this.getMetrics(this.boardCanvas);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#070b16';
    context.fillRect(0, 0, width, height);

    const cellSize = Math.min(width / game.board.width, height / game.board.height);
    const boardWidth = cellSize * game.board.width;
    const boardHeight = cellSize * game.board.height;
    const offsetX = (width - boardWidth) / 2;
    const offsetY = (height - boardHeight) / 2;

    for (let y = 0; y < game.board.height; y += 1) {
      for (let x = 0; x < game.board.width; x += 1) {
        const drawX = offsetX + x * cellSize;
        const drawY = offsetY + y * cellSize;
        context.fillStyle = 'rgba(148, 163, 184, 0.045)';
        roundedRect(
          context,
          drawX + cellSize * 0.06,
          drawY + cellSize * 0.06,
          cellSize * 0.88,
          cellSize * 0.88,
          cellSize * 0.09,
        );
        context.fill();

        const cell = game.board.cells[y][x];
        if (cell) drawBlock(context, drawX, drawY, cellSize, PIECE_COLORS[cell]);
      }
    }

    const ghost = game.getGhostPiece();
    if (ghost && game.status !== 'gameover') {
      forEachBlock(ghost, (x, y) => {
        if (y < 0) return;
        drawBlock(
          context,
          offsetX + x * cellSize,
          offsetY + y * cellSize,
          cellSize,
          PIECE_COLORS[ghost.type],
          true,
        );
      });
    }

    if (game.active && game.status !== 'gameover') {
      forEachBlock(game.active, (x, y) => {
        if (y < 0) return;
        drawBlock(
          context,
          offsetX + x * cellSize,
          offsetY + y * cellSize,
          cellSize,
          PIECE_COLORS[game.active!.type],
          false,
          true,
        );
      });
    }

    this.drawPreview(this.holdCanvas, game.hold);
    for (let index = 0; index < this.nextCanvases.length; index += 1) {
      this.drawPreview(this.nextCanvases[index], game.queue[index] ?? null);
    }
  }

  private drawPreview(canvas: HTMLCanvasElement, type: PieceType | null): void {
    const { context, width, height } = this.getMetrics(canvas);
    const dpr = this.metrics.get(canvas)?.dpr ?? 1;
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, width, height);

    if (!type) {
      context.save();
      context.strokeStyle = 'rgba(148, 163, 184, 0.16)';
      context.lineWidth = 1;
      context.setLineDash([4, 5]);
      roundedRect(context, 8, 8, width - 16, height - 16, 10);
      context.stroke();
      context.setLineDash([]);
      context.fillStyle = 'rgba(148, 163, 184, 0.35)';
      context.font = '600 20px system-ui, sans-serif';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('—', width / 2, height / 2);
      context.restore();
      return;
    }

    const shape = getShape(type, 0);
    let minX = shape[0].length;
    let maxX = 0;
    let minY = shape.length;
    let maxY = 0;
    for (let y = 0; y < shape.length; y += 1) {
      for (let x = 0; x < shape[y].length; x += 1) {
        if (!shape[y][x]) continue;
        minX = Math.min(minX, x);
        maxX = Math.max(maxX, x);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
      }
    }

    const columns = maxX - minX + 1;
    const rows = maxY - minY + 1;
    const cellSize = Math.min((width - 26) / columns, (height - 22) / rows, 28);
    const pieceWidth = columns * cellSize;
    const pieceHeight = rows * cellSize;
    const startX = (width - pieceWidth) / 2 - minX * cellSize;
    const startY = (height - pieceHeight) / 2 - minY * cellSize;

    for (let y = 0; y < shape.length; y += 1) {
      for (let x = 0; x < shape[y].length; x += 1) {
        if (!shape[y][x]) continue;
        drawBlock(
          context,
          startX + x * cellSize,
          startY + y * cellSize,
          cellSize,
          PIECE_COLORS[type],
        );
      }
    }
  }

  private getMetrics(canvas: HTMLCanvasElement): CanvasMetrics {
    return this.metrics.get(canvas) ?? this.measure(canvas);
  }

  private measure(canvas: HTMLCanvasElement): CanvasMetrics {
    const rectangle = canvas.getBoundingClientRect();
    const width = Math.max(1, rectangle.width);
    const height = Math.max(1, rectangle.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D rendering is not available.');
    const metrics = { context, width, height, dpr };
    this.metrics.set(canvas, metrics);
    return metrics;
  }
}
