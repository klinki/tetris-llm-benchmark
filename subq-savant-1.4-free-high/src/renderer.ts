import type { Game } from './game.js';
import { getRotationCells, PIECE_COLORS, type PieceType } from './pieces.js';

const WIDTH = 620;
const HEIGHT = 640;
const CELL = 30;
const BOARD_X = 20;
const BOARD_Y = 20;
const BOARD_W = CELL * 10;
const BOARD_H = CELL * 20;
const PANEL_X = 350;
const PANEL_W = 250;

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    canvas: HTMLCanvasElement,
    private readonly game: Game,
  ) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = WIDTH * dpr;
    canvas.height = HEIGHT * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    ctx.scale(dpr, dpr);
    this.ctx = ctx;
  }

  render(): void {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    this.drawBackground();
    this.drawBoard();
    this.drawGhost();
    this.drawActive();
    this.drawPanel();
    if (this.game.status === 'gameover') this.drawGameOver();
  }

  private drawBackground(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#0b0f1a';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    roundRect(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 12);
    ctx.fillStyle = '#0a0e17';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
    for (let x = 1; x < 10; x++) {
      const px = BOARD_X + x * CELL;
      ctx.beginPath();
      ctx.moveTo(px, BOARD_Y);
      ctx.lineTo(px, BOARD_Y + BOARD_H);
      ctx.stroke();
    }
    for (let y = 1; y < 20; y++) {
      const py = BOARD_Y + y * CELL;
      ctx.beginPath();
      ctx.moveTo(BOARD_X, py);
      ctx.lineTo(BOARD_X + BOARD_W, py);
      ctx.stroke();
    }
  }

  private clipToBoard(): void {
    roundRect(this.ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 12);
    this.ctx.clip();
  }

  private drawBoard(): void {
    const ctx = this.ctx;
    const { board } = this.game;
    ctx.save();
    this.clipToBoard();
    for (let y = board.hiddenRows; y < board.height; y++) {
      for (let x = 0; x < board.width; x++) {
        const cell = board.get(x, y);
        if (!cell) continue;
        this.drawCell(
          BOARD_X + x * CELL,
          BOARD_Y + (y - board.hiddenRows) * CELL,
          CELL,
          PIECE_COLORS[cell],
        );
      }
    }
    ctx.restore();
  }

  private drawActive(): void {
    const piece = this.game.active;
    if (!piece) return;
    const ctx = this.ctx;
    const { board } = this.game;
    const cells = getRotationCells(piece.type, piece.rotation);
    ctx.save();
    this.clipToBoard();
    for (const cell of cells) {
      const y = piece.y + cell.y;
      if (y < board.hiddenRows) continue;
      this.drawCell(
        BOARD_X + (piece.x + cell.x) * CELL,
        BOARD_Y + (y - board.hiddenRows) * CELL,
        CELL,
        PIECE_COLORS[piece.type],
      );
    }
    ctx.restore();
  }

  private drawGhost(): void {
    const piece = this.game.active;
    if (!piece) return;
    const { board } = this.game;
    const cells = getRotationCells(piece.type, piece.rotation);

    let ghostY = piece.y;
    while (board.canPlace(cells, piece.x, ghostY + 1)) ghostY++;
    if (ghostY === piece.y) return;

    const ctx = this.ctx;
    ctx.save();
    this.clipToBoard();
    for (const cell of cells) {
      const y = ghostY + cell.y;
      if (y < board.hiddenRows) continue;
      this.drawCell(
        BOARD_X + (piece.x + cell.x) * CELL,
        BOARD_Y + (y - board.hiddenRows) * CELL,
        CELL,
        PIECE_COLORS[piece.type],
        true,
      );
    }
    ctx.restore();
  }

  private drawCell(x: number, y: number, size: number, color: string, ghost = false): void {
    const ctx = this.ctx;
    if (ghost) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      roundRect(ctx, x + 2, y + 2, size - 4, size - 4, size * 0.18);
      ctx.stroke();
      ctx.globalAlpha = 1;
      return;
    }

    const inset = size * 0.06;
    const s = size - inset * 2;
    const radius = size * 0.18;

    roundRect(ctx, x + inset, y + inset, s, s, radius);
    ctx.fillStyle = color;
    ctx.fill();

    roundRect(ctx, x + inset, y + inset, s, s * 0.32, radius);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();

    roundRect(ctx, x + inset, y + inset, s, s, radius);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawPanel(): void {
    this.label('NEXT', PANEL_X, 42);
    this.game.nextQueue.forEach((type, index) => {
      const y = 54 + index * 64;
      this.drawBox(PANEL_X, y, PANEL_W, 56);
      this.drawMiniPiece(type, PANEL_X, y, PANEL_W, 56);
    });

    const holdY = 386;
    this.label('HOLD', PANEL_X, holdY);
    this.drawBox(PANEL_X, holdY + 12, PANEL_W, 56);
    if (this.game.holdType) {
      this.drawMiniPiece(this.game.holdType, PANEL_X, holdY + 12, PANEL_W, 56);
    }

    this.stat('SCORE', String(this.game.score), 512);
    this.stat('LEVEL', String(this.game.level), 556);
    this.stat('LINES', String(this.game.lines), 600);
  }

  private drawBox(x: number, y: number, w: number, h: number): void {
    const ctx = this.ctx;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  private drawMiniPiece(type: PieceType, boxX: number, boxY: number, boxW: number, boxH: number): void {
    const cells = getRotationCells(type, 0);
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const cell of cells) {
      minX = Math.min(minX, cell.x);
      minY = Math.min(minY, cell.y);
      maxX = Math.max(maxX, cell.x);
      maxY = Math.max(maxY, cell.y);
    }
    const w = maxX - minX + 1;
    const h = maxY - minY + 1;
    const size = Math.min(22, (boxW - 24) / w, (boxH - 16) / h);
    const originX = boxX + (boxW - w * size) / 2 - minX * size;
    const originY = boxY + (boxH - h * size) / 2 - minY * size;

    for (const cell of cells) {
      this.drawCell(originX + cell.x * size, originY + cell.y * size, size, PIECE_COLORS[type]);
    }
  }

  private label(text: string, x: number, y: number): void {
    const ctx = this.ctx;
    ctx.font = `700 12px ${MONO}`;
    ctx.fillStyle = '#7c87a8';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, x, y);
  }

  private stat(label: string, value: string, y: number): void {
    const ctx = this.ctx;
    this.label(label, PANEL_X, y);
    ctx.font = `700 20px ${MONO}`;
    ctx.fillStyle = '#e8ecf8';
    ctx.textAlign = 'right';
    ctx.fillText(value, PANEL_X + PANEL_W, y + 2);
    ctx.textAlign = 'left';
  }

  private drawGameOver(): void {
    const ctx = this.ctx;
    roundRect(ctx, BOARD_X, BOARD_Y, BOARD_W, BOARD_H, 12);
    ctx.fillStyle = 'rgba(5, 8, 15, 0.82)';
    ctx.fill();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff6b6b';
    ctx.font = `800 28px ${MONO}`;
    ctx.fillText('GAME OVER', BOARD_X + BOARD_W / 2, BOARD_Y + 280);

    ctx.fillStyle = '#aab3cc';
    ctx.font = `500 14px ${MONO}`;
    ctx.fillText('Press R to restart', BOARD_X + BOARD_W / 2, BOARD_Y + 316);
    ctx.textAlign = 'left';
  }
}
