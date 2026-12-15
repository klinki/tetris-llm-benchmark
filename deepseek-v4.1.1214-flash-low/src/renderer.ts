import { COLORS, ROTATIONS, type PieceType } from './pieces.js';
import type { Game } from './game.js';

const BOARD_CELL = 32;
const PREVIEW_CELL = 20;

export class Renderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;

  constructor(
    private readonly game: Game,
    private readonly boardCanvas: HTMLCanvasElement,
    private readonly holdCanvas: HTMLCanvasElement,
    private readonly nextCanvas: HTMLCanvasElement,
    private readonly scoreEl: HTMLElement,
    private readonly levelEl: HTMLElement,
    private readonly linesEl: HTMLElement,
    private readonly overlayEl: HTMLElement,
  ) {
    this.boardCtx = this.getContext(boardCanvas);
    this.holdCtx = this.getContext(holdCanvas);
    this.nextCtx = this.getContext(nextCanvas);
  }

  private getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is not available');
    return ctx;
  }

  render(): void {
    this.drawBoard();
    this.drawHold();
    this.drawNext();

    this.scoreEl.textContent = String(this.game.score);
    this.levelEl.textContent = String(this.game.level);
    this.linesEl.textContent = String(this.game.lines);
    this.overlayEl.classList.toggle('visible', this.game.gameOver);
    this.overlayEl.setAttribute('aria-hidden', this.game.gameOver ? 'false' : 'true');
  }

  private drawBoard(): void {
    const { game, boardCtx: ctx, boardCanvas } = this;
    const width = boardCanvas.width;
    const height = boardCanvas.height;

    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, width, height);

    // Subtle playfield grid.
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < game.width; x++) {
      ctx.moveTo(x * BOARD_CELL + 0.5, 0);
      ctx.lineTo(x * BOARD_CELL + 0.5, height);
    }
    for (let y = 1; y < game.height; y++) {
      ctx.moveTo(0, y * BOARD_CELL + 0.5);
      ctx.lineTo(width, y * BOARD_CELL + 0.5);
    }
    ctx.stroke();

    // Locked cells.
    for (let y = 0; y < game.height; y++) {
      for (let x = 0; x < game.width; x++) {
        const type = game.board[y][x];
        if (type) {
          this.drawBlock(ctx, x * BOARD_CELL, y * BOARD_CELL, BOARD_CELL, COLORS[type]);
        }
      }
    }

    const piece = game.current;
    if (!piece) return;

    // Ghost piece.
    const ghostY = game.ghostY;
    if (ghostY !== null) {
      for (const [cx, cy] of ROTATIONS[piece.type][piece.rotation]) {
        const gx = piece.x + cx;
        const gy = ghostY + cy;
        if (gy >= 0) {
          this.drawGhost(ctx, gx * BOARD_CELL, gy * BOARD_CELL, BOARD_CELL, COLORS[piece.type]);
        }
      }
    }

    // Active piece.
    for (const [cx, cy] of ROTATIONS[piece.type][piece.rotation]) {
      const x = piece.x + cx;
      const y = piece.y + cy;
      if (y >= 0) {
        this.drawBlock(ctx, x * BOARD_CELL, y * BOARD_CELL, BOARD_CELL, COLORS[piece.type]);
      }
    }
  }

  private drawHold(): void {
    const { game, holdCtx: ctx, holdCanvas } = this;
    ctx.clearRect(0, 0, holdCanvas.width, holdCanvas.height);
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, holdCanvas.width, holdCanvas.height);

    if (game.hold) {
      ctx.globalAlpha = game.canHold ? 1 : 0.35;
      this.drawPreview(ctx, game.hold, holdCanvas.width, holdCanvas.height);
      ctx.globalAlpha = 1;
    }
  }

  private drawNext(): void {
    const { game, nextCtx: ctx, nextCanvas } = this;
    ctx.clearRect(0, 0, nextCanvas.width, nextCanvas.height);
    ctx.fillStyle = '#0a0f1e';
    ctx.fillRect(0, 0, nextCanvas.width, nextCanvas.height);

    const queue = game.nextQueue;
    const slotHeight = nextCanvas.height / queue.length;
    for (let i = 0; i < queue.length; i++) {
      this.drawPreview(ctx, queue[i], nextCanvas.width, slotHeight, i * slotHeight);
    }
  }

  private drawPreview(
    ctx: CanvasRenderingContext2D,
    type: PieceType,
    width: number,
    height: number,
    offsetY = 0,
  ): void {
    const cells = ROTATIONS[type][0];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const [x, y] of cells) {
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
    }
    const pieceWidth = (maxX - minX + 1) * PREVIEW_CELL;
    const pieceHeight = (maxY - minY + 1) * PREVIEW_CELL;
    const startX = (width - pieceWidth) / 2;
    const startY = offsetY + (height - pieceHeight) / 2;

    for (const [x, y] of cells) {
      this.drawBlock(
        ctx,
        startX + (x - minX) * PREVIEW_CELL,
        startY + (y - minY) * PREVIEW_CELL,
        PREVIEW_CELL,
        COLORS[type],
      );
    }
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const inset = Math.max(1, size * 0.04);
    const left = x + inset;
    const top = y + inset;
    const side = size - inset * 2;
    const radius = Math.max(2, size * 0.12);

    this.roundedRect(ctx, left, top, side, side, radius);
    ctx.fillStyle = color;
    ctx.fill();

    // Bevel highlight and shadow for depth.
    const bevel = Math.max(2, size * 0.1);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(left + radius * 0.5, top + bevel * 0.4, side - radius, bevel * 0.45);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fillRect(
      left + radius * 0.5,
      top + side - bevel * 0.85,
      side - radius,
      bevel * 0.45,
    );
  }

  private drawGhost(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const inset = Math.max(2, size * 0.08);
    this.roundedRect(ctx, x + inset, y + inset, size - inset * 2, size - inset * 2, 4);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  private roundedRect(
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
}
