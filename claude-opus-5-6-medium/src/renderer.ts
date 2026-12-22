import { BUFFER_ROWS, COLS, VISIBLE_ROWS } from "./board.js";
import { PREVIEW_COUNT, type Game } from "./game.js";
import { SHAPES, type Piece, type PieceType } from "./pieces.js";

const CELL = 30;
const PREVIEW_CELL = 22;
const PREVIEW_WIDTH = 5 * PREVIEW_CELL;
const PREVIEW_HEIGHT = 3 * PREVIEW_CELL;

const COLORS: Record<PieceType, string> = {
  I: "#22d3ee",
  O: "#facc15",
  T: "#b05cf0",
  S: "#4ade80",
  Z: "#f4485a",
  J: "#4f7cff",
  L: "#fb923c",
};
const GRID_COLOR = "#1d2338";

function byId<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

/** Sizes a canvas in CSS pixels while keeping it sharp on high-DPI screens. */
function createContext(id: string, width: number, height: number): CanvasRenderingContext2D {
  const canvas = byId<HTMLCanvasElement>(id);
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  canvas.style.aspectRatio = `${width} / ${height}`;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not supported");
  context.scale(canvas.width / width, canvas.height / height);
  return context;
}

function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

function drawBlock(
  context: CanvasRenderingContext2D,
  type: PieceType,
  x: number,
  y: number,
  size: number,
): void {
  const bevel = Math.round(size / 8);
  context.fillStyle = COLORS[type];
  context.fillRect(x + 1, y + 1, size - 2, size - 2);
  context.fillStyle = "rgba(255, 255, 255, 0.35)";
  context.fillRect(x + 1, y + 1, size - 2, bevel);
  context.fillStyle = "rgba(0, 0, 0, 0.25)";
  context.fillRect(x + 1, y + size - 1 - bevel, size - 2, bevel);
}

/** Draws the game state to the page. */
export class Renderer {
  private readonly field = createContext("field", COLS * CELL, VISIBLE_ROWS * CELL);
  private readonly hold = createContext("hold", PREVIEW_WIDTH, PREVIEW_HEIGHT);
  private readonly next = createContext("next", PREVIEW_WIDTH, PREVIEW_HEIGHT * PREVIEW_COUNT);
  private readonly score = byId("score");
  private readonly level = byId("level");
  private readonly lines = byId("lines");
  private readonly clear = byId("clear");
  private readonly overlay = byId("overlay");
  private readonly overlayTitle = byId("overlay-title");
  private readonly overlayHint = byId("overlay-hint");

  render(game: Game, paused: boolean): void {
    this.drawField(game);
    this.drawHold(game);
    this.drawNext(game);

    const { scoring, lastClear } = game;
    setText(this.score, scoring.score.toLocaleString("en-US"));
    setText(this.level, String(scoring.level));
    setText(this.lines, String(scoring.lines));
    setText(this.clear, lastClear ? `${lastClear.label} +${lastClear.points}` : "");

    this.overlay.hidden = !game.over && !paused;
    setText(this.overlayTitle, game.over ? "Game over" : "Paused");
    setText(this.overlayHint, game.over ? "Press R to restart" : "Press P to continue");
  }

  private drawField(game: Game): void {
    const { field } = this;
    field.clearRect(0, 0, COLS * CELL, VISIBLE_ROWS * CELL);
    this.drawGrid();

    for (let row = 0; row < VISIBLE_ROWS; row++) {
      const cells = game.board.rows[row + BUFFER_ROWS];
      for (let col = 0; col < COLS; col++) {
        const type = cells[col];
        if (type) drawBlock(field, type, col * CELL, row * CELL, CELL);
      }
    }

    if (game.over) return;
    this.drawGhost(game.ghost);
    const { type, rotation, x, y } = game.active;
    for (const [cx, cy] of SHAPES[type][rotation]) {
      drawBlock(field, type, (x + cx) * CELL, (y + cy - BUFFER_ROWS) * CELL, CELL);
    }
  }

  private drawGrid(): void {
    const { field } = this;
    field.fillStyle = GRID_COLOR;
    for (let col = 1; col < COLS; col++) {
      field.fillRect(col * CELL - 0.5, 0, 1, VISIBLE_ROWS * CELL);
    }
    for (let row = 1; row < VISIBLE_ROWS; row++) {
      field.fillRect(0, row * CELL - 0.5, COLS * CELL, 1);
    }
  }

  private drawGhost({ type, rotation, x, y }: Piece): void {
    const { field } = this;
    field.strokeStyle = COLORS[type];
    field.lineWidth = 2;
    field.globalAlpha = 0.6;
    for (const [cx, cy] of SHAPES[type][rotation]) {
      const left = (x + cx) * CELL;
      const top = (y + cy - BUFFER_ROWS) * CELL;
      field.strokeRect(left + 3, top + 3, CELL - 6, CELL - 6);
    }
    field.globalAlpha = 1;
  }

  private drawHold(game: Game): void {
    this.hold.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);
    if (!game.held) return;
    this.hold.globalAlpha = game.canHold ? 1 : 0.35;
    this.drawPreview(this.hold, game.held, 0);
  }

  private drawNext(game: Game): void {
    this.next.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT * PREVIEW_COUNT);
    game.next.forEach((type, slot) => this.drawPreview(this.next, type, slot));
  }

  /** Draws a piece centered in the given vertical slot. */
  private drawPreview(context: CanvasRenderingContext2D, type: PieceType, slot: number): void {
    const cells = SHAPES[type][0];
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const centerX = (Math.min(...xs) + Math.max(...xs) + 1) / 2;
    const centerY = (Math.min(...ys) + Math.max(...ys) + 1) / 2;
    const left = PREVIEW_WIDTH / 2 - centerX * PREVIEW_CELL;
    const top = (slot + 0.5) * PREVIEW_HEIGHT - centerY * PREVIEW_CELL;
    for (const [x, y] of cells) {
      drawBlock(context, type, left + x * PREVIEW_CELL, top + y * PREVIEW_CELL, PREVIEW_CELL);
    }
  }
}
