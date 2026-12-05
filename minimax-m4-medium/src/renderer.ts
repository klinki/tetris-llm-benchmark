import { COLS, HIDDEN_ROWS, ROWS, VISIBLE_ROWS } from './constants.js';
import type { Tetris } from './game.js';
import { COLORS, colorOf, getCells, type Cell, type PieceType, type Rotation } from './pieces.js';

const CELL = 30;
const PANEL_WIDTH = 5 * CELL;
const PANEL_CELL = 22;
const GAP = 20;
const BOARD_X = PANEL_WIDTH + GAP;
const BOARD_Y = GAP;
const WIDTH = BOARD_X + COLS * CELL + GAP + PANEL_WIDTH;
const HEIGHT = BOARD_Y + VISIBLE_ROWS * CELL + GAP;

const BACKGROUND = '#14161c';
const PANEL = '#1d2029';
const GRID = '#262a35';
const TEXT = '#e6e8ee';
const MUTED_TEXT = '#8b90a0';

/** Draws the whole game onto a canvas. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('2D canvas is not available');
    this.ctx = ctx;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = WIDTH * ratio;
    canvas.height = HEIGHT * ratio;
    canvas.style.width = `${WIDTH}px`;
    canvas.style.height = `${HEIGHT}px`;
    ctx.scale(ratio, ratio);
  }

  draw(game: Tetris, paused: boolean): void {
    const ctx = this.ctx;
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    this.drawBoard(game);
    this.drawPanel(0, BOARD_Y, 'HOLD', game.held ? [game.held] : []);
    this.drawPanel(BOARD_X + COLS * CELL + GAP, BOARD_Y, 'NEXT', game.queue);
    this.drawStats(game);

    if (game.status === 'over') this.drawOverlay('GAME OVER', 'press R to restart');
    else if (paused) this.drawOverlay('PAUSED', 'press P to resume');
  }

  private drawBoard(game: Tetris): void {
    const ctx = this.ctx;
    ctx.fillStyle = PANEL;
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * CELL, VISIBLE_ROWS * CELL);

    for (let y = HIDDEN_ROWS; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const value = game.board.get(x, y);
        if (value !== 0) this.drawCell(BOARD_X + x * CELL, BOARD_Y + (y - HIDDEN_ROWS) * CELL, CELL, colorOf(value), 1);
      }
    }

    this.drawGrid();

    if (game.status === 'playing') {
      const { type, rot, x } = game.current;
      const ghostY = game.ghostY();
      if (ghostY !== game.current.y) {
        this.drawPiece(type, rot, BOARD_X + x * CELL, BOARD_Y + (ghostY - HIDDEN_ROWS) * CELL, CELL, 0.25);
      }
      this.drawPiece(type, rot, BOARD_X + x * CELL, BOARD_Y + (game.current.y - HIDDEN_ROWS) * CELL, CELL, 1);
    }

    if (game.status === 'clearing') {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
      for (const row of game.clearingRows) {
        ctx.fillRect(BOARD_X, BOARD_Y + (row - HIDDEN_ROWS) * CELL, COLS * CELL, CELL);
      }
    }
  }

  private drawGrid(): void {
    const ctx = this.ctx;
    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      const px = BOARD_X + x * CELL + 0.5;
      ctx.moveTo(px, BOARD_Y);
      ctx.lineTo(px, BOARD_Y + VISIBLE_ROWS * CELL);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      const py = BOARD_Y + y * CELL + 0.5;
      ctx.moveTo(BOARD_X, py);
      ctx.lineTo(BOARD_X + COLS * CELL, py);
    }
    ctx.stroke();
  }

  private drawPanel(x: number, y: number, title: string, pieces: readonly PieceType[]): void {
    const ctx = this.ctx;
    const slotHeight = 3 * PANEL_CELL + 14;
    const height = 34 + pieces.length * slotHeight;

    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y, PANEL_WIDTH, Math.max(height, 34 + 3 * PANEL_CELL));
    ctx.fillStyle = MUTED_TEXT;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, x + PANEL_WIDTH / 2, y + 22);

    pieces.forEach((type, index) => {
      this.drawPieceCentered(type, 0, x, y + 30 + index * slotHeight, PANEL_WIDTH, slotHeight - 8, PANEL_CELL);
    });
  }

  private drawStats(game: Tetris): void {
    const ctx = this.ctx;
    const x = BOARD_X + COLS * CELL + GAP;
    const y = BOARD_Y + 34 + 5 * (3 * PANEL_CELL + 14) + 20;
    const rows: [string, string][] = [
      ['SCORE', String(game.score)],
      ['LEVEL', String(game.level)],
      ['LINES', String(game.lines)],
    ];
    rows.forEach(([label, value], index) => {
      const top = y + index * 56;
      ctx.fillStyle = MUTED_TEXT;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(label, x, top);
      ctx.fillStyle = TEXT;
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.fillText(value, x, top + 28);
    });
  }

  private drawOverlay(title: string, hint: string): void {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(10, 12, 16, 0.78)';
    ctx.fillRect(BOARD_X, BOARD_Y, COLS * CELL, VISIBLE_ROWS * CELL);
    ctx.textAlign = 'center';
    ctx.fillStyle = TEXT;
    ctx.font = 'bold 34px system-ui, sans-serif';
    ctx.fillText(title, BOARD_X + (COLS * CELL) / 2, BOARD_Y + VISIBLE_ROWS * CELL / 2 - 8);
    ctx.fillStyle = MUTED_TEXT;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(hint, BOARD_X + (COLS * CELL) / 2, BOARD_Y + VISIBLE_ROWS * CELL / 2 + 24);
  }

  private drawPiece(
    type: PieceType,
    rot: Rotation,
    originX: number,
    originY: number,
    cell: number,
    alpha: number,
  ): void {
    for (const [cx, cy] of getCells(type, rot)) {
      this.drawCell(originX + cx * cell, originY + cy * cell, cell, COLORS[type], alpha);
    }
  }

  /** Draws a piece centred inside a box, used by the hold and next panels. */
  private drawPieceCentered(
    type: PieceType,
    rot: Rotation,
    boxX: number,
    boxY: number,
    boxWidth: number,
    boxHeight: number,
    cell: number,
  ): void {
    const cells: readonly Cell[] = getCells(type, rot);
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const width = (Math.max(...xs) - minX + 1) * cell;
    const height = (Math.max(...ys) - minY + 1) * cell;
    const originX = boxX + (boxWidth - width) / 2 - minX * cell;
    const originY = boxY + (boxHeight - height) / 2 - minY * cell;
    this.drawPiece(type, rot, originX, originY, cell, 1);
  }

  private drawCell(x: number, y: number, size: number, color: string, alpha: number): void {
    const ctx = this.ctx;
    const inset = 1;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x + inset, y + inset, size - inset * 2, size - inset * 2);
    if (alpha === 1) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(x + inset, y + inset, size - inset * 2, 3);
    }
    ctx.globalAlpha = 1;
  }
}
