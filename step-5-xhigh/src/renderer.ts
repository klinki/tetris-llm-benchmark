import { COLS, ROWS, type PieceType } from "./types.js";
import { PIECES } from "./pieces.js";
import type { TetrisGame } from "./game.js";

const COLORS = {
  background: "#080d1a",
  grid: "rgba(137, 160, 205, 0.065)",
  ghost: "rgba(183, 208, 255, 0.22)",
};

interface Context2D extends CanvasRenderingContext2D {}

function roundedRect(ctx: Context2D, x: number, y: number, width: number, height: number, radius: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

export function prepareCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is not available in this browser.");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  return ctx;
}

function drawBlock(
  ctx: Context2D,
  x: number,
  y: number,
  size: number,
  type: PieceType,
  ghost = false,
): void {
  const definition = PIECES[type];
  const inset = Math.max(1, size * 0.045);
  if (ghost) {
    ctx.save();
    ctx.strokeStyle = COLORS.ghost;
    ctx.lineWidth = Math.max(1.5, size * 0.07);
    roundedRect(ctx, x + inset * 2, y + inset * 2, size - inset * 4, size - inset * 4, size * 0.1);
    ctx.stroke();
    ctx.fillStyle = "rgba(180, 205, 255, 0.035)";
    ctx.fill();
    ctx.restore();
    return;
  }

  const gradient = ctx.createLinearGradient(x, y, x, y + size);
  gradient.addColorStop(0, definition.highlight);
  gradient.addColorStop(0.32, definition.color);
  gradient.addColorStop(1, definition.shadow);
  ctx.fillStyle = gradient;
  roundedRect(ctx, x + inset, y + inset, size - inset * 2, size - inset * 2, size * 0.1);
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x + size * 0.2, y + size * 0.18);
  ctx.lineTo(x + size * 0.8, y + size * 0.18);
  ctx.stroke();

  ctx.fillStyle = "rgba(4, 9, 20, 0.13)";
  ctx.fillRect(x + size * 0.18, y + size * 0.78, size * 0.64, size * 0.06);
}

export interface BoardRenderOptions {
  clearMessage: string | null;
}

export function drawBoard(
  ctx: CanvasRenderingContext2D,
  game: TetrisGame,
  width: number,
  height: number,
  options: BoardRenderOptions = { clearMessage: null },
): void {
  const cell = width / COLS;
  ctx.clearRect(0, 0, width, height);
  const background = ctx.createLinearGradient(0, 0, 0, height);
  background.addColorStop(0, "#0c1427");
  background.addColorStop(1, "#070b16");
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < COLS; x++) {
    ctx.moveTo(Math.round(x * cell) + 0.5, 0);
    ctx.lineTo(Math.round(x * cell) + 0.5, height);
  }
  for (let y = 1; y < ROWS; y++) {
    ctx.moveTo(0, Math.round(y * cell) + 0.5);
    ctx.lineTo(width, Math.round(y * cell) + 0.5);
  }
  ctx.stroke();

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const piece = game.board[row]?.[col];
      if (piece) drawBlock(ctx, col * cell, row * cell, cell, piece);
    }
  }

  if (game.active) {
    const active = game.active;
    const matrix = PIECES[active.type].rotations[active.rotation]!;
    const ghost = game.ghostY();
    if (ghost !== active.y) {
      for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row]!.length; col++) {
          if (matrix[row]![col] && ghost + row >= 0) {
            drawBlock(ctx, (active.x + col) * cell, (ghost + row) * cell, cell, active.type, true);
          }
        }
      }
    }
    for (let row = 0; row < matrix.length; row++) {
      for (let col = 0; col < matrix[row]!.length; col++) {
        if (matrix[row]![col] && active.y + row >= 0) {
          drawBlock(ctx, (active.x + col) * cell, (active.y + row) * cell, cell, active.type);
        }
      }
    }
  }

  if (options.clearMessage) {
    ctx.save();
    ctx.font = "700 12px system-ui, sans-serif";
    ctx.textAlign = "center";
    const textWidth = ctx.measureText(options.clearMessage).width;
    const boxWidth = textWidth + 36;
    ctx.fillStyle = "rgba(8, 13, 26, 0.88)";
    roundedRect(ctx, (width - boxWidth) / 2, height * 0.42, boxWidth, 38, 19);
    ctx.fill();
    ctx.strokeStyle = "rgba(103, 232, 249, 0.4)";
    ctx.stroke();
    ctx.fillStyle = "#9df3ff";
    ctx.fillText(options.clearMessage, width / 2, height * 0.42 + 24);
    ctx.restore();
  }
}

function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  centerX: number,
  centerY: number,
  size: number,
): void {
  const matrix = PIECES[type].rotations[0]!;
  let minX = matrix.length;
  let minY = matrix.length;
  let maxX = 0;
  let maxY = 0;
  matrix.forEach((row, y) => row.forEach((value, x) => {
    if (!value) return;
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }));
  const pieceWidth = (maxX - minX + 1) * size;
  const pieceHeight = (maxY - minY + 1) * size;
  const startX = centerX - pieceWidth / 2 - minX * size;
  const startY = centerY - pieceHeight / 2 - minY * size;
  matrix.forEach((row, y) => row.forEach((value, x) => {
    if (value) drawBlock(ctx, startX + x * size, startY + y * size, size, type);
  }));
}

export function drawHold(ctx: CanvasRenderingContext2D, type: PieceType | null, canHold: boolean): void {
  ctx.clearRect(0, 0, 144, 92);
  if (type) {
    ctx.globalAlpha = canHold ? 1 : 0.38;
    drawMiniPiece(ctx, type, 72, 46, 21);
    ctx.globalAlpha = 1;
  } else {
    ctx.save();
    ctx.strokeStyle = "rgba(137, 160, 205, 0.16)";
    ctx.setLineDash([4, 5]);
    roundedRect(ctx, 16, 12, 112, 68, 8);
    ctx.stroke();
    ctx.fillStyle = "rgba(137, 160, 205, 0.38)";
    ctx.font = "600 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("EMPTY", 72, 50);
    ctx.restore();
  }
}

export function drawNext(ctx: CanvasRenderingContext2D, pieces: PieceType[]): void {
  ctx.clearRect(0, 0, 144, 340);
  pieces.slice(0, 5).forEach((type, index) => {
    const y = 34 + index * 68;
    if (index > 0) {
      ctx.strokeStyle = "rgba(137, 160, 205, 0.09)";
      ctx.beginPath();
      ctx.moveTo(18, index * 68);
      ctx.lineTo(126, index * 68);
      ctx.stroke();
    }
    drawMiniPiece(ctx, type, 72, y, index === 0 ? 19 : 16);
  });
}
