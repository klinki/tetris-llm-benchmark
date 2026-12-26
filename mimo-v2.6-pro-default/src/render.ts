// Canvas rendering: playfield, ghost piece, hold, next queue and stats.

import { CELL, COLS, HIDDEN_ROWS, NEXT_COUNT, ROWS, VISIBLE_ROWS } from './constants.js';
import { PIECE_COLORS, PieceType, cellsOf } from './pieces.js';
import type { TetrisGame } from './game.js';

const PAD = 24;
const HOLD_W = 150;
const SIDE_W = 190;
const FIELD_X = PAD + HOLD_W + PAD;
const FIELD_Y = PAD;
const SIDE_X = FIELD_X + COLS * CELL + PAD;

export const CANVAS_WIDTH = SIDE_X + SIDE_W + PAD;
export const CANVAS_HEIGHT = FIELD_Y + VISIBLE_ROWS * CELL + PAD;

const BG = '#0b0e13';
const PANEL_BG = '#11151c';
const PANEL_BORDER = '#222b38';
const TEXT = '#c8d2e0';
const TEXT_DIM = '#8b97a8';

export class Renderer {
  private ctx: CanvasRenderingContext2D;

  constructor(private canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas context unavailable');
    this.ctx = ctx;
  }

  draw(game: TetrisGame): void {
    const { ctx, canvas } = this;
    ctx.fillStyle = BG;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.drawField(game);
    this.drawHold(game);
    this.drawNext(game);
    this.drawStats(game);
    if (game.gameOver) this.drawGameOver();
  }

  private drawField(game: TetrisGame): void {
    const { ctx } = this;
    const width = COLS * CELL;
    const height = VISIBLE_ROWS * CELL;

    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(FIELD_X, FIELD_Y, width, height);

    ctx.strokeStyle = '#1b222c';
    ctx.lineWidth = 1;
    for (let c = 1; c < COLS; c++) {
      ctx.beginPath();
      ctx.moveTo(FIELD_X + c * CELL + 0.5, FIELD_Y);
      ctx.lineTo(FIELD_X + c * CELL + 0.5, FIELD_Y + height);
      ctx.stroke();
    }
    for (let r = 1; r < VISIBLE_ROWS; r++) {
      ctx.beginPath();
      ctx.moveTo(FIELD_X, FIELD_Y + r * CELL + 0.5);
      ctx.lineTo(FIELD_X + width, FIELD_Y + r * CELL + 0.5);
      ctx.stroke();
    }

    for (let y = HIDDEN_ROWS; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = game.grid[y][x];
        if (cell) this.drawCell(this.fieldX(x), this.fieldY(y), PIECE_COLORS[cell], false, CELL);
      }
    }

    if (game.gameOver) {
      this.strokePanel(FIELD_X, FIELD_Y, width, height);
      return;
    }

    const { type, rotation, x } = game.current;
    const ghostY = game.ghostY();
    for (const [cx, cy] of cellsOf(type, rotation)) {
      this.drawCell(this.fieldX(x + cx), this.fieldY(ghostY + cy), PIECE_COLORS[type], true, CELL);
    }
    for (const [cx, cy] of cellsOf(type, rotation)) {
      this.drawCell(this.fieldX(x + cx), this.fieldY(game.current.y + cy), PIECE_COLORS[type], false, CELL);
    }

    this.strokePanel(FIELD_X, FIELD_Y, width, height);
  }

  private drawHold(game: TetrisGame): void {
    const y = FIELD_Y + 30;
    this.panel(PAD, y, HOLD_W, 120);
    this.label('HOLD', PAD, FIELD_Y);
    if (game.hold) this.drawMini(game.hold, PAD, y, HOLD_W, 120, 22, game.holdUsed);
  }

  private drawNext(game: TetrisGame): void {
    this.label('NEXT', SIDE_X, FIELD_Y);
    const size = 22;
    const boxH = 96;
    game.nextPieces().forEach((type, i) => {
      const y = FIELD_Y + 30 + i * boxH;
      this.drawMini(type, SIDE_X, y, SIDE_W, boxH - 12, size, false);
    });
  }

  private drawStats(game: TetrisGame): void {
    const { ctx } = this;
    let y = FIELD_Y + 40 + NEXT_COUNT * 96;
    const stat = (label: string, value: string): void => {
      ctx.fillStyle = TEXT_DIM;
      ctx.font = 'bold 13px ui-monospace, monospace';
      ctx.fillText(label, SIDE_X, y);
      ctx.fillStyle = TEXT;
      ctx.font = 'bold 24px ui-monospace, monospace';
      ctx.fillText(value, SIDE_X, y + 18);
      y += 58;
    };
    stat('SCORE', String(game.score));
    stat('LEVEL', String(game.level));
    stat('LINES', String(game.lines));

    ctx.font = 'bold 15px ui-monospace, monospace';
    if (game.backToBack) {
      ctx.fillStyle = '#ffd500';
      ctx.fillText('BACK-TO-BACK', SIDE_X, y);
      y += 22;
    }
    if (game.combo > 0) {
      ctx.fillStyle = '#3ddc4a';
      ctx.fillText(`COMBO x${game.combo}`, SIDE_X, y);
    }
  }

  private drawGameOver(): void {
    const { ctx } = this;
    const width = COLS * CELL;
    const height = VISIBLE_ROWS * CELL;
    ctx.fillStyle = 'rgba(11, 14, 19, 0.82)';
    ctx.fillRect(FIELD_X, FIELD_Y, width, height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff4d4d';
    ctx.font = 'bold 34px ui-monospace, monospace';
    ctx.fillText('GAME OVER', FIELD_X + width / 2, FIELD_Y + height / 2 - 20);
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 16px ui-monospace, monospace';
    ctx.fillText('press R to restart', FIELD_X + width / 2, FIELD_Y + height / 2 + 18);
    ctx.textAlign = 'left';
  }

  private drawMini(type: PieceType, x: number, y: number, w: number, h: number, size: number, dim: boolean): void {
    const cells = cellsOf(type, 0);
    let minX = 4;
    let maxX = -1;
    let minY = 4;
    let maxY = -1;
    for (const [cx, cy] of cells) {
      minX = Math.min(minX, cx);
      maxX = Math.max(maxX, cx);
      minY = Math.min(minY, cy);
      maxY = Math.max(maxY, cy);
    }
    const ox = x + (w - (maxX - minX + 1) * size) / 2 - minX * size;
    const oy = y + (h - (maxY - minY + 1) * size) / 2 - minY * size;
    for (const [cx, cy] of cells) {
      this.drawCell(ox + cx * size, oy + cy * size, PIECE_COLORS[type], false, size, dim);
    }
  }

  private drawCell(x: number, y: number, color: string, ghost: boolean, size: number, dim = false): void {
    const { ctx } = this;
    if (ghost) {
      ctx.save();
      ctx.globalAlpha = 0.3;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 3, y + 3, size - 6, size - 6);
      ctx.restore();
      return;
    }
    ctx.save();
    if (dim) ctx.globalAlpha = 0.4;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.20)';
    ctx.fillRect(x + 1, y + 1, size - 2, Math.max(2, size * 0.14));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.fillRect(x + 1, y + size - 1 - Math.max(2, size * 0.14), size - 2, Math.max(2, size * 0.14));
    ctx.restore();
  }

  private label(text: string, x: number, y: number): void {
    const { ctx } = this;
    ctx.fillStyle = TEXT_DIM;
    ctx.font = 'bold 14px ui-monospace, monospace';
    ctx.fillText(text, x, y + 8);
  }

  private panel(x: number, y: number, w: number, h: number): void {
    const { ctx } = this;
    ctx.fillStyle = PANEL_BG;
    ctx.fillRect(x, y, w, h);
    this.strokePanel(x, y, w, h);
  }

  private strokePanel(x: number, y: number, w: number, h: number): void {
    const { ctx } = this;
    ctx.strokeStyle = PANEL_BORDER;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }

  private fieldX(x: number): number {
    return FIELD_X + x * CELL;
  }

  private fieldY(y: number): number {
    return FIELD_Y + (y - HIDDEN_ROWS) * CELL;
  }
}
