import type { TetrisGame } from './game.js';
import { BOARD_HEIGHT, BOARD_WIDTH, PIECE_COLORS, ROTATIONS } from './tetromino.js';
import type { TetrominoType } from './types.js';

interface Flash {
  rows: number[];
  startedAt: number;
}

const DARKER_COLORS = new Map<string, string>();

function shade(hex: string, amount: number): string {
  const key = `${hex}:${amount}`;
  const cached = DARKER_COLORS.get(key);
  if (cached) return cached;
  const value = Number.parseInt(hex.slice(1), 16);
  const red = Math.max(0, Math.min(255, (value >> 16) + amount));
  const green = Math.max(0, Math.min(255, ((value >> 8) & 0xff) + amount));
  const blue = Math.max(0, Math.min(255, (value & 0xff) + amount));
  const result = `rgb(${red}, ${green}, ${blue})`;
  DARKER_COLORS.set(key, result);
  return result;
}

export class BoardRenderer {
  private flash: Flash | null = null;

  constructor(private readonly canvas: HTMLCanvasElement) {}

  flashRows(rows: number[]): void {
    if (rows.length > 0) this.flash = { rows, startedAt: performance.now() };
  }

  draw(game: TetrisGame, now = performance.now()): void {
    const context = this.canvas.getContext('2d');
    if (!context) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(rect.width * dpr);
    const pixelHeight = Math.round(rect.height * dpr);
    if (this.canvas.width !== pixelWidth || this.canvas.height !== pixelHeight) {
      this.canvas.width = pixelWidth;
      this.canvas.height = pixelHeight;
    }
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    context.clearRect(0, 0, rect.width, rect.height);

    const cellSize = Math.min(rect.width / BOARD_WIDTH, rect.height / BOARD_HEIGHT);
    const offsetX = (rect.width - cellSize * BOARD_WIDTH) / 2;
    const offsetY = (rect.height - cellSize * BOARD_HEIGHT) / 2;

    const background = context.createLinearGradient(0, 0, 0, rect.height);
    background.addColorStop(0, '#11182a');
    background.addColorStop(1, '#0a0e1a');
    context.fillStyle = background;
    context.fillRect(offsetX, offsetY, cellSize * BOARD_WIDTH, cellSize * BOARD_HEIGHT);

    context.strokeStyle = 'rgba(148, 163, 184, 0.075)';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 1; x < BOARD_WIDTH; x += 1) {
      const position = offsetX + x * cellSize;
      context.moveTo(position, offsetY);
      context.lineTo(position, offsetY + BOARD_HEIGHT * cellSize);
    }
    for (let y = 1; y < BOARD_HEIGHT; y += 1) {
      const position = offsetY + y * cellSize;
      context.moveTo(offsetX, position);
      context.lineTo(offsetX + BOARD_WIDTH * cellSize, position);
    }
    context.stroke();

    for (let y = 0; y < BOARD_HEIGHT; y += 1) {
      for (let x = 0; x < BOARD_WIDTH; x += 1) {
        const cell = game.board[y]?.[x];
        if (cell) this.drawBlock(context, offsetX + x * cellSize, offsetY + y * cellSize, cellSize, PIECE_COLORS[cell]);
      }
    }

    if (game.active && game.phase !== 'gameover') {
      const ghostY = game.ghostY();
      if (ghostY !== game.active.y) {
        this.drawPiece(
          context,
          game.active.type,
          game.active.rotation,
          game.active.x,
          ghostY,
          offsetX,
          offsetY,
          cellSize,
          true,
        );
      }
      this.drawPiece(
        context,
        game.active.type,
        game.active.rotation,
        game.active.x,
        game.active.y,
        offsetX,
        offsetY,
        cellSize,
        false,
      );
    }

    if (this.flash) {
      const elapsed = now - this.flash.startedAt;
      if (elapsed >= 220) {
        this.flash = null;
      } else {
        context.save();
        context.globalAlpha = (1 - elapsed / 220) * 0.72;
        context.fillStyle = '#ffffff';
        for (const row of this.flash.rows) {
          context.fillRect(offsetX, offsetY + row * cellSize, BOARD_WIDTH * cellSize, cellSize);
        }
        context.restore();
      }
    }
  }

  private drawPiece(
    context: CanvasRenderingContext2D,
    type: TetrominoType,
    rotation: number,
    pieceX: number,
    pieceY: number,
    offsetX: number,
    offsetY: number,
    cellSize: number,
    ghost: boolean,
  ): void {
    const matrix = ROTATIONS[type][rotation as 0 | 1 | 2 | 3];
    const color = PIECE_COLORS[type];
    for (let y = 0; y < matrix.length; y += 1) {
      for (let x = 0; x < matrix.length; x += 1) {
        if (!matrix[y]?.[x]) continue;
        const boardY = pieceY + y;
        if (boardY < 0) continue;
        this.drawBlock(
          context,
          offsetX + (pieceX + x) * cellSize,
          offsetY + boardY * cellSize,
          cellSize,
          color,
          ghost,
        );
      }
    }
  }

  private drawBlock(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    ghost = false,
  ): void {
    const inset = Math.max(1, size * 0.045);
    const left = x + inset;
    const top = y + inset;
    const width = size - inset * 2;
    const radius = Math.max(2, size * 0.12);

    context.save();
    context.beginPath();
    context.roundRect(left, top, width, width, radius);
    if (ghost) {
      context.globalAlpha = 0.55;
      context.strokeStyle = color;
      context.lineWidth = Math.max(1.5, size * 0.065);
      context.stroke();
    } else {
      const gradient = context.createLinearGradient(left, top, left, top + width);
      gradient.addColorStop(0, color);
      gradient.addColorStop(1, shade(color, -18));
      context.fillStyle = gradient;
      context.fill();
      context.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      context.lineWidth = Math.max(1, size * 0.035);
      context.stroke();

      context.beginPath();
      context.moveTo(left + radius, top + width * 0.24);
      context.lineTo(left + width * 0.25, top + radius);
      context.lineTo(left + width * 0.75, top + radius);
      context.lineTo(left + width - radius, top + width * 0.24);
      context.strokeStyle = 'rgba(255, 255, 255, 0.23)';
      context.stroke();
    }
    context.restore();
  }
}

export function drawPiecePreview(canvas: HTMLCanvasElement, type: TetrominoType | null): void {
  const context = canvas.getContext('2d');
  if (!context) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const pixelWidth = Math.round(rect.width * dpr);
  const pixelHeight = Math.round(rect.height * dpr);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  context.clearRect(0, 0, rect.width, rect.height);
  if (!type) return;

  const matrix = ROTATIONS[type][0];
  let minX = matrix.length;
  let minY = matrix.length;
  let maxX = 0;
  let maxY = 0;
  for (let y = 0; y < matrix.length; y += 1) {
    for (let x = 0; x < matrix.length; x += 1) {
      if (!matrix[y]?.[x]) continue;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
    }
  }

  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const cell = Math.min(rect.width / (width + 1.2), rect.height / (height + 1.2), 25);
  const offsetX = (rect.width - width * cell) / 2;
  const offsetY = (rect.height - height * cell) / 2;
  const color = PIECE_COLORS[type];
  const gradient = context.createLinearGradient(0, offsetY, 0, offsetY + height * cell);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, color);
  context.fillStyle = gradient;

  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      if (!matrix[y]?.[x]) continue;
      const inset = Math.max(1, cell * 0.05);
      context.beginPath();
      context.roundRect(
        offsetX + (x - minX) * cell + inset,
        offsetY + (y - minY) * cell + inset,
        cell - inset * 2,
        cell - inset * 2,
        Math.max(2, cell * 0.12),
      );
      context.fill();
      context.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      context.lineWidth = 1;
      context.stroke();
    }
  }
}
