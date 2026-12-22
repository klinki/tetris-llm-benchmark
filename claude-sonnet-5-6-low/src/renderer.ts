/** Canvas and DOM output. Reads game state, never changes it. */
import { BUFFER_HEIGHT, VISIBLE_HEIGHT, WIDTH, type Piece } from './board.js';
import { PREVIEW_COUNT, type Game } from './game.js';
import { SHAPES, type PieceType } from './pieces.js';

const CELL = 30;
const PREVIEW_CELL = 20;
const PREVIEW_SLOT = 3 * PREVIEW_CELL;

const COLORS: Record<PieceType, string> = {
  I: '#ff6b5e',
  O: '#b79cff',
  T: '#2ec4a6',
  S: '#ffb52e',
  Z: '#4aa8ff',
  J: '#a5d63f',
  L: '#ff7ac3',
};

export class Renderer {
  private readonly board = context('board', WIDTH * CELL, VISIBLE_HEIGHT * CELL);
  private readonly hold = context('hold', 5 * PREVIEW_CELL, PREVIEW_SLOT);
  private readonly next = context('next', 5 * PREVIEW_CELL, PREVIEW_COUNT * PREVIEW_SLOT);
  private readonly score = element('score');
  private readonly level = element('level');
  private readonly lines = element('lines');
  private readonly message = element('message');
  private readonly overlay = element('overlay');

  draw(game: Game): void {
    this.drawBoard(game);
    this.drawPreviews(this.hold, game.held ? [game.held] : [], game.canHold ? 1 : 0.35);
    this.drawPreviews(this.next, game.next, 1);
    this.score.textContent = game.scoring.score.toLocaleString('en-US');
    this.level.textContent = String(game.scoring.level);
    this.lines.textContent = String(game.scoring.lines);
    this.message.textContent = game.message;
    this.overlay.hidden = game.status === 'playing';
    this.overlay.textContent = game.status === 'over' ? 'Game over\nPress R to restart' : 'Paused\nPress P to resume';
  }

  private drawBoard(game: Game): void {
    const ctx = this.board;
    ctx.clearRect(0, 0, WIDTH * CELL, VISIBLE_HEIGHT * CELL);

    // Dots mark the cell corners.
    ctx.fillStyle = '#3a3550';
    for (let x = 1; x < WIDTH; x++) {
      for (let y = 1; y < VISIBLE_HEIGHT; y++) ctx.fillRect(x * CELL - 1, y * CELL - 1, 2, 2);
    }

    for (let y = 0; y < VISIBLE_HEIGHT; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const type = game.board.get(x, y + BUFFER_HEIGHT);
        if (type) drawBlock(ctx, x * CELL, y * CELL, CELL, COLORS[type]);
      }
    }

    if (game.status === 'over') return;
    this.drawPiece(game.ghost, true);
    this.drawPiece(game.active, false);
  }

  private drawPiece({ type, rotation, x, y }: Piece, ghost: boolean): void {
    const ctx = this.board;
    for (const [dx, dy] of SHAPES[type][rotation]!) {
      const left = (x + dx) * CELL;
      const top = (y + dy - BUFFER_HEIGHT) * CELL;
      if (ghost) {
        ctx.strokeStyle = COLORS[type];
        ctx.lineWidth = 2;
        ctx.strokeRect(left + 4, top + 4, CELL - 8, CELL - 8);
      } else {
        drawBlock(ctx, left, top, CELL, COLORS[type]);
      }
    }
  }

  private drawPreviews(ctx: CanvasRenderingContext2D, types: readonly PieceType[], alpha: number): void {
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.globalAlpha = alpha;
    types.forEach((type, slot) => {
      const cells = SHAPES[type][0]!;
      const xs = cells.map(([x]) => x);
      const ys = cells.map(([, y]) => y);
      const [minX, minY] = [Math.min(...xs), Math.min(...ys)];
      const left = (5 - (Math.max(...xs) - minX + 1)) * PREVIEW_CELL / 2;
      const top = slot * PREVIEW_SLOT + (3 - (Math.max(...ys) - minY + 1)) * PREVIEW_CELL / 2;
      for (const [x, y] of cells) {
        drawBlock(ctx, left + (x - minX) * PREVIEW_CELL, top + (y - minY) * PREVIEW_CELL, PREVIEW_CELL, COLORS[type]);
      }
    });
    ctx.globalAlpha = 1;
  }
}

/** A rounded tile with a diamond inlay. */
function drawBlock(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x + 1, y + 1, size - 2, size - 2, size * 0.25);
  ctx.fill();

  const [cx, cy, r] = [x + size / 2, y + size / 2, size * 0.2];
  ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx + r, cy);
  ctx.lineTo(cx, cy + r);
  ctx.lineTo(cx - r, cy);
  ctx.fill();
}

function element(id: string): HTMLElement {
  const found = document.getElementById(id);
  if (!found) throw new Error(`Missing element #${id}`);
  return found;
}

/** Sizes a canvas for the screen's pixel density and returns its context in CSS pixel units. */
function context(id: string, width: number, height: number): CanvasRenderingContext2D {
  const canvas = element(id) as HTMLCanvasElement;
  const scale = window.devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  canvas.style.aspectRatio = `${width} / ${height}`;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(scale, scale);
  return ctx;
}
