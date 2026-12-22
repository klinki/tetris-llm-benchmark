/** Canvas drawing: glazed ceramic tiles, each shape with its own color and mark. */

import { HIDDEN_ROWS, pieceCells, VISIBLE_HEIGHT, WIDTH } from "./board.js";
import type { Game } from "./game.js";
import { CELLS, type PieceType } from "./pieces.js";

const TILE = 32;
const PREVIEW_TILE = 20;
const PREVIEW_ROW = 3 * PREVIEW_TILE;

type Mark = "bar" | "ring" | "dot" | "slash" | "backslash" | "cross" | "diamond";

const STYLES: Record<PieceType, { color: string; mark: Mark }> = {
  I: { color: "#c8553d", mark: "bar" }, // terracotta
  O: { color: "#3d5a99", mark: "ring" }, // cobalt
  T: { color: "#d99a2b", mark: "dot" }, // ochre
  S: { color: "#8a4f7d", mark: "slash" }, // plum
  Z: { color: "#6f9a5e", mark: "backslash" }, // sage
  J: { color: "#d97a8c", mark: "cross" }, // rose
  L: { color: "#3f9c9a", mark: "diamond" }, // verdigris
};

function drawMark(ctx: CanvasRenderingContext2D, mark: Mark, size: number): void {
  const c = size / 2;
  const r = size * 0.18;
  ctx.beginPath();
  switch (mark) {
    case "bar":
      ctx.moveTo(c - r, c);
      ctx.lineTo(c + r, c);
      break;
    case "ring":
      ctx.arc(c, c, r, 0, Math.PI * 2);
      break;
    case "dot":
      ctx.arc(c, c, r / 2, 0, Math.PI * 2);
      break;
    case "slash":
      ctx.moveTo(c - r, c + r);
      ctx.lineTo(c + r, c - r);
      break;
    case "backslash":
      ctx.moveTo(c - r, c - r);
      ctx.lineTo(c + r, c + r);
      break;
    case "cross":
      ctx.moveTo(c - r, c);
      ctx.lineTo(c + r, c);
      ctx.moveTo(c, c - r);
      ctx.lineTo(c, c + r);
      break;
    case "diamond":
      ctx.moveTo(c, c - r);
      ctx.lineTo(c + r, c);
      ctx.lineTo(c, c + r);
      ctx.lineTo(c - r, c);
      ctx.closePath();
      break;
  }
  ctx.stroke();
}

/** Sizes a canvas for the screen's pixel density and returns its context. */
function setup(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.aspectRatio = `${width} / ${height}`;
  const ctx = canvas.getContext("2d")!;
  ctx.scale(ratio, ratio);
  return ctx;
}

/** Pre-renders a tile once so that frames only need to copy it. */
function createTile(type: PieceType, size: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const ctx = setup(canvas, size, size);
  const { color, mark } = STYLES[type];
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(1, 1, size - 2, size - 2, size * 0.22);
  ctx.fill();
  const glaze = ctx.createLinearGradient(0, 0, size, size);
  glaze.addColorStop(0, "rgba(255,255,255,0.35)");
  glaze.addColorStop(0.5, "rgba(255,255,255,0)");
  glaze.addColorStop(1, "rgba(0,0,0,0.25)");
  ctx.fillStyle = glaze;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,248,235,0.75)";
  ctx.lineWidth = Math.max(1.5, size * 0.07);
  ctx.lineCap = "round";
  drawMark(ctx, mark, size);
  return canvas;
}

export interface Canvases {
  board: HTMLCanvasElement;
  hold: HTMLCanvasElement;
  next: HTMLCanvasElement;
}

export class Renderer {
  private readonly board: CanvasRenderingContext2D;
  private readonly hold: CanvasRenderingContext2D;
  private readonly next: CanvasRenderingContext2D;
  private readonly tiles = new Map<string, HTMLCanvasElement>();

  constructor(canvases: Canvases, private readonly nextCount: number) {
    this.board = setup(canvases.board, WIDTH * TILE, VISIBLE_HEIGHT * TILE);
    this.hold = setup(canvases.hold, 4 * PREVIEW_TILE, PREVIEW_ROW);
    this.next = setup(canvases.next, 4 * PREVIEW_TILE, nextCount * PREVIEW_ROW);
  }

  draw(game: Game): void {
    this.drawBoard(game);
    this.hold.clearRect(0, 0, 4 * PREVIEW_TILE, PREVIEW_ROW);
    if (game.held) {
      this.hold.globalAlpha = game.canHold ? 1 : 0.35;
      this.drawPreview(this.hold, game.held, 0);
    }
    this.next.clearRect(0, 0, 4 * PREVIEW_TILE, this.nextCount * PREVIEW_ROW);
    game.queue.forEach((type, i) => this.drawPreview(this.next, type, i * PREVIEW_ROW));
  }

  private drawBoard(game: Game): void {
    const ctx = this.board;
    ctx.clearRect(0, 0, WIDTH * TILE, VISIBLE_HEIGHT * TILE);

    ctx.fillStyle = "rgba(255,240,220,0.09)";
    for (let y = 1; y < VISIBLE_HEIGHT; y++) {
      for (let x = 1; x < WIDTH; x++) ctx.fillRect(x * TILE - 1, y * TILE - 1, 2, 2);
    }

    for (let y = 0; y < VISIBLE_HEIGHT; y++) {
      game.board.rows[y + HIDDEN_ROWS].forEach((type, x) => {
        if (type) this.drawTile(ctx, type, TILE, x * TILE, y * TILE);
      });
    }

    if (game.phase === "over") return;

    const { type } = game.piece;
    ctx.strokeStyle = STYLES[type].color;
    ctx.lineWidth = 2;
    for (const [x, y] of pieceCells(game.ghost())) {
      ctx.strokeRect(x * TILE + 3, (y - HIDDEN_ROWS) * TILE + 3, TILE - 6, TILE - 6);
    }
    for (const [x, y] of pieceCells(game.piece)) {
      this.drawTile(ctx, type, TILE, x * TILE, (y - HIDDEN_ROWS) * TILE);
    }
  }

  /** Draws a piece centered in a preview slot starting at the given height. */
  private drawPreview(ctx: CanvasRenderingContext2D, type: PieceType, top: number): void {
    const cells = CELLS[type][0];
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const left = ((4 - (Math.max(...xs) - minX + 1)) / 2 - minX) * PREVIEW_TILE;
    const offset = ((3 - (Math.max(...ys) - minY + 1)) / 2 - minY) * PREVIEW_TILE;
    for (const [x, y] of cells) {
      this.drawTile(ctx, type, PREVIEW_TILE, left + x * PREVIEW_TILE, top + offset + y * PREVIEW_TILE);
    }
  }

  private drawTile(
    ctx: CanvasRenderingContext2D, type: PieceType, size: number, x: number, y: number,
  ): void {
    const key = `${type}${size}`;
    let tile = this.tiles.get(key);
    if (!tile) this.tiles.set(key, (tile = createTile(type, size)));
    ctx.drawImage(tile, x, y, size, size);
  }
}
