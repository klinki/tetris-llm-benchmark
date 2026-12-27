import { HEIGHT, HIDDEN, WIDTH } from "../game/board.js";
import { NEXT_COUNT, type Game, type LockResult } from "../game/game.js";
import { COLORS, createPiece, pieceCells, type PieceType } from "../game/pieces.js";
import { CLEAR_DELAY } from "../game/rules.js";

/** Pixels per cell in the playfield and in the hold/next previews. */
const CELL = 30;
const PREVIEW_CELL = 18;
/** Width and height of one preview slot, which holds a single piece. */
const SLOT_WIDTH = 6 * PREVIEW_CELL;
const SLOT_HEIGHT = 3 * PREVIEW_CELL + 12;
/** Pixels of the hidden row above the playfield that stay visible; the Guideline allows a few. */
const PEEK = 8;
/** Seconds a line clear label such as "TETRIS" stays on screen. */
const LABEL_TIME = 1.5;

const BACKGROUND = "#0b0e1a";
const GRID = "#1c2136";
const FRAME = "#3b4468";
const TEXT = "#ffffff";

const CLEAR_NAMES = ["", "SINGLE", "DOUBLE", "TRIPLE", "TETRIS"];

/** Draws the game to three canvases: the playfield, the hold box and the next queue. */
export class Renderer {
  private readonly board: CanvasRenderingContext2D;
  private readonly hold: CanvasRenderingContext2D;
  private readonly next: CanvasRenderingContext2D;
  /** The line clear currently labelled and the seconds it has been shown for. */
  private labelled: LockResult | null = null;
  private labelTimer = 0;

  constructor(board: HTMLCanvasElement, hold: HTMLCanvasElement, next: HTMLCanvasElement) {
    this.board = context(board, CELL * WIDTH, CELL * (HEIGHT - HIDDEN) + PEEK);
    this.hold = context(hold, SLOT_WIDTH, SLOT_HEIGHT);
    this.next = context(next, SLOT_WIDTH, SLOT_HEIGHT * NEXT_COUNT);
  }

  /** Draws the current state. `dt` is the time since the previous draw, in seconds. */
  draw(game: Game, dt: number): void {
    this.drawBoard(game, dt);
    this.hold.clearRect(0, 0, SLOT_WIDTH, SLOT_HEIGHT);
    this.drawPreview(this.hold, game.hold, game.canHold ? 1 : 0.35);
    this.next.clearRect(0, 0, SLOT_WIDTH, SLOT_HEIGHT * NEXT_COUNT);
    game.queue.forEach((type, index) => {
      this.drawPreview(this.next, type, 1, index * SLOT_HEIGHT);
    });
  }

  private drawBoard(game: Game, dt: number): void {
    const ctx = this.board;
    const width = CELL * WIDTH;
    const height = CELL * (HEIGHT - HIDDEN);

    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, width, height + PEEK);

    // Playfield rows are drawn with the first visible row at the top of the frame.
    ctx.save();
    ctx.translate(0, PEEK);

    ctx.strokeStyle = GRID;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < WIDTH; x++) {
      ctx.moveTo(x * CELL + 0.5, 0);
      ctx.lineTo(x * CELL + 0.5, height);
    }
    for (let y = 1; y < HEIGHT - HIDDEN; y++) {
      ctx.moveTo(0, y * CELL + 0.5);
      ctx.lineTo(width, y * CELL + 0.5);
    }
    ctx.stroke();

    // Settled blocks. Blocks in the hidden rows only show in the strip above the frame.
    game.board.cells.forEach((row, y) => {
      row.forEach((type, x) => {
        if (type) drawCell(ctx, x * CELL, (y - HIDDEN) * CELL, CELL, COLORS[type]);
      });
    });

    if (game.clearTimer > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.9 * (game.clearTimer / CLEAR_DELAY)})`;
      for (const y of game.clearingRows) ctx.fillRect(0, (y - HIDDEN) * CELL, width, CELL);
    }

    const piece = game.piece;
    if (piece && game.countdown <= 0) {
      const ghostY = game.ghostY();
      if (ghostY !== piece.y) {
        for (const [x, y] of pieceCells({ ...piece, y: ghostY })) {
          drawGhost(ctx, x * CELL, (y - HIDDEN) * CELL, CELL, COLORS[piece.type]);
        }
      }
      for (const [x, y] of pieceCells(piece)) {
        drawCell(ctx, x * CELL, (y - HIDDEN) * CELL, CELL, COLORS[piece.type]);
      }
    }
    ctx.restore();

    ctx.strokeStyle = FRAME;
    ctx.lineWidth = 2;
    ctx.strokeRect(1, PEEK + 1, width - 2, height - 2);

    if (game.countdown > 0) {
      this.shade();
      this.text(String(Math.ceil(game.countdown)), width / 2, PEEK + height / 2, 72);
    } else if (game.gameOver) {
      this.shade();
      this.text("GAME OVER", width / 2, PEEK + height / 2 - 24, 36);
      this.text("Press R to restart", width / 2, PEEK + height / 2 + 16, 18, "#aeb6d8");
    } else {
      this.drawClearLabel(game, dt, width, height);
    }
  }

  /** Shows the name of the latest line clear or T-spin for a moment. */
  private drawClearLabel(game: Game, dt: number, width: number, height: number): void {
    if (game.lastClear !== this.labelled) {
      this.labelled = game.lastClear;
      this.labelTimer = LABEL_TIME;
    } else {
      this.labelTimer -= dt;
    }
    if (!this.labelled || this.labelTimer <= 0) return;

    const ctx = this.board;
    const alpha = Math.min(1, this.labelTimer / 0.5);
    ctx.globalAlpha = alpha;
    this.text(clearLabel(this.labelled), width / 2, PEEK + height / 3, 26);
    if (game.combo >= 1) this.text(`COMBO ${game.combo}`, width / 2, PEEK + height / 3 + 32, 18, "#aeb6d8");
    ctx.globalAlpha = 1;
  }

  private drawPreview(ctx: CanvasRenderingContext2D, type: PieceType | null, alpha: number, top = 0): void {
    if (!type) return;
    const cells = pieceCells(createPiece(type, 0, 0));
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const columns = Math.max(...xs) - Math.min(...xs) + 1;
    const rows = Math.max(...ys) - Math.min(...ys) + 1;
    // Centre the piece's actual shape inside the slot.
    const left = (SLOT_WIDTH - columns * PREVIEW_CELL) / 2 - Math.min(...xs) * PREVIEW_CELL;
    const offset = (SLOT_HEIGHT - rows * PREVIEW_CELL) / 2 - Math.min(...ys) * PREVIEW_CELL;
    ctx.globalAlpha = alpha;
    for (const [x, y] of cells) drawCell(ctx, left + x * PREVIEW_CELL, top + offset + y * PREVIEW_CELL, PREVIEW_CELL, COLORS[type]);
    ctx.globalAlpha = 1;
  }

  /** Dims the playfield behind overlay text. */
  private shade(): void {
    const ctx = this.board;
    ctx.fillStyle = "rgba(5, 7, 15, 0.72)";
    ctx.fillRect(0, 0, CELL * WIDTH, CELL * (HEIGHT - HIDDEN) + PEEK);
  }

  private text(value: string, x: number, y: number, size: number, color = TEXT): void {
    const ctx = this.board;
    ctx.font = `bold ${size}px "Segoe UI", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y);
  }
}

/** A short name for a line clear, such as "BACK-TO-BACK T-SPIN DOUBLE". */
function clearLabel(clear: LockResult): string {
  const spin = clear.spin === "full" ? "T-SPIN" : clear.spin === "mini" ? "MINI T-SPIN" : "";
  return [clear.backToBack ? "BACK-TO-BACK" : "", spin, CLEAR_NAMES[clear.lines]].filter(Boolean).join(" ");
}

/** A block with light top-left and dark bottom-right edges. */
function drawCell(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  const edge = Math.max(2, Math.round(size / 10));
  const inner = size - 2;
  ctx.fillStyle = color;
  ctx.fillRect(x + 1, y + 1, inner, inner);
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  ctx.fillRect(x + 1, y + 1, inner, edge);
  ctx.fillRect(x + 1, y + 1, edge, inner);
  ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
  ctx.fillRect(x + 1, y + size - 1 - edge, inner, edge);
  ctx.fillRect(x + size - 1 - edge, y + 1, edge, inner);
}

/** The outline where the falling piece would land. */
function drawGhost(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2.5, y + 2.5, size - 5, size - 5);
  ctx.globalAlpha = 1;
}

/** Sizes a canvas for high-DPI screens and returns a context that draws in CSS pixels. */
function context(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser does not support 2D canvas.");
  ctx.scale(ratio, ratio);
  return ctx;
}
