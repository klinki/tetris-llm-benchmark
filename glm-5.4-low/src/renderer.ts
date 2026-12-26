import { HIDDEN_ROWS, COLS, VISIBLE_ROWS } from './constants.js';
import { Game } from './game.js';
import { cellsOf, COLORS } from './pieces.js';
import { PieceType } from './types.js';

const CELL = 30;
const PANEL = 120;
const GAP = 20;
const PREVIEW_CELL = 22;

const BOARD_X = GAP + PANEL + GAP;
const BOARD_Y = GAP;
const BOARD_W = COLS * CELL;
const BOARD_H = VISIBLE_ROWS * CELL;

const TEXT = '#e8e8f0';
const MUTED = '#8a8a9a';
const BOARD_BG = '#101018';

/** Draws the game onto a canvas: playfield, ghost piece, hold, next queue and stats. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly game: Game,
  ) {
    canvas.width = BOARD_X + BOARD_W + GAP + PANEL + GAP;
    canvas.height = BOARD_Y + BOARD_H + GAP;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    this.ctx = ctx;
  }

  draw(): void {
    const ctx = this.ctx;
    ctx.fillStyle = '#1c1c26';
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

    this.drawBoard();
    this.drawHold();
    this.drawNext();
    this.drawStats();

    if (this.game.state === 'gameover') this.drawGameOver();
  }

  private drawBoard(): void {
    const ctx = this.ctx;
    ctx.fillStyle = BOARD_BG;
    ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);

    ctx.strokeStyle = '#232330';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      ctx.moveTo(BOARD_X + x * CELL, BOARD_Y);
      ctx.lineTo(BOARD_X + x * CELL, BOARD_Y + BOARD_H);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      ctx.moveTo(BOARD_X, BOARD_Y + y * CELL);
      ctx.lineTo(BOARD_X + BOARD_W, BOARD_Y + y * CELL);
    }
    ctx.stroke();

    for (let y = HIDDEN_ROWS; y < this.game.board.length; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = this.game.board[y][x];
        if (cell) this.drawCell(x, y - HIDDEN_ROWS, COLORS[cell]);
      }
    }

    const piece = this.game.piece;
    if (!piece) return;

    const ghostY = this.game.ghostY();
    for (const [cx, cy] of cellsOf(piece)) {
      this.drawCell(cx + piece.x, ghostY + cy - HIDDEN_ROWS, COLORS[piece.type], true);
    }
    for (const [cx, cy] of cellsOf(piece)) {
      this.drawCell(cx + piece.x, piece.y + cy - HIDDEN_ROWS, COLORS[piece.type]);
    }
  }

  /** Draws one block on the playfield grid; ghost blocks are drawn hollow. */
  private drawCell(x: number, y: number, color: string, ghost = false): void {
    if (y < 0 || y >= VISIBLE_ROWS) return;
    const ctx = this.ctx;
    const px = BOARD_X + x * CELL;
    const py = BOARD_Y + y * CELL;

    if (ghost) {
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 2, py + 2, CELL - 4, CELL - 4);
      ctx.globalAlpha = 1;
      return;
    }

    ctx.fillStyle = color;
    ctx.fillRect(px, py, CELL, CELL);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(px, py, CELL, 3);
    ctx.fillRect(px, py, 3, CELL);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(px, py + CELL - 3, CELL, 3);
    ctx.fillRect(px + CELL - 3, py, 3, CELL);
  }

  private drawHold(): void {
    this.drawLabel('HOLD', GAP);
    const hold = this.game.hold;
    if (hold) this.drawPreview(hold, GAP, GAP + 30, this.game.holdUsed ? 0.35 : 1);
  }

  private drawNext(): void {
    const x = BOARD_X + BOARD_W + GAP;
    this.drawLabel('NEXT', x);
    this.game.queue.forEach((type, i) => {
      this.drawPreview(type, x, GAP + 30 + i * 96);
    });
  }

  /** Draws a piece centered in a 4x4 preview box of PREVIEW_CELL sized cells. */
  private drawPreview(type: PieceType, x: number, y: number, alpha = 1): void {
    const ctx = this.ctx;
    const size = PREVIEW_CELL * 4;
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    ctx.fillStyle = BOARD_BG;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#2a2a38';
    ctx.strokeRect(0.5, 0.5, size - 1, size - 1);

    const cells = cellsOf({ type, rotation: 0, x: 0, y: 0 });
    const xs = cells.map(([cx]) => cx);
    const ys = cells.map(([, cy]) => cy);
    const offsetX = (size - (Math.max(...xs) + 1) * PREVIEW_CELL + Math.min(...xs) * PREVIEW_CELL) / 2;
    const offsetY = (size - (Math.max(...ys) + 1) * PREVIEW_CELL + Math.min(...ys) * PREVIEW_CELL) / 2;
    for (const [cx, cy] of cells) {
      const px = offsetX + (cx - Math.min(...xs)) * PREVIEW_CELL;
      const py = offsetY + (cy - Math.min(...ys)) * PREVIEW_CELL;
      ctx.fillStyle = COLORS[type];
      ctx.fillRect(px + 1, py + 1, PREVIEW_CELL - 2, PREVIEW_CELL - 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(px + 1, py + 1, PREVIEW_CELL - 2, 2);
    }
    ctx.restore();
  }

  private drawStats(): void {
    const stats: [string, number | string][] = [
      ['SCORE', this.game.score],
      ['LEVEL', this.game.level],
      ['LINES', this.game.lines],
    ];
    const bottom = BOARD_Y + BOARD_H;
    stats.forEach(([label, value], i) => {
      const y = bottom - 150 + i * 50;
      this.drawLabel(label, GAP, y);
      this.text(String(value), GAP, y + 24, TEXT, 20);
    });

    const combo = this.game.combo;
    if (combo > 0) this.text(`${combo} COMBO`, GAP, bottom - 170, '#ffd54a', 15);

    const clear = this.game.lastClear;
    const name = clear ? clearName(clear) : '';
    if (name) this.text(name, GAP, bottom + 5, '#9be7ff', 13);
  }

  private drawLabel(text: string, x: number, y = GAP): void {
    this.text(text, x, y + 12, MUTED, 12);
  }

  private drawGameOver(): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.fillRect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
    ctx.textAlign = 'center';
    this.text('GAME OVER', BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2 - 20, '#ff6b6b', 32);
    this.text('Press R to restart', BOARD_X + BOARD_W / 2, BOARD_Y + BOARD_H / 2 + 20, TEXT, 16);
    ctx.textAlign = 'left';
  }

  private text(text: string, x: number, y: number, color: string, size: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px "Segoe UI", Helvetica, Arial, sans-serif`;
    ctx.fillText(text, x, y);
  }
}

function clearName(clear: { lines: number; tspin: string; perfect: boolean }): string {
  if (clear.lines === 0) {
    return clear.tspin === 'full' ? 'T-SPIN' : clear.tspin === 'mini' ? 'T-SPIN MINI' : '';
  }
  const base = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'TETRIS'][clear.lines];
  const spin = clear.tspin === 'full' ? 'T-SPIN ' : clear.tspin === 'mini' ? 'T-SPIN MINI ' : '';
  return spin + base + (clear.perfect ? ' · PERFECT CLEAR' : '');
}
