/** Canvas rendering for the Tetris game. Pure drawing, no game rules. */

import { BOARD_HEIGHT, BOARD_WIDTH, HIDDEN_ROWS, type TetrisGame } from "./game.js";
import { getCells, PIECE_COLORS, type PieceType } from "./tetromino.js";

export const CELL = 30;
const BOARD_W = BOARD_WIDTH * CELL;
const BOARD_H = BOARD_HEIGHT * CELL;

function shade(hex: string, factor: number): string {
  const n = parseInt(hex.slice(1), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const r = clamp(((n >> 16) & 0xff) * factor);
  const g = clamp(((n >> 8) & 0xff) * factor);
  const b = clamp((n & 0xff) * factor);
  return `rgb(${r},${g},${b})`;
}

function drawBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  color: string,
  ghost = false,
): void {
  if (ghost) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2.5, y + 2.5, size - 5, size - 5);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = color;
    ctx.fillRect(x + 2.5, y + 2.5, size - 5, size - 5);
    ctx.globalAlpha = 1;
    return;
  }
  ctx.fillStyle = color;
  ctx.fillRect(x, y, size, size);
  ctx.fillStyle = shade(color, 1.35);
  ctx.fillRect(x, y, size, size * 0.22);
  ctx.fillRect(x, y, size * 0.22, size);
  ctx.fillStyle = shade(color, 0.55);
  ctx.fillRect(x, y + size * 0.78, size, size * 0.22);
  ctx.fillRect(x + size * 0.78, y, size * 0.22, size);
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
}

function drawPieceAt(
  ctx: CanvasRenderingContext2D,
  type: PieceType,
  rotation: number,
  originX: number,
  originY: number,
  size: number,
  ghost = false,
): void {
  for (const [cx, cy] of getCells(type, rotation)) {
    drawBlock(ctx, originX + cx * size, originY + cy * size, size, PIECE_COLORS[type], ghost);
  }
}

/** Centred mini piece (spawn orientation) inside a box. */
export function drawMiniPiece(
  ctx: CanvasRenderingContext2D,
  type: PieceType | null,
  boxX: number,
  boxY: number,
  boxW: number,
  boxH: number,
  dimmed = false,
): void {
  ctx.clearRect(boxX, boxY, boxW, boxH);
  if (!type) return;
  const cells = getCells(type, 0);
  const xs = cells.map(([x]) => x);
  const ys = cells.map(([, y]) => y);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const h = Math.max(...ys) - Math.min(...ys) + 1;
  const size = Math.min((boxW - 16) / w, (boxH - 16) / h, 22);
  const startX = boxX + (boxW - size * w) / 2 - Math.min(...xs) * size;
  const startY = boxY + (boxH - size * h) / 2 - Math.min(...ys) * size;
  ctx.save();
  if (dimmed) ctx.globalAlpha = 0.35;
  drawPieceAt(ctx, type, 0, startX, startY, size);
  ctx.restore();
}

export function renderBoard(ctx: CanvasRenderingContext2D, game: TetrisGame): void {
  ctx.clearRect(0, 0, BOARD_W, BOARD_H);
  ctx.fillStyle = "#0b0e1a";
  ctx.fillRect(0, 0, BOARD_W, BOARD_H);

  // Grid.
  ctx.strokeStyle = "rgba(255,255,255,0.07)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x++) {
    ctx.moveTo(x * CELL + 0.5, 0);
    ctx.lineTo(x * CELL + 0.5, BOARD_H);
  }
  for (let y = 1; y < BOARD_HEIGHT; y++) {
    ctx.moveTo(0, y * CELL + 0.5);
    ctx.lineTo(BOARD_W, y * CELL + 0.5);
  }
  ctx.stroke();

  // Locked cells (visible rows only).
  for (let row = HIDDEN_ROWS; row < game.board.length; row++) {
    const screenY = (row - HIDDEN_ROWS) * CELL;
    for (let col = 0; col < BOARD_WIDTH; col++) {
      const cell = game.board[row][col];
      if (cell) drawBlock(ctx, col * CELL, screenY, CELL, PIECE_COLORS[cell]);
    }
  }

  if (!game.active || game.gameOver) return;

  // Ghost piece.
  const ghostY = game.getGhostY();
  if (ghostY !== game.active.y) {
    drawPieceAt(
      ctx,
      game.active.type,
      game.active.rotation,
      game.active.x * CELL,
      (ghostY - HIDDEN_ROWS) * CELL,
      CELL,
      true,
    );
  }

  // Active piece. Cells still in the hidden buffer are clipped by the
  // canvas naturally (negative coordinates render above the top edge).
  drawPieceAt(
    ctx,
    game.active.type,
    game.active.rotation,
    game.active.x * CELL,
    (game.active.y - HIDDEN_ROWS) * CELL,
    CELL,
  );
}
