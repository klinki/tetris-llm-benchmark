import { BOARD_HEIGHT, BOARD_WIDTH, HIDDEN_ROWS, type TetrisGame } from './game.js';
import { cellsFor, PIECE_COLORS, PIECE_SHAPES, type Piece, type PieceType, type Point } from './pieces.js';

export const CELL_SIZE = 30;
export const BOARD_PIXEL_WIDTH = BOARD_WIDTH * CELL_SIZE;
export const BOARD_PIXEL_HEIGHT = BOARD_HEIGHT * CELL_SIZE;

function roundedRect(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function rgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const red = Number.parseInt(value.slice(0, 2), 16);
  const green = Number.parseInt(value.slice(2, 4), 16);
  const blue = Number.parseInt(value.slice(4, 6), 16);
  return `rgba(${red}, ${green}, ${blue}, ${alpha})`;
}

/** Draw a softly bevelled tetromino cell. All dimensions are logical pixels. */
export function drawBlock(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  alpha = 1,
): void {
  if (size <= 0) return;
  const gap = Math.max(1, size * 0.065);
  const left = x + gap;
  const top = y + gap;
  const blockSize = size - gap * 2;
  const radius = Math.max(2, size * 0.14);

  context.save();
  context.globalAlpha = alpha;
  context.shadowColor = rgba(color, 0.24);
  context.shadowBlur = size * 0.22;
  context.shadowOffsetY = size * 0.08;
  roundedRect(context, left, top, blockSize, blockSize, radius);
  const gradient = context.createLinearGradient(left, top, left + blockSize, top + blockSize);
  gradient.addColorStop(0, '#ffffff');
  gradient.addColorStop(0.08, color);
  gradient.addColorStop(0.72, color);
  gradient.addColorStop(1, '#000000');
  context.fillStyle = gradient;
  context.fill();
  context.shadowColor = 'transparent';
  context.shadowBlur = 0;
  context.shadowOffsetY = 0;

  // The small inset shine makes locked and active cells read as the same set.
  roundedRect(context, left + size * 0.1, top + size * 0.09, blockSize - size * 0.2, size * 0.1, size * 0.04);
  context.fillStyle = 'rgba(255, 255, 255, 0.28)';
  context.fill();
  roundedRect(context, left + size * 0.1, top + blockSize - size * 0.17, blockSize - size * 0.2, size * 0.08, size * 0.03);
  context.fillStyle = 'rgba(0, 0, 0, 0.17)';
  context.fill();
  context.restore();
}

function drawGhostBlock(context: CanvasRenderingContext2D, x: number, y: number, color: string): void {
  const gap = 3;
  context.save();
  roundedRect(context, x + gap, y + gap, CELL_SIZE - gap * 2, CELL_SIZE - gap * 2, 5);
  context.fillStyle = rgba(color, 0.055);
  context.fill();
  context.setLineDash([3, 3]);
  context.lineWidth = 1.25;
  context.strokeStyle = rgba(color, 0.48);
  context.stroke();
  context.restore();
}

export class BoardRenderer {
  private readonly context: CanvasRenderingContext2D;
  private readonly pixelRatio: number;

  public constructor(private readonly canvas: HTMLCanvasElement) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Canvas 2D is not supported in this browser.');
    this.context = context;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BOARD_PIXEL_WIDTH * this.pixelRatio;
    canvas.height = BOARD_PIXEL_HEIGHT * this.pixelRatio;
    this.context.setTransform(this.pixelRatio, 0, 0, this.pixelRatio, 0, 0);
  }

  public render(game: TetrisGame): void {
    const context = this.context;
    context.clearRect(0, 0, BOARD_PIXEL_WIDTH, BOARD_PIXEL_HEIGHT);
    context.fillStyle = '#0b1321';
    context.fillRect(0, 0, BOARD_PIXEL_WIDTH, BOARD_PIXEL_HEIGHT);

    this.drawGrid();

    const ghost = game.getGhostPiece();
    if (ghost && game.active && ghost.y !== game.active.y) this.drawPiece(ghost, true);

    for (let row = HIDDEN_ROWS; row < HIDDEN_ROWS + BOARD_HEIGHT; row += 1) {
      for (let column = 0; column < BOARD_WIDTH; column += 1) {
        const cell = game.board[row][column];
        if (cell) {
          drawBlock(
            context,
            column * CELL_SIZE,
            (row - HIDDEN_ROWS) * CELL_SIZE,
            CELL_SIZE,
            PIECE_COLORS[cell],
          );
        }
      }
    }

    if (game.active) this.drawPiece(game.active, false);

    // A very subtle top fade gives the playfield depth without hiding cells.
    const topFade = context.createLinearGradient(0, 0, 0, CELL_SIZE * 2);
    topFade.addColorStop(0, 'rgba(5, 10, 19, 0.25)');
    topFade.addColorStop(1, 'rgba(5, 10, 19, 0)');
    context.fillStyle = topFade;
    context.fillRect(0, 0, BOARD_PIXEL_WIDTH, CELL_SIZE * 2);
  }

  private drawGrid(): void {
    const context = this.context;
    context.save();
    context.lineWidth = 1;
    context.strokeStyle = 'rgba(146, 173, 211, 0.065)';
    context.beginPath();
    for (let column = 1; column < BOARD_WIDTH; column += 1) {
      const x = column * CELL_SIZE + 0.5;
      context.moveTo(x, 0);
      context.lineTo(x, BOARD_PIXEL_HEIGHT);
    }
    for (let row = 1; row < BOARD_HEIGHT; row += 1) {
      const y = row * CELL_SIZE + 0.5;
      context.moveTo(0, y);
      context.lineTo(BOARD_PIXEL_WIDTH, y);
    }
    context.stroke();
    context.restore();
  }

  private drawPiece(piece: Piece, ghost: boolean): void {
    for (const cell of cellsFor(piece)) {
      const visibleY = cell.y - HIDDEN_ROWS;
      if (visibleY < 0 || visibleY >= BOARD_HEIGHT || cell.x < 0 || cell.x >= BOARD_WIDTH) continue;
      if (ghost) {
        drawGhostBlock(this.context, cell.x * CELL_SIZE, visibleY * CELL_SIZE, PIECE_COLORS[piece.type]);
      } else {
        drawBlock(
          this.context,
          cell.x * CELL_SIZE,
          visibleY * CELL_SIZE,
          CELL_SIZE,
          PIECE_COLORS[piece.type],
        );
      }
    }
  }
}

/** Render a centered, rotation-0 preview into one of the small UI canvases. */
export function renderPreview(canvas: HTMLCanvasElement, type: PieceType | null, preferredCellSize = 18): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const width = 160;
  const height = 72;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  if (!type) return;

  const shape = PIECE_SHAPES[type][0];
  const minX = Math.min(...shape.map((cell: Point) => cell.x));
  const maxX = Math.max(...shape.map((cell: Point) => cell.x));
  const minY = Math.min(...shape.map((cell: Point) => cell.y));
  const maxY = Math.max(...shape.map((cell: Point) => cell.y));
  const columns = maxX - minX + 1;
  const rows = maxY - minY + 1;
  const size = Math.min(preferredCellSize, 112 / columns, 48 / rows);
  const originX = (width - columns * size) / 2 - minX * size;
  const originY = (height - rows * size) / 2 - minY * size;
  for (const cell of shape) {
    drawBlock(context, originX + cell.x * size, originY + cell.y * size, size, PIECE_COLORS[type]);
  }
}
