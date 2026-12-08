import { BOARD_WIDTH, HIDDEN_ROWS, PIECES, VISIBLE_ROWS, type Matrix, type PieceType } from '../game/constants.js';
import type { Game } from '../game/game.js';

const LOGICAL_WIDTH = BOARD_WIDTH * 30;
const LOGICAL_HEIGHT = VISIBLE_ROWS * 30;
const CELL_SIZE = 30;

export const PIECE_COLORS: Record<PieceType, string> = {
  I: PIECES.I.color,
  J: PIECES.J.color,
  L: PIECES.L.color,
  O: PIECES.O.color,
  S: PIECES.S.color,
  T: PIECES.T.color,
  Z: PIECES.Z.color,
};

function configureCanvas(canvas: HTMLCanvasElement, logicalWidth: number, logicalHeight: number): CanvasRenderingContext2D {
  const cssWidth = canvas.clientWidth || logicalWidth;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round((cssWidth * logicalHeight) / logicalWidth * ratio);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not supported in this browser.');
  const scale = canvas.width / logicalWidth;
  context.setTransform(scale, 0, 0, scale, 0, 0);
  return context;
}

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  context.beginPath();
  context.roundRect(x, y, width, height, radius);
}

function drawBlock(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  ghost = false,
): void {
  const inset = ghost ? 3 : 1.5;
  const drawX = x + inset;
  const drawY = y + inset;
  const drawSize = size - inset * 2;

  context.save();
  if (ghost) {
    context.globalAlpha = 0.34;
    context.strokeStyle = color;
    context.lineWidth = 1.5;
    context.setLineDash([4, 3]);
    roundedRect(context, drawX, drawY, drawSize, drawSize, 4);
    context.stroke();
    context.restore();
    return;
  }

  const gradient = context.createLinearGradient(drawX, drawY, drawX, drawY + drawSize);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, `${color}b8`);
  context.fillStyle = gradient;
  roundedRect(context, drawX, drawY, drawSize, drawSize, 4);
  context.fill();

  context.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  context.lineWidth = 1;
  context.stroke();

  context.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  context.beginPath();
  context.moveTo(drawX + 4, drawY + 4);
  context.lineTo(drawX + drawSize - 4, drawY + 4);
  context.stroke();
  context.restore();
}

export class BoardRenderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly game: Game;
  private context: CanvasRenderingContext2D;

  constructor(canvas: HTMLCanvasElement, game: Game) {
    this.canvas = canvas;
    this.game = game;
    this.context = configureCanvas(canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
  }

  resize(): void {
    this.context = configureCanvas(this.canvas, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    this.render();
  }

  render(): void {
    const context = this.context;
    context.clearRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const background = context.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    background.addColorStop(0, '#0a1222');
    background.addColorStop(1, '#070c17');
    context.fillStyle = background;
    context.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    context.strokeStyle = 'rgba(148, 163, 184, 0.075)';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 1; x < BOARD_WIDTH; x += 1) {
      context.moveTo(x * CELL_SIZE + 0.5, 0);
      context.lineTo(x * CELL_SIZE + 0.5, LOGICAL_HEIGHT);
    }
    for (let y = 1; y < VISIBLE_ROWS; y += 1) {
      context.moveTo(0, y * CELL_SIZE + 0.5);
      context.lineTo(LOGICAL_WIDTH, y * CELL_SIZE + 0.5);
    }
    context.stroke();

    for (let row = HIDDEN_ROWS; row < this.game.board.length; row += 1) {
      const visibleRow = row - HIDDEN_ROWS;
      for (let column = 0; column < BOARD_WIDTH; column += 1) {
        const cell = this.game.board[row]?.[column];
        if (cell) drawBlock(context, column * CELL_SIZE, visibleRow * CELL_SIZE, CELL_SIZE, PIECE_COLORS[cell]);
      }
    }

    const active = this.game.active;
    if (!active) return;
    const shape = PIECES[active.type].states[active.rotation] as Matrix;

    if (this.game.status !== 'gameover') {
      const ghostY = this.game.ghostY;
      if (ghostY !== null && ghostY !== active.y) {
        for (let row = 0; row < shape.length; row += 1) {
          for (let column = 0; column < shape[row]!.length; column += 1) {
            if (!shape[row]![column]) continue;
            const y = ghostY + row;
            if (y >= HIDDEN_ROWS) {
              drawBlock(
                context,
                (active.x + column) * CELL_SIZE,
                (y - HIDDEN_ROWS) * CELL_SIZE,
                CELL_SIZE,
                PIECE_COLORS[active.type],
                true,
              );
            }
          }
        }
      }
    }

    for (let row = 0; row < shape.length; row += 1) {
      for (let column = 0; column < shape[row]!.length; column += 1) {
        if (!shape[row]![column]) continue;
        const y = active.y + row;
        if (y >= HIDDEN_ROWS) {
          drawBlock(
            context,
            (active.x + column) * CELL_SIZE,
            (y - HIDDEN_ROWS) * CELL_SIZE,
            CELL_SIZE,
            PIECE_COLORS[active.type],
          );
        }
      }
    }
  }
}

export function renderPreview(canvas: HTMLCanvasElement, type: PieceType | null): void {
  const context = configureCanvas(canvas, 120, 80);
  context.clearRect(0, 0, 120, 80);
  if (!type) return;

  const shape = PIECES[type].states[0] as Matrix;
  let minColumn = shape[0]!.length;
  let maxColumn = 0;
  let minRow = shape.length;
  let maxRow = 0;

  for (let row = 0; row < shape.length; row += 1) {
    for (let column = 0; column < shape[row]!.length; column += 1) {
      if (!shape[row]![column]) continue;
      minColumn = Math.min(minColumn, column);
      maxColumn = Math.max(maxColumn, column);
      minRow = Math.min(minRow, row);
      maxRow = Math.max(maxRow, row);
    }
  }

  const width = maxColumn - minColumn + 1;
  const height = maxRow - minRow + 1;
  const size = Math.floor(Math.min(23, 100 / width, 64 / height));
  const startX = (120 - width * size) / 2;
  const startY = (80 - height * size) / 2;

  for (let row = minRow; row <= maxRow; row += 1) {
    for (let column = minColumn; column <= maxColumn; column += 1) {
      if (!shape[row]![column]) continue;
      drawBlock(context, startX + (column - minColumn) * size, startY + (row - minRow) * size, size, PIECE_COLORS[type]);
    }
  }
}
