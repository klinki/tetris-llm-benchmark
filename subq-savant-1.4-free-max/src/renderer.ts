import { COLS, HIDDEN_ROWS, VISIBLE_ROWS } from "./board.js";
import type { Game } from "./game.js";
import { COLORS, ROTATIONS, pieceCells, type PieceType } from "./piece.js";

const NEXT_PREVIEW_COUNT = 5;
const FONT_STACK = 'ui-monospace, SFMono-Regular, Menlo, monospace';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private cell = 24;
  private boardX = 0;
  private boardY = 0;
  private panelX = 0;
  private panelWidth = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas context is not available");
    this.ctx = ctx;
  }

  resize(): void {
    const dpr = window.devicePixelRatio || 1;
    this.width = this.canvas.clientWidth;
    this.height = this.canvas.clientHeight;
    this.canvas.width = Math.round(this.width * dpr);
    this.canvas.height = Math.round(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padding = Math.min(48, Math.max(16, this.width * 0.04));
    this.cell = Math.max(
      8,
      Math.floor(
        Math.min(
          (this.height - padding * 2) / VISIBLE_ROWS,
          (this.width - padding * 2) / (COLS + 8),
        ),
      ),
    );

    const boardWidth = COLS * this.cell;
    const boardHeight = VISIBLE_ROWS * this.cell;
    const gap = this.cell * 2;
    this.panelWidth = this.cell * 6;
    const totalWidth = boardWidth + gap + this.panelWidth;
    this.boardX = Math.round((this.width - totalWidth) / 2);
    this.boardY = Math.round((this.height - boardHeight) / 2);
    this.panelX = this.boardX + boardWidth + gap;
  }

  render(game: Game): void {
    this.ctx.clearRect(0, 0, this.width, this.height);
    this.drawBoard(game);
    this.drawPanel(game);
    if (game.state === "gameover") this.drawGameOver();
  }

  private drawBoard(game: Game): void {
    const ctx = this.ctx;
    const c = this.cell;
    const width = COLS * c;
    const height = VISIBLE_ROWS * c;

    ctx.save();
    roundRectPath(ctx, this.boardX - 6, this.boardY - 6, width + 12, height + 12, 10);
    ctx.fillStyle = "rgba(255, 255, 255, 0.025)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x += 1) {
      const px = this.boardX + x * c + 0.5;
      ctx.moveTo(px, this.boardY);
      ctx.lineTo(px, this.boardY + height);
    }
    for (let y = 1; y < VISIBLE_ROWS; y += 1) {
      const py = this.boardY + y * c + 0.5;
      ctx.moveTo(this.boardX, py);
      ctx.lineTo(this.boardX + width, py);
    }
    ctx.stroke();
    ctx.restore();

    for (let y = HIDDEN_ROWS; y < HIDDEN_ROWS + VISIBLE_ROWS; y += 1) {
      for (let x = 0; x < COLS; x += 1) {
        const type = game.board.grid[y][x];
        if (type) {
          this.drawBlock(this.boardX + x * c, this.boardY + (y - HIDDEN_ROWS) * c, c, COLORS[type]);
        }
      }
    }

    const piece = game.current;
    if (!piece) return;

    const ghostY = game.ghostY();
    for (const cell of pieceCells({ ...piece, y: ghostY })) {
      if (cell.y < HIDDEN_ROWS) continue;
      this.drawGhost(
        this.boardX + cell.x * c,
        this.boardY + (cell.y - HIDDEN_ROWS) * c,
        c,
        COLORS[piece.type],
      );
    }

    for (const cell of pieceCells(piece)) {
      if (cell.y < HIDDEN_ROWS) continue;
      this.drawBlock(
        this.boardX + cell.x * c,
        this.boardY + (cell.y - HIDDEN_ROWS) * c,
        c,
        COLORS[piece.type],
      );
    }
  }

  private drawPanel(game: Game): void {
    const c = this.cell;
    const x = this.panelX;
    const width = this.panelWidth;
    let y = this.boardY;

    this.drawLabel("HOLD", x, y);
    y += c * 0.8;
    this.drawBox(x, y, width, c * 2.6);
    if (game.hold) {
      this.drawPreview(
        game.hold,
        x + width / 2,
        y + c * 1.3,
        c * 0.85,
        game.holdUsed ? 0.4 : 1,
      );
    }
    y += c * 3.3;

    this.drawLabel("NEXT", x, y);
    y += c * 0.8;
    for (let i = 0; i < NEXT_PREVIEW_COUNT; i += 1) {
      this.drawBox(x, y, width, c * 1.8);
      const type = game.nextQueue[i];
      if (type) this.drawPreview(type, x + width / 2, y + c * 0.9, c * 0.65);
      y += c * 1.9;
    }

    y = this.boardY + c * 15.8;
    const rows: readonly (readonly [string, string])[] = [
      ["SCORE", game.score.toLocaleString("en-US")],
      ["LEVEL", String(game.level)],
      ["LINES", String(game.lines)],
    ];
    for (const [label, value] of rows) {
      this.drawLabel(label, x, y);
      this.drawValue(value, x + width, y - c * 0.05, "right");
      y += c * 1.4;
    }
  }

  private drawGameOver(): void {
    const ctx = this.ctx;
    const c = this.cell;
    const width = COLS * c;
    const height = VISIBLE_ROWS * c;

    ctx.save();
    roundRectPath(ctx, this.boardX, this.boardY, width, height, 8);
    ctx.fillStyle = "rgba(10, 11, 16, 0.78)";
    ctx.fill();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = `700 ${Math.round(c * 1.05)}px ${FONT_STACK}`;
    ctx.fillText("GAME OVER", this.boardX + width / 2, this.boardY + height / 2 - c * 0.8);

    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = `500 ${Math.round(c * 0.5)}px ${FONT_STACK}`;
    ctx.fillText("PRESS R TO RESTART", this.boardX + width / 2, this.boardY + height / 2 + c * 0.5);
    ctx.restore();
  }

  private drawBlock(x: number, y: number, size: number, color: string, alpha = 1): void {
    const ctx = this.ctx;
    const inset = Math.max(0.5, size * 0.07);
    const bx = x + inset;
    const by = y + inset;
    const bs = size - inset * 2;
    const radius = Math.max(2, size * 0.18);

    ctx.save();
    ctx.globalAlpha = alpha;
    roundRectPath(ctx, bx, by, bs, bs, radius);
    ctx.fillStyle = color;
    ctx.fill();

    const gradient = ctx.createLinearGradient(bx, by, bx, by + bs);
    gradient.addColorStop(0, "rgba(255, 255, 255, 0.30)");
    gradient.addColorStop(0.45, "rgba(255, 255, 255, 0.06)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0.30)");
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.restore();
  }

  private drawGhost(x: number, y: number, size: number, color: string): void {
    const ctx = this.ctx;
    const inset = Math.max(0.5, size * 0.12);
    const bs = size - inset * 2;
    const radius = Math.max(2, size * 0.18);

    ctx.save();
    roundRectPath(ctx, x + inset, y + inset, bs, bs, radius);
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.3;
    ctx.lineWidth = Math.max(1, size * 0.09);
    ctx.stroke();
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  private drawBox(x: number, y: number, width: number, height: number): void {
    const ctx = this.ctx;
    ctx.save();
    roundRectPath(ctx, x, y, width, height, Math.max(4, this.cell * 0.3));
    ctx.fillStyle = "rgba(255, 255, 255, 0.035)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 1;
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawPreview(
    type: PieceType,
    cx: number,
    cy: number,
    cell: number,
    alpha = 1,
  ): void {
    const cells = ROTATIONS[type][0];
    const minX = Math.min(...cells.map((p) => p.x));
    const maxX = Math.max(...cells.map((p) => p.x));
    const minY = Math.min(...cells.map((p) => p.y));
    const maxY = Math.max(...cells.map((p) => p.y));
    const width = (maxX - minX + 1) * cell;
    const height = (maxY - minY + 1) * cell;
    const originX = cx - width / 2 - minX * cell;
    const originY = cy - height / 2 - minY * cell;

    for (const p of cells) {
      this.drawBlock(originX + p.x * cell, originY + p.y * cell, cell, COLORS[type], alpha);
    }
  }

  private drawLabel(text: string, x: number, y: number): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
    ctx.font = `600 ${Math.round(this.cell * 0.5)}px ${FONT_STACK}`;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    ctx.fillText(text, x, y);
    ctx.restore();
  }

  private drawValue(
    text: string,
    x: number,
    y: number,
    align: CanvasTextAlign = "left",
  ): void {
    const ctx = this.ctx;
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.font = `600 ${Math.round(this.cell * 0.68)}px ${FONT_STACK}`;
    ctx.textBaseline = "top";
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    ctx.restore();
  }
}
