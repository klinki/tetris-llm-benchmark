import { COLUMNS, VISIBLE_ROWS } from "./board.js";
import type { Game } from "./game.js";
import { type Piece, type PieceType, pieceCells, shapeCells } from "./pieces.js";

/** Number of upcoming pieces shown. */
const PREVIEW_COUNT = 5;
/** Size of one preview slot, in cells. */
const SLOT_WIDTH = 5;
const SLOT_HEIGHT = 3;

const COLORS: Record<PieceType, string> = {
  I: "#35c9f2",
  J: "#3358e0",
  L: "#f28c28",
  O: "#f5d020",
  S: "#45c14b",
  T: "#c545d6",
  Z: "#e5383b",
};
const GRID_COLOR = "rgba(255, 255, 255, 0.06)";
const HIGHLIGHT_COLOR = "rgba(255, 255, 255, 0.3)";
const SHADOW_COLOR = "rgba(0, 0, 0, 0.25)";
/** Gap around each block, in cells. */
const INSET = 0.03;
const BEVEL = 0.12;

/** Draws the matrix, the hold slot and the next queue. */
export class Renderer {
  private readonly matrix: Surface;
  private readonly hold: Surface;
  private readonly next: Surface;

  constructor(matrix: HTMLCanvasElement, hold: HTMLCanvasElement, next: HTMLCanvasElement) {
    this.matrix = new Surface(matrix, COLUMNS, VISIBLE_ROWS);
    this.hold = new Surface(hold, SLOT_WIDTH, SLOT_HEIGHT);
    this.next = new Surface(next, SLOT_WIDTH, SLOT_HEIGHT * PREVIEW_COUNT);
  }

  /** Matches the canvas resolution to its size on screen. */
  resize(): void {
    this.matrix.resize();
    this.hold.resize();
    this.next.resize();
  }

  render(game: Game): void {
    this.renderMatrix(game);

    this.hold.clear();
    if (game.held) this.hold.drawPreview(game.held, 0, game.canHold ? 1 : 0.35);

    this.next.clear();
    game.queue.peek(PREVIEW_COUNT).forEach((type, index) => {
      this.next.drawPreview(type, (PREVIEW_COUNT - 1 - index) * SLOT_HEIGHT);
    });
  }

  private renderMatrix(game: Game): void {
    this.matrix.clear();
    this.matrix.drawGrid();
    for (let y = 0; y < VISIBLE_ROWS; y++) {
      game.board.rows[y].forEach((cell, x) => {
        if (cell) this.matrix.drawBlock(x, y, COLORS[cell]);
      });
    }
    if (game.phase === "gameOver") return;
    this.matrix.drawGhost(game.ghost());
    for (const [x, y] of pieceCells(game.piece)) {
      this.matrix.drawBlock(x, y, COLORS[game.piece.type]);
    }
  }
}

/** A canvas measured in cells, with y pointing up like in the game logic. */
class Surface {
  private readonly context: CanvasRenderingContext2D;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly columns: number,
    private readonly rows: number,
  ) {
    this.context = canvas.getContext("2d")!;
    this.resize();
  }

  resize(): void {
    // Whole pixels per cell keep the block edges sharp.
    const cell = Math.max(1, Math.round((this.canvas.clientWidth * devicePixelRatio) / this.columns));
    this.canvas.width = cell * this.columns;
    this.canvas.height = cell * this.rows;
    this.context.setTransform(cell, 0, 0, -cell, 0, this.canvas.height);
  }

  clear(): void {
    this.context.clearRect(0, 0, this.columns, this.rows);
  }

  drawGrid(): void {
    const { context } = this;
    context.beginPath();
    for (let x = 1; x < this.columns; x++) {
      context.moveTo(x, 0);
      context.lineTo(x, this.rows);
    }
    for (let y = 1; y < this.rows; y++) {
      context.moveTo(0, y);
      context.lineTo(this.columns, y);
    }
    context.strokeStyle = GRID_COLOR;
    context.lineWidth = 0.04;
    context.stroke();
  }

  drawBlock(x: number, y: number, color: string): void {
    const { context } = this;
    const size = 1 - 2 * INSET;
    const left = x + INSET;
    const bottom = y + INSET;
    context.fillStyle = color;
    context.fillRect(left, bottom, size, size);
    context.fillStyle = HIGHLIGHT_COLOR;
    context.fillRect(left, bottom + size - BEVEL, size, BEVEL);
    context.fillStyle = SHADOW_COLOR;
    context.fillRect(left, bottom, size, BEVEL);
  }

  drawGhost(piece: Piece): void {
    const { context } = this;
    context.fillStyle = context.strokeStyle = COLORS[piece.type];
    context.lineWidth = 0.06;
    for (const [x, y] of pieceCells(piece)) {
      context.globalAlpha = 0.18;
      context.fillRect(x + INSET, y + INSET, 1 - 2 * INSET, 1 - 2 * INSET);
      context.globalAlpha = 0.7;
      context.strokeRect(x + 0.08, y + 0.08, 0.84, 0.84);
    }
    context.globalAlpha = 1;
  }

  /** Draws a piece centered in the preview slot that starts at the given row. */
  drawPreview(type: PieceType, slotY: number, opacity = 1): void {
    const cells = shapeCells(type);
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const left = (SLOT_WIDTH - (Math.min(...xs) + Math.max(...xs) + 1)) / 2;
    const bottom = slotY + (SLOT_HEIGHT - (Math.min(...ys) + Math.max(...ys) + 1)) / 2;

    this.context.globalAlpha = opacity;
    for (const [x, y] of cells) this.drawBlock(left + x, bottom + y, COLORS[type]);
    this.context.globalAlpha = 1;
  }
}
