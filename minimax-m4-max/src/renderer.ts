import { COLS, HIDDEN_ROWS, ROWS } from "./constants.js";
import type { ActivePiece, ClearReport, Game } from "./game.js";
import { PIECES, PIECE_TYPES, type PieceType } from "./pieces.js";

const VISIBLE_ROWS = ROWS - HIDDEN_ROWS;

/** Layout in cells: a panel either side of the field, with a one cell gap and margin. */
const PANEL = 5;
const GAP = 1;
const WIDTH = PANEL * 2 + COLS + GAP * 2;
const HEIGHT = VISIBLE_ROWS + GAP * 2;
const BOARD_X = PANEL + GAP;
const BOARD_Y = GAP;
const NEXT_X = BOARD_X + COLS + GAP;

/** Height of one box in the next queue, and of the hold box. */
const PREVIEW_HEIGHT = 3.5;
const HOLD_HEIGHT = 4;

const MIN_CELL = 12;
const MAX_CELL = 40;
const ANNOUNCEMENT_MS = 1400;
const FONT = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

const COLORS = {
  page: "#0b0d12",
  well: "#13161d",
  grid: "rgba(255, 255, 255, 0.06)",
  label: "#8b95a5",
  value: "#e6edf3",
};

interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Draws the whole game on one canvas: hold, field with ghost piece, and next queue. */
export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private cell = 30;
  private announcement: ClearReport | null = null;
  private announcementAge = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("This browser cannot draw on a 2D canvas");
    this.ctx = ctx;
  }

  /** Fits the canvas to the space available and to the device pixel ratio. */
  resize(availableWidth: number, availableHeight: number): void {
    const cell = Math.max(
      MIN_CELL,
      Math.min(MAX_CELL, Math.floor(Math.min(availableWidth / WIDTH, availableHeight / HEIGHT))),
    );
    const ratio = window.devicePixelRatio || 1;
    this.cell = cell;
    this.canvas.width = WIDTH * cell * ratio;
    this.canvas.height = HEIGHT * cell * ratio;
    this.canvas.style.width = `${WIDTH * cell}px`;
    this.canvas.style.height = `${HEIGHT * cell}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** Shows a scored clear over the field for a moment. */
  announce(report: ClearReport): void {
    this.announcement = report;
    this.announcementAge = 0;
  }

  draw(game: Game, elapsedMs: number): void {
    const { ctx, cell } = this;
    ctx.fillStyle = COLORS.page;
    ctx.fillRect(0, 0, WIDTH * cell, HEIGHT * cell);

    this.drawBoard(game);
    this.drawHold(game.heldPiece);
    this.drawStats(game);
    this.drawNext(game.nextPieces());
    this.drawAnnouncement(elapsedMs);

    if (game.over) this.drawOverlay("GAME OVER", "press R to restart");
    else if (game.paused) this.drawOverlay("PAUSED", "press P to resume");
  }

  private drawBoard(game: Game): void {
    const { ctx, cell } = this;
    const x = BOARD_X * cell;
    const y = BOARD_Y * cell;
    const width = COLS * cell;
    const height = VISIBLE_ROWS * cell;

    ctx.fillStyle = COLORS.well;
    ctx.fillRect(x, y, width, height);

    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let col = 1; col < COLS; col++) {
      ctx.moveTo(x + col * cell + 0.5, y);
      ctx.lineTo(x + col * cell + 0.5, y + height);
    }
    for (let row = 1; row < VISIBLE_ROWS; row++) {
      ctx.moveTo(x, y + row * cell + 0.5);
      ctx.lineTo(x + width, y + row * cell + 0.5);
    }
    ctx.stroke();

    for (let row = HIDDEN_ROWS; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const value = game.board.get(row, col);
        if (value !== 0) {
          const x = (BOARD_X + col) * cell;
          const y = (BOARD_Y + row - HIDDEN_ROWS) * cell;
          this.drawBlock(x, y, PIECES[PIECE_TYPES[value - 1]].color);
        }
      }
    }

    // The falling piece can stick out above the field, so clip it to the visible rows.
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, width, height);
    ctx.clip();
    const ghostRow = game.ghostRow();
    if (ghostRow > game.active.row) this.drawPiece(game.active, ghostRow, true);
    this.drawPiece(game.active, game.active.row, false);
    ctx.restore();
  }

  private drawPiece(piece: ActivePiece, row: number, ghost: boolean): void {
    const { cell } = this;
    const definition = PIECES[piece.type];
    const x = (BOARD_X + piece.col) * cell;
    const y = (BOARD_Y + row - HIDDEN_ROWS) * cell;
    for (const [cellRow, cellCol] of definition.rotations[piece.rotation]) {
      const blockX = x + cellCol * cell;
      const blockY = y + cellRow * cell;
      if (ghost) this.drawGhost(blockX, blockY, definition.color);
      else this.drawBlock(blockX, blockY, definition.color);
    }
  }

  private drawBlock(x: number, y: number, color: string): void {
    const { ctx, cell } = this;
    const inset = Math.max(1, cell * 0.04);
    const size = cell - inset * 2;
    const bevel = Math.max(2, cell * 0.12);
    x += inset;
    y += inset;

    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "rgba(255, 255, 255, 0.32)"; // lit top and left edge
    ctx.fillRect(x, y, size, bevel);
    ctx.fillRect(x, y, bevel, size);
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)"; // shaded bottom and right edge
    ctx.fillRect(x, y + size - bevel, size, bevel);
    ctx.fillRect(x + size - bevel, y, bevel, size);
  }

  private drawGhost(x: number, y: number, color: string): void {
    const { ctx, cell } = this;
    const inset = Math.max(1, cell * 0.04);
    const size = cell - inset * 2;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.2;
    ctx.fillRect(x + inset, y + inset, size, size);
    ctx.globalAlpha = 0.75;
    ctx.strokeRect(x + inset + 1, y + inset + 1, size - 2, size - 2);
    ctx.restore();
  }

  private drawHold(type: PieceType | null): void {
    const box = this.panel(0, 1, HOLD_HEIGHT);
    this.drawPanelBox(box);
    if (type) this.drawPreview(type, box);
    this.drawLabel("HOLD", 0, 0);
  }

  private drawNext(types: readonly PieceType[]): void {
    types.forEach((type, index) => {
      const box = this.panel(NEXT_X, 1 + index * PREVIEW_HEIGHT, PREVIEW_HEIGHT);
      this.drawPanelBox(box);
      this.drawPreview(type, box);
    });
    this.drawLabel("NEXT", NEXT_X, 0);
  }

  private drawStats(game: Game): void {
    const stats: readonly (readonly [string, number])[] = [
      ["SCORE", game.score],
      ["LEVEL", game.level],
      ["LINES", game.lines],
    ];
    stats.forEach(([label, value], index) => {
      this.drawLabel(label, 0, 6 + index * 3);
      this.drawValue(String(value), 0, 7 + index * 3);
    });
  }

  /** Pixel rectangle of a side panel area, placed in cells from the top of the field. */
  private panel(left: number, top: number, height: number): Rect {
    const { cell } = this;
    return { x: left * cell, y: (BOARD_Y + top) * cell, width: PANEL * cell, height: height * cell };
  }

  private drawPanelBox(box: Rect): void {
    this.ctx.fillStyle = COLORS.well;
    this.ctx.fillRect(box.x, box.y, box.width, box.height);
  }

  /** Draws a piece in its spawn orientation, centred in the box. */
  private drawPreview(type: PieceType, box: Rect): void {
    const { cell } = this;
    const definition = PIECES[type];
    const cells = definition.rotations[0];
    const rows = cells.map(([row]) => row);
    const cols = cells.map(([, col]) => col);
    const minRow = Math.min(...rows);
    const minCol = Math.min(...cols);
    const width = (Math.max(...cols) - minCol + 1) * cell;
    const height = (Math.max(...rows) - minRow + 1) * cell;
    const x = box.x + (box.width - width) / 2 - minCol * cell;
    const y = box.y + (box.height - height) / 2 - minRow * cell;

    for (const [row, col] of cells) {
      this.drawBlock(x + col * cell, y + row * cell, definition.color);
    }
  }

  private drawLabel(text: string, left: number, top: number): void {
    const { ctx, cell } = this;
    ctx.font = `600 ${Math.round(cell * 0.5)}px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = COLORS.label;
    ctx.fillText(text, left * cell + cell * 0.3, (BOARD_Y + top) * cell + cell / 2);
  }

  private drawValue(text: string, left: number, top: number): void {
    const { ctx, cell } = this;
    ctx.font = `700 ${Math.round(cell * 0.8)}px ${FONT}`;
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = COLORS.value;
    ctx.fillText(text, left * cell + cell * 0.3, (BOARD_Y + top) * cell + cell / 2);
  }

  /** A clear fades in over the upper field, then fades out again. */
  private drawAnnouncement(elapsedMs: number): void {
    const { ctx, cell } = this;
    const report = this.announcement;
    this.announcementAge += elapsedMs;
    if (!report || this.announcementAge >= ANNOUNCEMENT_MS) return;

    const maxWidth = COLS * cell;
    const centreX = (BOARD_X + COLS / 2) * cell;
    let y = (BOARD_Y + 6) * cell;

    ctx.save();
    ctx.globalAlpha = Math.min(1, (ANNOUNCEMENT_MS - this.announcementAge) / 400);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = COLORS.value;
    ctx.font = this.fittedFont(report.label, maxWidth, cell * 0.8, 700);
    ctx.fillText(report.label, centreX, y);

    y += cell;
    ctx.font = `600 ${Math.round(cell * 0.6)}px ${FONT}`;
    ctx.fillText(`+${report.points}`, centreX, y);

    if (report.combo > 1) {
      y += cell;
      ctx.fillText(`Combo ×${report.combo}`, centreX, y);
    }
    ctx.restore();
  }

  private drawOverlay(title: string, hint: string): void {
    const { ctx, cell } = this;
    const x = BOARD_X * cell;
    const y = BOARD_Y * cell;
    const width = COLS * cell;
    const height = VISIBLE_ROWS * cell;
    const centreX = x + width / 2;
    const centreY = y + height / 2;

    ctx.fillStyle = "rgba(8, 10, 14, 0.8)";
    ctx.fillRect(x, y, width, height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = COLORS.value;
    ctx.font = this.fittedFont(title, width, cell * 1.1, 700);
    ctx.fillText(title, centreX, centreY - cell * 0.7);
    ctx.font = `600 ${Math.round(cell * 0.55)}px ${FONT}`;
    ctx.fillText(hint, centreX, centreY + cell * 0.7);
  }

  /** A font declaration for `text` at `size`, shrunk if it would be wider than `maxWidth`. */
  private fittedFont(text: string, maxWidth: number, size: number, weight: number): string {
    const { ctx } = this;
    const font = (px: number): string => `${weight} ${Math.round(px)}px ${FONT}`;
    ctx.font = font(size);
    const width = ctx.measureText(text).width;
    return width <= maxWidth ? font(size) : font((size * maxWidth) / width);
  }
}
