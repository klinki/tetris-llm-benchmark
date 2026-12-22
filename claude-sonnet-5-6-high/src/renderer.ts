import { COLUMNS, HIDDEN_ROWS, PREVIEW_COUNT, VISIBLE_ROWS } from './config.js';
import type { Game } from './game.js';
import { cellsOf, type PieceType } from './pieces.js';

/** Stackfall's own palette: one colour per shape. */
const COLORS: Record<PieceType, string> = {
  I: '#ff7a6b',
  O: '#5c8dff',
  T: '#f5b83d',
  S: '#d46fdc',
  Z: '#2fc7b5',
  J: '#a6d65a',
  L: '#e9dfc8',
};

/** Size of one board cell in CSS pixels, before the page scales the canvas. */
const CELL = 32;
const PREVIEW_CELL = 20;
/** Preview slots are sized for the widest piece. */
const SLOT_WIDTH = PREVIEW_CELL * 5;
const SLOT_HEIGHT = PREVIEW_CELL * 3;

export interface Canvases {
  board: HTMLCanvasElement;
  hold: HTMLCanvasElement;
  next: HTMLCanvasElement;
}

export class Renderer {
  private readonly board: CanvasRenderingContext2D;
  private readonly hold: CanvasRenderingContext2D;
  private readonly next: CanvasRenderingContext2D;

  constructor(canvases: Canvases) {
    this.board = setUpCanvas(canvases.board, COLUMNS * CELL, VISIBLE_ROWS * CELL);
    this.hold = setUpCanvas(canvases.hold, SLOT_WIDTH, SLOT_HEIGHT);
    this.next = setUpCanvas(canvases.next, SLOT_WIDTH, SLOT_HEIGHT * PREVIEW_COUNT);
  }

  draw(game: Game): void {
    this.drawBoard(game);
    this.drawHold(game);
    this.drawQueue(game);
  }

  private drawBoard(game: Game): void {
    const context = this.board;
    const width = COLUMNS * CELL;
    const height = VISIBLE_ROWS * CELL;
    context.clearRect(0, 0, width, height);

    // A dot at each inner grid intersection.
    context.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let x = 1; x < COLUMNS; x++) {
      for (let y = 1; y < VISIBLE_ROWS; y++) {
        context.fillRect(x * CELL - 1, y * CELL - 1, 2, 2);
      }
    }

    for (let y = 0; y < VISIBLE_ROWS; y++) {
      for (let x = 0; x < COLUMNS; x++) {
        const type = game.board.get(x, y + HIDDEN_ROWS);
        if (type) drawTile(context, x * CELL, y * CELL, CELL, COLORS[type]);
      }
    }

    // After a game over the active piece may overlap the stack, so hide it.
    if (game.over) return;

    const { type, rotation, x, y } = game.active;
    const ghostY = game.ghostY;
    for (const [dx, dy] of cellsOf(type, rotation)) {
      const left = (x + dx) * CELL;
      drawOutline(context, left, (ghostY + dy - HIDDEN_ROWS) * CELL, CELL, COLORS[type]);
    }
    for (const [dx, dy] of cellsOf(type, rotation)) {
      drawTile(context, (x + dx) * CELL, (y + dy - HIDDEN_ROWS) * CELL, CELL, COLORS[type]);
    }
  }

  private drawHold(game: Game): void {
    this.hold.clearRect(0, 0, SLOT_WIDTH, SLOT_HEIGHT);
    if (!game.held) return;
    this.hold.globalAlpha = game.canHold ? 1 : 0.35;
    drawPreview(this.hold, game.held, 0);
    this.hold.globalAlpha = 1;
  }

  private drawQueue(game: Game): void {
    this.next.clearRect(0, 0, SLOT_WIDTH, SLOT_HEIGHT * PREVIEW_COUNT);
    game.queue.forEach((type, index) => drawPreview(this.next, type, index * SLOT_HEIGHT));
  }
}

/** Sizes the backing store for the display's pixel density to keep edges sharp. */
function setUpCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas is not supported');
  context.scale(scale, scale);
  return context;
}

/** Draws a piece centred in the preview slot that starts at `top`. */
function drawPreview(context: CanvasRenderingContext2D, type: PieceType, top: number): void {
  const cells = cellsOf(type, 0);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const offsetX = (SLOT_WIDTH - (Math.max(...xs) - minX + 1) * PREVIEW_CELL) / 2;
  const offsetY = top + (SLOT_HEIGHT - (Math.max(...ys) - minY + 1) * PREVIEW_CELL) / 2;

  for (const [x, y] of cells) {
    drawTile(
      context,
      offsetX + (x - minX) * PREVIEW_CELL,
      offsetY + (y - minY) * PREVIEW_CELL,
      PREVIEW_CELL,
      COLORS[type],
    );
  }
}

/** A rounded, glazed tile: flat colour with a darker inset centre. */
function drawTile(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const inset = size * 0.22;
  context.fillStyle = color;
  context.beginPath();
  context.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.28);
  context.fill();

  context.fillStyle = 'rgba(0, 0, 0, 0.16)';
  context.beginPath();
  context.roundRect(x + inset, y + inset, size - 2 * inset, size - 2 * inset, size * 0.14);
  context.fill();
}

function drawOutline(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.globalAlpha = 0.55;
  context.beginPath();
  context.roundRect(x + 3, y + 3, size - 6, size - 6, size * 0.22);
  context.stroke();
  context.globalAlpha = 1;
}
