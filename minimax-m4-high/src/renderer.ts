import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  HIDDEN_HEIGHT,
  NEXT_QUEUE_SIZE,
  VISIBLE_HEIGHT,
} from './constants.js';
import type { Game } from './game.js';
import { COLORS, SHAPES, cellsOf, typeFromId, type Cell, type TetrominoType } from './tetrominoes.js';

export const CELL_SIZE = 30;
const BOARD_PIXEL_WIDTH = BOARD_WIDTH * CELL_SIZE;
const BOARD_PIXEL_HEIGHT = VISIBLE_HEIGHT * CELL_SIZE;

const PREVIEW_CELL_SIZE = 18;
const PREVIEW_WIDTH = 4 * PREVIEW_CELL_SIZE + 16;
const PREVIEW_SLOT_HEIGHT = 3 * PREVIEW_CELL_SIZE + 12;

const BACKGROUND = '#0d1017';
const GRID_LINE = 'rgba(255, 255, 255, 0.05)';
const DIMMED_ALPHA = 0.35;

/** Sizes a canvas for sharp rendering on high density displays. */
function prepareCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('2D canvas is not supported');
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return context;
}

function drawCell(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
): void {
  const inset = 1;
  const edge = Math.max(2, Math.round(size * 0.12));
  const left = x + inset;
  const top = y + inset;
  const inner = size - 2 * inset;

  context.fillStyle = color;
  context.fillRect(left, top, inner, inner);
  context.fillStyle = 'rgba(255, 255, 255, 0.3)';
  context.fillRect(left, top, inner, edge);
  context.fillRect(left, top, edge, inner);
  context.fillStyle = 'rgba(0, 0, 0, 0.3)';
  context.fillRect(left, top + inner - edge, inner, edge);
  context.fillRect(left + inner - edge, top, edge, inner);
}

/** Draws a tetromino centred inside a preview slot. */
function drawPreview(
  context: CanvasRenderingContext2D,
  type: TetrominoType,
  slotX: number,
  slotY: number,
  slotWidth: number,
  slotHeight: number,
): void {
  const cells = SHAPES[type][0];
  const columns = cells.map((cell) => cell.x);
  const rows = cells.map((cell) => cell.y);
  const minX = Math.min(...columns);
  const maxX = Math.max(...columns);
  const minY = Math.min(...rows);
  const maxY = Math.max(...rows);
  const width = (maxX - minX + 1) * PREVIEW_CELL_SIZE;
  const height = (maxY - minY + 1) * PREVIEW_CELL_SIZE;
  const offsetX = slotX + (slotWidth - width) / 2 - minX * PREVIEW_CELL_SIZE;
  const offsetY = slotY + (slotHeight - height) / 2 - minY * PREVIEW_CELL_SIZE;

  for (const cell of cells) {
    drawCell(
      context,
      offsetX + cell.x * PREVIEW_CELL_SIZE,
      offsetY + cell.y * PREVIEW_CELL_SIZE,
      PREVIEW_CELL_SIZE,
      COLORS[type],
    );
  }
}

/** Draws the playfield, the ghost piece, the hold slot and the next queue. */
export class Renderer {
  private readonly boardContext: CanvasRenderingContext2D;
  private readonly holdContext: CanvasRenderingContext2D;
  private readonly nextContext: CanvasRenderingContext2D;
  private drawnHold: TetrominoType | null = null;
  private drawnHoldUsed = false;
  private drawnNext = '';

  constructor(
    boardCanvas: HTMLCanvasElement,
    holdCanvas: HTMLCanvasElement,
    nextCanvas: HTMLCanvasElement,
  ) {
    this.boardContext = prepareCanvas(boardCanvas, BOARD_PIXEL_WIDTH, BOARD_PIXEL_HEIGHT);
    this.holdContext = prepareCanvas(holdCanvas, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT);
    this.nextContext = prepareCanvas(
      nextCanvas,
      PREVIEW_WIDTH,
      PREVIEW_SLOT_HEIGHT * NEXT_QUEUE_SIZE,
    );
  }

  draw(game: Game): void {
    this.drawBoard(game);
    this.drawHold(game);
    this.drawNext(game);
  }

  private drawBoard(game: Game): void {
    const context = this.boardContext;
    context.fillStyle = BACKGROUND;
    context.fillRect(0, 0, BOARD_PIXEL_WIDTH, BOARD_PIXEL_HEIGHT);
    this.drawGrid(context);
    this.drawLockedCells(context, game);

    if (game.status === 'clearing') this.drawClearingRows(context, game);

    const piece = game.current;
    if (!piece) return;
    const ghostY = game.ghostY();
    if (ghostY > piece.y) this.drawGhost(context, cellsOf({ ...piece, y: ghostY }), COLORS[piece.type]);
    for (const cell of cellsOf(piece)) {
      this.drawBoardCell(context, cell, COLORS[piece.type]);
    }
  }

  private drawGrid(context: CanvasRenderingContext2D): void {
    context.strokeStyle = GRID_LINE;
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 1; x < BOARD_WIDTH; x++) {
      context.moveTo(x * CELL_SIZE + 0.5, 0);
      context.lineTo(x * CELL_SIZE + 0.5, BOARD_PIXEL_HEIGHT);
    }
    for (let y = 1; y < VISIBLE_HEIGHT; y++) {
      context.moveTo(0, y * CELL_SIZE + 0.5);
      context.lineTo(BOARD_PIXEL_WIDTH, y * CELL_SIZE + 0.5);
    }
    context.stroke();
  }

  private drawLockedCells(context: CanvasRenderingContext2D, game: Game): void {
    for (let y = HIDDEN_HEIGHT; y < BOARD_HEIGHT; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const id = game.board.get(x, y);
        if (id !== 0) this.drawBoardCell(context, { x, y }, COLORS[typeFromId(id)]);
      }
    }
  }

  private drawClearingRows(context: CanvasRenderingContext2D, game: Game): void {
    context.fillStyle = `rgba(255, 255, 255, ${0.9 * (1 - game.clearProgress)})`;
    for (const row of game.clearingRowsInProgress) {
      if (row < HIDDEN_HEIGHT) continue;
      context.fillRect(0, (row - HIDDEN_HEIGHT) * CELL_SIZE, BOARD_PIXEL_WIDTH, CELL_SIZE);
    }
  }

  private drawGhost(context: CanvasRenderingContext2D, cells: Cell[], color: string): void {
    for (const cell of cells) {
      const x = cell.x * CELL_SIZE;
      const y = (cell.y - HIDDEN_HEIGHT) * CELL_SIZE;
      context.fillStyle = color;
      context.globalAlpha = 0.18;
      context.fillRect(x + 1, y + 1, CELL_SIZE - 2, CELL_SIZE - 2);
      context.globalAlpha = 0.6;
      context.strokeStyle = color;
      context.lineWidth = 2;
      context.strokeRect(x + 2, y + 2, CELL_SIZE - 4, CELL_SIZE - 4);
    }
    context.globalAlpha = 1;
  }

  /** Cells above the visible field simply fall outside the canvas. */
  private drawBoardCell(context: CanvasRenderingContext2D, cell: Cell, color: string): void {
    drawCell(
      context,
      cell.x * CELL_SIZE,
      (cell.y - HIDDEN_HEIGHT) * CELL_SIZE,
      CELL_SIZE,
      color,
    );
  }

  private drawHold(game: Game): void {
    if (game.hold === this.drawnHold && game.holdUsed === this.drawnHoldUsed) return;
    this.drawnHold = game.hold;
    this.drawnHoldUsed = game.holdUsed;
    this.holdContext.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT);
    if (!game.hold) return;
    this.holdContext.globalAlpha = game.holdUsed ? DIMMED_ALPHA : 1;
    drawPreview(this.holdContext, game.hold, 0, 0, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT);
    this.holdContext.globalAlpha = 1;
  }

  private drawNext(game: Game): void {
    const queue = game.nextQueue;
    const key = queue.join('');
    if (key === this.drawnNext) return;
    this.drawnNext = key;
    this.nextContext.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_SLOT_HEIGHT * NEXT_QUEUE_SIZE);
    queue.forEach((type, index) => {
      drawPreview(
        this.nextContext,
        type,
        0,
        index * PREVIEW_SLOT_HEIGHT,
        PREVIEW_WIDTH,
        PREVIEW_SLOT_HEIGHT,
      );
    });
  }
}
