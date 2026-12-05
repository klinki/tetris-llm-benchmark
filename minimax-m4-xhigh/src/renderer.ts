import { BOARD_HEIGHT, BOARD_WIDTH, HIDDEN_HEIGHT, NEXT_QUEUE_SIZE, VISIBLE_HEIGHT } from './constants.js';
import type { Status, Tetris } from './game.js';
import { pieceCells, type Piece } from './piece.js';
import { cellsOf, COLORS, type PieceType } from './tetrominoes.js';

const CELL = 30;

const PREVIEW_CELL = 24;
const PREVIEW_COLS = 4;
const PREVIEW_ROWS = 3;
const PREVIEW_PADDING = 12;
const PREVIEW_WIDTH = PREVIEW_COLS * PREVIEW_CELL + 2 * PREVIEW_PADDING;
const PREVIEW_SLOT = PREVIEW_ROWS * PREVIEW_CELL + 2 * PREVIEW_PADDING;

const FIELD_COLOR = '#11152a';
const GRID_COLOR = '#1c2140';
const GHOST_ALPHA = 0.28;
const DIMMED_ALPHA = 0.35;

const OVERLAY_TEXT: Readonly<Record<Status, string>> = {
  playing: '',
  paused: 'Paused — press P to resume',
  over: 'Game over — press R to restart',
};

/** The page elements the renderer draws into. */
export interface View {
  board: HTMLCanvasElement;
  hold: HTMLCanvasElement;
  next: HTMLCanvasElement;
  score: HTMLElement;
  level: HTMLElement;
  lines: HTMLElement;
  overlay: HTMLElement;
}

/** Draws the game state into the page. */
export class Renderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;
  /** What the page currently shows, so the DOM is only touched when it changes. */
  private readonly shown = { score: -1, level: -1, lines: -1, status: '' as Status | '' };

  constructor(private readonly view: View) {
    this.boardCtx = prepare(view.board, BOARD_WIDTH * CELL, VISIBLE_HEIGHT * CELL);
    this.holdCtx = prepare(view.hold, PREVIEW_WIDTH, PREVIEW_SLOT);
    this.nextCtx = prepare(view.next, PREVIEW_WIDTH, PREVIEW_SLOT * NEXT_QUEUE_SIZE);
  }

  render(game: Tetris): void {
    this.drawField(game);
    this.drawHold(game);
    this.drawNext(game.queue);
    this.updateHud(game);
  }

  private drawField(game: Tetris): void {
    const ctx = this.boardCtx;
    const width = BOARD_WIDTH * CELL;
    const height = VISIBLE_HEIGHT * CELL;

    ctx.fillStyle = FIELD_COLOR;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = GRID_COLOR;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let column = 1; column < BOARD_WIDTH; column++) {
      ctx.moveTo(column * CELL + 0.5, 0);
      ctx.lineTo(column * CELL + 0.5, height);
    }
    for (let row = 1; row < VISIBLE_HEIGHT; row++) {
      ctx.moveTo(0, row * CELL + 0.5);
      ctx.lineTo(width, row * CELL + 0.5);
    }
    ctx.stroke();

    for (let row = HIDDEN_HEIGHT; row < BOARD_HEIGHT; row++) {
      for (let column = 0; column < BOARD_WIDTH; column++) {
        const type = game.board.at(column, row);
        if (type !== null) drawFieldCell(ctx, column, row, COLORS[type]);
      }
    }

    // A shape that could not spawn overlaps the stack, so it is not drawn.
    if (game.status === 'over') return;
    drawPiece(ctx, game.ghost(), GHOST_ALPHA);
    drawPiece(ctx, game.piece, 1);
  }

  private drawHold(game: Tetris): void {
    fill(this.holdCtx, PREVIEW_WIDTH, PREVIEW_SLOT);
    if (game.hold !== null) {
      drawPreview(this.holdCtx, game.hold, 0, game.holdAvailable ? 1 : DIMMED_ALPHA);
    }
  }

  private drawNext(queue: readonly PieceType[]): void {
    fill(this.nextCtx, PREVIEW_WIDTH, PREVIEW_SLOT * NEXT_QUEUE_SIZE);
    queue.forEach((type, slot) => drawPreview(this.nextCtx, type, slot, 1));
  }

  private updateHud(game: Tetris): void {
    const { score, level, lines } = game.scorer;
    if (score !== this.shown.score) {
      this.shown.score = score;
      this.view.score.textContent = String(score);
    }
    if (level !== this.shown.level) {
      this.shown.level = level;
      this.view.level.textContent = String(level);
    }
    if (lines !== this.shown.lines) {
      this.shown.lines = lines;
      this.view.lines.textContent = String(lines);
    }
    if (game.status !== this.shown.status) {
      this.shown.status = game.status;
      this.view.overlay.hidden = game.status === 'playing';
      this.view.overlay.textContent = OVERLAY_TEXT[game.status];
    }
  }
}

/** Sizes a canvas for crisp drawing on dense screens and returns its 2D context. */
function prepare(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const ctx = canvas.getContext('2d');
  if (ctx === null) throw new Error('This browser does not support the 2D canvas');
  ctx.scale(ratio, ratio);
  return ctx;
}

function fill(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = FIELD_COLOR;
  ctx.fillRect(0, 0, width, height);
}

/** Draws one bevelled block, with its top-left corner at the given pixel. */
function drawCell(
  ctx: CanvasRenderingContext2D,
  left: number,
  top: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  const inset = 1;
  const bevel = Math.max(2, Math.round(size / 10));
  const span = size - 2 * inset;

  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.fillRect(left + inset, top + inset, span, span);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.fillRect(left + inset, top + inset, span, bevel);
  ctx.fillRect(left + inset, top + inset, bevel, span);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.fillRect(left + inset, top + size - inset - bevel, span, bevel);
  ctx.fillRect(left + size - inset - bevel, top + inset, bevel, span);
  ctx.globalAlpha = 1;
}

function drawFieldCell(
  ctx: CanvasRenderingContext2D,
  column: number,
  row: number,
  color: string,
  alpha = 1,
): void {
  drawCell(ctx, column * CELL, (row - HIDDEN_HEIGHT) * CELL, CELL, color, alpha);
}

/** Draws the cells of a piece that fall inside the visible field. */
function drawPiece(ctx: CanvasRenderingContext2D, piece: Piece, alpha: number): void {
  for (const [column, row] of pieceCells(piece)) {
    if (row >= HIDDEN_HEIGHT) drawFieldCell(ctx, column, row, COLORS[piece.type], alpha);
  }
}

/** Draws a shape centred in one slot of a hold or next preview. */
function drawPreview(ctx: CanvasRenderingContext2D, type: PieceType, slot: number, alpha: number): void {
  const cells = cellsOf(type, 0);
  const columns = cells.map(([x]) => x);
  const rows = cells.map(([, y]) => y);
  const minColumn = Math.min(...columns);
  const maxColumn = Math.max(...columns);
  const minRow = Math.min(...rows);
  const maxRow = Math.max(...rows);

  // Centre the shape itself, not its bounding box, so every shape sits evenly.
  const left = PREVIEW_PADDING + ((PREVIEW_COLS - (maxColumn - minColumn + 1)) / 2 - minColumn) * PREVIEW_CELL;
  const top =
    slot * PREVIEW_SLOT +
    PREVIEW_PADDING +
    ((PREVIEW_ROWS - (maxRow - minRow + 1)) / 2 - minRow) * PREVIEW_CELL;

  for (const [x, y] of cells) {
    drawCell(ctx, left + x * PREVIEW_CELL, top + y * PREVIEW_CELL, PREVIEW_CELL, COLORS[type], alpha);
  }
}
