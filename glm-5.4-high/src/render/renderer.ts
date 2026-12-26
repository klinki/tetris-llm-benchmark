import { COLORS, COLS, HIDDEN_ROWS, NEXT_COUNT, ROWS, VISIBLE_ROWS } from '../game/constants.js';
import type { Game } from '../game/game.js';
import { getCells, type Cell, type PieceType } from '../game/pieces.js';

const CELL = 28;
const PREVIEW_CELL = 20;
const PANEL_W = 4 * CELL;
const LABEL_H = 28;
const NEXT_SLOT_H = 2 * PREVIEW_CELL + 16;
const GAP = 24;
const PADDING = 24;
const BOARD_W = COLS * CELL;
const BOARD_H = VISIBLE_ROWS * CELL;
const WIDTH = PADDING * 2 + PANEL_W * 2 + GAP * 2 + BOARD_W;
const HEIGHT = PADDING * 2 + LABEL_H + BOARD_H;

const FONT = '"Segoe UI", system-ui, sans-serif';
const TEXT = '#e8e8f0';
const MUTED = '#8a8aa0';
const BACKGROUND = '#111119';
const PANEL = '#1a1a26';
const BORDER = '#34344a';

/** Draws the whole game onto a single canvas. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly boardX = PADDING + PANEL_W + GAP;
  private readonly boardY = PADDING + LABEL_H;
  private readonly blocks = new Map<string, HTMLCanvasElement>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D is not supported');
    this.ctx = ctx;
    this.resize();
  }

  /** Matches the canvas backing store to its CSS size and the device pixel ratio. */
  resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(WIDTH * ratio);
    this.canvas.height = Math.round(HEIGHT * ratio);
    this.canvas.style.width = `${WIDTH}px`;
    this.canvas.style.height = `${HEIGHT}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.blocks.clear();
  }

  render(game: Game): void {
    const { ctx } = this;
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    this.drawBox(PADDING, PADDING, 'HOLD', PANEL_W);
    if (game.hold) this.drawPreview(game.hold, PADDING, PADDING + LABEL_H, PANEL_W, PANEL_W, game.canHold ? 1 : 0.3);
    this.drawStats(game);

    this.drawBoard(game);

    const nextX = this.boardX + BOARD_W + GAP;
    this.drawBox(nextX, PADDING, 'NEXT', NEXT_COUNT * NEXT_SLOT_H);
    game.next.forEach((type, i) => {
      this.drawPreview(type, nextX, PADDING + LABEL_H + i * NEXT_SLOT_H, PANEL_W, NEXT_SLOT_H);
    });
    this.drawMessage(game, nextX);

    if (game.state === 'gameover') this.drawGameOver();
  }

  private drawBox(x: number, y: number, label: string, height: number): void {
    const { ctx } = this;
    this.text(label, x, y, `600 13px ${FONT}`, MUTED);
    ctx.fillStyle = PANEL;
    ctx.fillRect(x, y + LABEL_H, PANEL_W, height);
    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + LABEL_H + 0.5, PANEL_W - 1, height - 1);
  }

  /** Draws a piece centered inside a box, e.g. in the hold slot or the next queue. */
  private drawPreview(type: PieceType, x: number, y: number, width: number, height: number, alpha = 1): void {
    const cells = getCells(type, 0);
    const xs = cells.map((cell) => cell.x);
    const ys = cells.map((cell) => cell.y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const offsetX = x + (width - (Math.max(...xs) - minX + 1) * PREVIEW_CELL) / 2 - minX * PREVIEW_CELL;
    const offsetY = y + (height - (Math.max(...ys) - minY + 1) * PREVIEW_CELL) / 2 - minY * PREVIEW_CELL;
    const { ctx } = this;
    ctx.globalAlpha = alpha;
    for (const cell of cells) {
      ctx.drawImage(this.block(COLORS[type], PREVIEW_CELL), offsetX + cell.x * PREVIEW_CELL, offsetY + cell.y * PREVIEW_CELL, PREVIEW_CELL, PREVIEW_CELL);
    }
    ctx.globalAlpha = 1;
  }

  private drawBoard(game: Game): void {
    const { ctx } = this;
    const { boardX, boardY } = this;

    ctx.fillStyle = PANEL;
    ctx.fillRect(boardX, boardY, BOARD_W, BOARD_H);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      ctx.moveTo(boardX + x * CELL + 0.5, boardY);
      ctx.lineTo(boardX + x * CELL + 0.5, boardY + BOARD_H);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      ctx.moveTo(boardX, boardY + y * CELL + 0.5);
      ctx.lineTo(boardX + BOARD_W, boardY + y * CELL + 0.5);
    }
    ctx.stroke();

    for (let y = HIDDEN_ROWS; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const square = game.board[y][x];
        if (square !== 0) {
          ctx.drawImage(this.block(COLORS[square], CELL), boardX + x * CELL, boardY + (y - HIDDEN_ROWS) * CELL, CELL, CELL);
        }
      }
    }

    if (game.state === 'playing') {
      const piece = game.active;
      const cells = getCells(piece.type, piece.rotation);
      const ghostY = game.getGhostY();
      if (ghostY !== piece.y) this.drawPiece(cells, piece.x, ghostY, COLORS[piece.type], true);
      this.drawPiece(cells, piece.x, piece.y, COLORS[piece.type], false);
    }

    ctx.strokeStyle = BORDER;
    ctx.lineWidth = 2;
    ctx.strokeRect(boardX - 1, boardY - 1, BOARD_W + 2, BOARD_H + 2);
  }

  /** Draws piece cells on the board. Rows above the visible field stay hidden. */
  private drawPiece(cells: readonly Cell[], x: number, y: number, color: string, ghost: boolean): void {
    const { ctx } = this;
    for (const cell of cells) {
      const row = y + cell.y;
      if (row < HIDDEN_ROWS) continue;
      const px = this.boardX + (x + cell.x) * CELL;
      const py = this.boardY + (row - HIDDEN_ROWS) * CELL;
      if (ghost) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = color;
        ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
        ctx.globalAlpha = 0.6;
        ctx.lineWidth = 2;
        ctx.strokeStyle = color;
        ctx.strokeRect(px + 1, py + 1, CELL - 2, CELL - 2);
        ctx.globalAlpha = 1;
      } else {
        ctx.drawImage(this.block(color, CELL), px, py, CELL, CELL);
      }
    }
  }

  private drawStats(game: Game): void {
    const entries: [string, string][] = [
      ['SCORE', game.stats.score.toLocaleString('en-US')],
      ['LEVEL', String(game.stats.level)],
      ['LINES', String(game.stats.lines)],
    ];
    let y = PADDING + LABEL_H + PANEL_W + GAP;
    for (const [label, value] of entries) {
      this.text(label, PADDING, y, `600 13px ${FONT}`, MUTED);
      this.text(value, PADDING, y + 20, `700 20px ${FONT}`, TEXT);
      y += 64;
    }
  }

  private drawMessage(game: Game, x: number): void {
    const message = game.message;
    if (!message) return;
    const { ctx } = this;
    const y = PADDING + LABEL_H + NEXT_COUNT * NEXT_SLOT_H + GAP;
    ctx.globalAlpha = Math.min(1, message.remaining / 500);
    message.lines.forEach((line, i) => this.text(line, x, y + i * 20, `700 14px ${FONT}`, TEXT));
    ctx.globalAlpha = 1;
  }

  private drawGameOver(): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.78)';
    ctx.fillRect(this.boardX, this.boardY, BOARD_W, BOARD_H);
    const centerX = this.boardX + BOARD_W / 2;
    this.text('GAME OVER', centerX, this.boardY + BOARD_H / 2 - 36, `700 30px ${FONT}`, TEXT, 'center');
    this.text('Press R to restart', centerX, this.boardY + BOARD_H / 2 + 8, `500 15px ${FONT}`, MUTED, 'center');
  }

  private text(value: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = 'left'): void {
    const { ctx } = this;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'top';
    ctx.fillText(value, x, y);
  }

  /** Returns a cached, beveled block image for the given color and CSS size. */
  private block(color: string, size: number): HTMLCanvasElement {
    const key = `${color}:${size}`;
    let image = this.blocks.get(key);
    if (!image) {
      image = makeBlock(color, size, window.devicePixelRatio || 1);
      this.blocks.set(key, image);
    }
    return image;
  }
}

function makeBlock(color: string, size: number, ratio: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(size * ratio);
  canvas.height = Math.round(size * ratio);
  const ctx = canvas.getContext('2d')!;
  ctx.scale(ratio, ratio);

  const edge = Math.max(2, Math.floor(size / 8));
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  ctx.fillRect(0, 0, size, edge);
  ctx.fillRect(0, 0, edge, size);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(0, size - edge, size, edge);
  ctx.fillRect(size - edge, 0, edge, size);
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(0.5, 0.5, size - 1, size - 1);
  return canvas;
}
