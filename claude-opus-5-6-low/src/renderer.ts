import { BUFFER_ROWS, COLUMNS, VISIBLE_ROWS } from './board.js';
import { NEXT_COUNT, type Game } from './game.js';
import { COLORS, shapeOf, type Piece, type PieceType } from './pieces.js';

const CELL = 32;
const PREVIEW_CELL = 22;
const PREVIEW_COLUMNS = 5;
const PREVIEW_ROWS = 3;
const GRID_COLOR = 'rgba(255, 255, 255, 0.06)';
const GHOST_ALPHA = 0.3;
const DISABLED_ALPHA = 0.35;

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found as T;
}

/** Sizes a canvas for the screen's pixel density and returns its context. */
function createContext(id: string, width: number, height: number): CanvasRenderingContext2D {
  const canvas = element<HTMLCanvasElement>(id);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not supported');
  const scale = Math.max(1, window.devicePixelRatio);
  canvas.width = width * scale;
  canvas.height = height * scale;
  context.scale(canvas.width / width, canvas.height / height);
  return context;
}

function drawCell(
  context: CanvasRenderingContext2D, type: PieceType, x: number, y: number, size: number,
): void {
  const bevel = size / 8;
  context.fillStyle = COLORS[type];
  context.fillRect(x + 0.5, y + 0.5, size - 1, size - 1);
  context.fillStyle = 'rgba(255, 255, 255, 0.35)';
  context.fillRect(x + 0.5, y + 0.5, size - 1, bevel);
  context.fillStyle = 'rgba(0, 0, 0, 0.25)';
  context.fillRect(x + 0.5, y + size - 0.5 - bevel, size - 1, bevel);
}

/** Draws the game state to the page. */
export class Renderer {
  private readonly field = createContext('field', COLUMNS * CELL, VISIBLE_ROWS * CELL);
  private readonly holdBox = createContext(
    'hold', PREVIEW_COLUMNS * PREVIEW_CELL, PREVIEW_ROWS * PREVIEW_CELL,
  );
  private readonly nextBox = createContext(
    'next', PREVIEW_COLUMNS * PREVIEW_CELL, NEXT_COUNT * PREVIEW_ROWS * PREVIEW_CELL,
  );
  private readonly score = element('score');
  private readonly level = element('level');
  private readonly lines = element('lines');
  private readonly message = element('message');
  private readonly overlay = element('overlay');
  private readonly overlayTitle = element('overlay-title');
  private readonly overlayHint = element('overlay-hint');
  private drawnRevision = -1;

  constructor(private readonly game: Game) {}

  /** Redraws only when the game has changed since the last call. */
  render(): void {
    if (this.game.revision === this.drawnRevision) return;
    this.drawnRevision = this.game.revision;
    this.drawField();
    this.drawPreviews();
    this.updateTexts();
  }

  private drawField(): void {
    const { field, game } = this;
    field.clearRect(0, 0, COLUMNS * CELL, VISIBLE_ROWS * CELL);
    this.drawGrid();

    for (let row = 0; row < VISIBLE_ROWS; row++) {
      game.board.rows[row + BUFFER_ROWS].forEach((type, column) => {
        if (type) drawCell(field, type, column * CELL, row * CELL, CELL);
      });
    }

    if (game.status !== 'over') {
      field.globalAlpha = GHOST_ALPHA;
      this.drawPiece(game.ghost);
      field.globalAlpha = 1;
    }
    this.drawPiece(game.piece);
  }

  private drawGrid(): void {
    const { field } = this;
    field.fillStyle = GRID_COLOR;
    for (let x = 1; x < COLUMNS; x++) field.fillRect(x * CELL - 0.5, 0, 1, VISIBLE_ROWS * CELL);
    for (let y = 1; y < VISIBLE_ROWS; y++) field.fillRect(0, y * CELL - 0.5, COLUMNS * CELL, 1);
  }

  private drawPiece({ type, rotation, x, y }: Piece): void {
    for (const [dx, dy] of shapeOf(type, rotation)) {
      const left = (x + dx) * CELL;
      const top = (y + dy - BUFFER_ROWS) * CELL;
      // Clear first, so that the piece does not blend with the ghost below it.
      if (this.field.globalAlpha === 1) this.field.clearRect(left, top, CELL, CELL);
      drawCell(this.field, type, left, top, CELL);
    }
  }

  private drawPreviews(): void {
    const { game, holdBox, nextBox } = this;
    const width = PREVIEW_COLUMNS * PREVIEW_CELL;
    const height = PREVIEW_ROWS * PREVIEW_CELL;

    holdBox.clearRect(0, 0, width, height);
    holdBox.globalAlpha = game.canHold ? 1 : DISABLED_ALPHA;
    if (game.held) this.drawPreview(holdBox, game.held, 0);

    nextBox.clearRect(0, 0, width, NEXT_COUNT * height);
    game.next.forEach((type, index) => this.drawPreview(nextBox, type, index * height));
  }

  /** Draws a piece centered in a preview slot that starts at the given height. */
  private drawPreview(context: CanvasRenderingContext2D, type: PieceType, top: number): void {
    const cells = shapeOf(type);
    const xs = cells.map(([x]) => x);
    const ys = cells.map(([, y]) => y);
    const offsetX = (PREVIEW_COLUMNS - 1 - Math.min(...xs) - Math.max(...xs)) / 2;
    const offsetY = (PREVIEW_ROWS - 1 - Math.min(...ys) - Math.max(...ys)) / 2;
    for (const [x, y] of cells) {
      const left = (x + offsetX) * PREVIEW_CELL;
      drawCell(context, type, left, top + (y + offsetY) * PREVIEW_CELL, PREVIEW_CELL);
    }
  }

  private updateTexts(): void {
    const { scoring, status } = this.game;
    this.score.textContent = scoring.score.toLocaleString('en-US');
    this.level.textContent = String(scoring.level);
    this.lines.textContent = String(scoring.lines);
    this.message.textContent = scoring.message;

    this.overlay.hidden = status === 'playing';
    this.overlayTitle.textContent = status === 'over' ? 'Game over' : 'Paused';
    this.overlayHint.textContent = status === 'over' ? 'Press R to restart' : 'Press P to continue';
  }
}
