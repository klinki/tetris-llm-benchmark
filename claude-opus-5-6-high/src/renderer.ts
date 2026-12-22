import { BUFFER_ROWS, COLUMNS, VISIBLE_ROWS } from "./board.js";
import { NEXT_COUNT, type Clear, type Game, type Phase } from "./game.js";
import { cellsOf, PIECE_TYPES, shapeOf, type PieceType } from "./pieces.js";

const COLORS: Record<PieceType, string> = {
  I: "#22d3ee",
  O: "#facc15",
  T: "#a855f7",
  S: "#4ade80",
  Z: "#ef4444",
  J: "#3b6cf6",
  L: "#fb923c",
};
const GRID_COLOR = "rgb(255 255 255 / 6%)";

/** Sizes in CSS pixels. */
const CELL = 30;
const PREVIEW_CELL = 22;
const PREVIEW_WIDTH = 5 * PREVIEW_CELL;
const PREVIEW_HEIGHT = 3 * PREVIEW_CELL;

const FLASH_MS = 250;

const OVERLAYS: Record<Phase, { title: string; hint: string }> = {
  playing: { title: "", hint: "" },
  paused: { title: "Paused", hint: "Press P to continue" },
  over: { title: "Game over", hint: "Press R to restart" },
};

/** Draws the game to the page. Static artwork is prerendered and the DOM is only touched on change. */
export class Renderer {
  private readonly matrix = createContext(
    element<HTMLCanvasElement>("matrix"),
    COLUMNS * CELL,
    VISIBLE_ROWS * CELL,
  );
  private readonly nextPanel = createContext(
    element<HTMLCanvasElement>("next"),
    PREVIEW_WIDTH,
    PREVIEW_HEIGHT * NEXT_COUNT,
  );
  private readonly holdPanel = createContext(
    element<HTMLCanvasElement>("hold"),
    PREVIEW_WIDTH,
    PREVIEW_HEIGHT,
  );
  private readonly grid = createGrid();
  private readonly blocks = new Map(PIECE_TYPES.map((type) => [type, createBlock(COLORS[type])]));

  private readonly score = element("score");
  private readonly level = element("level");
  private readonly lines = element("lines");
  private readonly clearLabel = element("clear");
  private readonly overlay = element("overlay");
  private readonly overlayTitle = element("overlay-title");
  private readonly overlayHint = element("overlay-hint");

  private shownPreviews = "";
  private shownPhase: Phase = "playing";
  private shownClear: Clear | null = null;
  private clearedAt = 0;

  render(game: Game, now: number): void {
    if (game.lastClear !== this.shownClear) this.showClear(game.lastClear, now);
    if (game.phase !== this.shownPhase) this.showPhase(game.phase);
    setText(this.score, game.score.toLocaleString("en-US"));
    setText(this.level, String(game.level));
    setText(this.lines, String(game.lines));

    this.drawPreviews(game);
    this.drawMatrix(game, now);
  }

  private drawMatrix(game: Game, now: number): void {
    const context = this.matrix;
    context.clearRect(0, 0, COLUMNS * CELL, VISIBLE_ROWS * CELL);
    context.drawImage(this.grid, 0, 0, COLUMNS * CELL, VISIBLE_ROWS * CELL);

    for (let row = 0; row < VISIBLE_ROWS; row++) {
      game.board.rows[row + BUFFER_ROWS]!.forEach((cell, column) => {
        if (cell) this.drawBlock(context, cell, column * CELL, row * CELL, CELL);
      });
    }

    const { active } = game;
    if (game.phase !== "over") {
      context.strokeStyle = COLORS[active.type];
      context.lineWidth = 2;
      context.globalAlpha = 0.6;
      for (const [x, y] of cellsOf(game.ghost)) {
        context.strokeRect(x * CELL + 3, (y - BUFFER_ROWS) * CELL + 3, CELL - 6, CELL - 6);
      }
      context.globalAlpha = 1;
    }
    for (const [x, y] of cellsOf(active)) {
      this.drawBlock(context, active.type, x * CELL, (y - BUFFER_ROWS) * CELL, CELL);
    }

    this.drawFlash(now);
  }

  /** Fades out a highlight over the rows that were just cleared. */
  private drawFlash(now: number): void {
    const remaining = 1 - (now - this.clearedAt) / FLASH_MS;
    if (!this.shownClear || remaining <= 0) return;
    this.matrix.fillStyle = `rgb(255 255 255 / ${remaining * 80}%)`;
    for (const y of this.shownClear.rows) {
      this.matrix.fillRect(0, (y - BUFFER_ROWS) * CELL, COLUMNS * CELL, CELL);
    }
  }

  private drawPreviews({ next, held, canHold }: Game): void {
    const state = `${next.join("")}|${held}|${canHold}`;
    if (state === this.shownPreviews) return;
    this.shownPreviews = state;

    this.nextPanel.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT * NEXT_COUNT);
    next.forEach((type, i) => this.drawPreview(this.nextPanel, type, i * PREVIEW_HEIGHT));

    this.holdPanel.clearRect(0, 0, PREVIEW_WIDTH, PREVIEW_HEIGHT);
    this.holdPanel.globalAlpha = canHold ? 1 : 0.35;
    if (held) this.drawPreview(this.holdPanel, held, 0);
  }

  /** Draws a piece centered in the preview slot starting at the given height. */
  private drawPreview(context: CanvasRenderingContext2D, type: PieceType, top: number): void {
    const shape = shapeOf(type);
    const columns = shape.map(([x]) => x);
    const rows = shape.map(([, y]) => y);
    const width = Math.max(...columns) + 1;
    const firstRow = Math.min(...rows);
    const height = Math.max(...rows) - firstRow + 1;
    const left = (PREVIEW_WIDTH - width * PREVIEW_CELL) / 2;
    const offsetTop = top + (PREVIEW_HEIGHT - height * PREVIEW_CELL) / 2;
    for (const [x, y] of shape) {
      this.drawBlock(
        context,
        type,
        left + x * PREVIEW_CELL,
        offsetTop + (y - firstRow) * PREVIEW_CELL,
        PREVIEW_CELL,
      );
    }
  }

  private drawBlock(
    context: CanvasRenderingContext2D,
    type: PieceType,
    x: number,
    y: number,
    size: number,
  ): void {
    context.drawImage(this.blocks.get(type)!, x, y, size, size);
  }

  private showClear(clear: Clear | null, now: number): void {
    this.shownClear = clear;
    this.clearedAt = now;
    this.clearLabel.textContent = clear?.label ?? "";
    this.clearLabel.getAnimations().forEach((animation) => animation.cancel());
    this.clearLabel.animate({ opacity: [1, 1, 0] }, { duration: 2000, fill: "forwards" });
  }

  private showPhase(phase: Phase): void {
    this.shownPhase = phase;
    this.overlay.hidden = phase === "playing";
    this.overlayTitle.textContent = OVERLAYS[phase].title;
    this.overlayHint.textContent = OVERLAYS[phase].hint;
  }
}

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

function setText(target: HTMLElement, text: string): void {
  if (target.textContent !== text) target.textContent = text;
}

/** Sizes a canvas for the display's pixel density, keeping CSS pixels as drawing units. */
function createContext(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas 2D is not supported");
  context.scale(ratio, ratio);
  return context;
}

function createGrid(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const context = createContext(canvas, COLUMNS * CELL, VISIBLE_ROWS * CELL);
  context.fillStyle = GRID_COLOR;
  for (let x = 1; x < COLUMNS; x++) context.fillRect(x * CELL, 0, 1, VISIBLE_ROWS * CELL);
  for (let y = 1; y < VISIBLE_ROWS; y++) context.fillRect(0, y * CELL, COLUMNS * CELL, 1);
  return canvas;
}

function createBlock(color: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const context = createContext(canvas, CELL, CELL);
  context.fillStyle = color;
  context.fillRect(1, 1, CELL - 2, CELL - 2);
  context.fillStyle = "rgb(255 255 255 / 35%)";
  context.fillRect(1, 1, CELL - 2, 3);
  context.fillStyle = "rgb(0 0 0 / 25%)";
  context.fillRect(1, CELL - 4, CELL - 2, 3);
  return canvas;
}
