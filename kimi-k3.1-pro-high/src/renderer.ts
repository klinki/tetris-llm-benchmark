import { BOARD_COLUMNS, HIDDEN_ROWS, VISIBLE_ROWS } from './constants.js';
import type { Game } from './game.js';
import { pieceCells, SHAPES } from './pieces.js';
import type { PieceType } from './types.js';

const BLOCK_SIZE = 30;
const BOARD_WIDTH = BOARD_COLUMNS * BLOCK_SIZE;
const BOARD_HEIGHT = VISIBLE_ROWS * BLOCK_SIZE;
const COLORS: Record<PieceType, string> = {
  I: '#28d7e5',
  J: '#5277f2',
  L: '#f59a38',
  O: '#f3d44f',
  S: '#58ce78',
  T: '#b36ae2',
  Z: '#ed5b68',
};

function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

function setupCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  canvas.style.aspectRatio = `${width} / ${height}`;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas 2D is not supported');
  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  return context;
}

export class Renderer {
  private readonly boardContext: CanvasRenderingContext2D;
  private readonly holdContext: CanvasRenderingContext2D;
  private readonly nextContext: CanvasRenderingContext2D;
  private readonly score = getElement('score');
  private readonly lines = getElement('lines');
  private readonly level = getElement('level');
  private readonly status = getElement('status');
  private readonly overlay = getElement('game-over');
  private readonly finalScore = getElement('final-score');

  constructor() {
    this.boardContext = setupCanvas(getElement<HTMLCanvasElement>('board'), BOARD_WIDTH, BOARD_HEIGHT);
    this.holdContext = setupCanvas(getElement<HTMLCanvasElement>('hold'), 120, 100);
    this.nextContext = setupCanvas(getElement<HTMLCanvasElement>('next'), 120, 330);
  }

  render(game: Game): void {
    this.drawBoard(game);
    this.drawHold(game.held);
    this.drawNext(game.queue);
    this.score.textContent = game.score.toLocaleString();
    this.lines.textContent = String(game.lines);
    this.level.textContent = String(game.level);
    const combo = game.combo > 0 ? ` · Combo ${game.combo}` : '';
    const b2b = game.backToBack ? ' · Back-to-back' : '';
    this.status.textContent = `${game.lastAction}${combo}${b2b}` || 'Good luck!';
    this.overlay.hidden = !game.gameOver;
    this.finalScore.textContent = game.score.toLocaleString();
  }

  private drawBoard(game: Game): void {
    const context = this.boardContext;
    context.clearRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);
    context.fillStyle = '#0b1020';
    context.fillRect(0, 0, BOARD_WIDTH, BOARD_HEIGHT);

    context.strokeStyle = 'rgba(148, 163, 184, 0.075)';
    context.lineWidth = 1;
    context.beginPath();
    for (let x = 1; x < BOARD_COLUMNS; x += 1) {
      context.moveTo(x * BLOCK_SIZE + 0.5, 0);
      context.lineTo(x * BLOCK_SIZE + 0.5, BOARD_HEIGHT);
    }
    for (let y = 1; y < VISIBLE_ROWS; y += 1) {
      context.moveTo(0, y * BLOCK_SIZE + 0.5);
      context.lineTo(BOARD_WIDTH, y * BLOCK_SIZE + 0.5);
    }
    context.stroke();

    for (let y = HIDDEN_ROWS; y < game.board.length; y += 1) {
      for (let x = 0; x < BOARD_COLUMNS; x += 1) {
        const type = game.board[y]![x];
        if (type) this.drawBlock(context, x * BLOCK_SIZE, (y - HIDDEN_ROWS) * BLOCK_SIZE, BLOCK_SIZE, COLORS[type]);
      }
    }

    const ghost = game.gameOver ? null : game.getGhostPiece();
    if (ghost) {
      context.save();
      context.globalAlpha = 0.25;
      for (const { x, y } of pieceCells(ghost)) {
        if (y >= HIDDEN_ROWS) {
          this.drawBlock(context, x * BLOCK_SIZE, (y - HIDDEN_ROWS) * BLOCK_SIZE, BLOCK_SIZE, COLORS[ghost.type]);
        }
      }
      context.restore();
    }

    if (game.active) {
      for (const { x, y } of pieceCells(game.active)) {
        if (y >= HIDDEN_ROWS) {
          this.drawBlock(context, x * BLOCK_SIZE, (y - HIDDEN_ROWS) * BLOCK_SIZE, BLOCK_SIZE, COLORS[game.active.type]);
        }
      }
    }
  }

  private drawHold(type: PieceType | null): void {
    this.holdContext.clearRect(0, 0, 120, 100);
    if (type) this.drawMini(this.holdContext, type, 50, 20);
  }

  private drawNext(queue: readonly PieceType[]): void {
    this.nextContext.clearRect(0, 0, 120, 330);
    queue.slice(0, 5).forEach((type, index) => {
      this.drawMini(this.nextContext, type, index * 66 + 33, 15);
    });
  }

  private drawMini(context: CanvasRenderingContext2D, type: PieceType, centerY: number, size: number): void {
    const cells = SHAPES[type][0]!;
    const minX = Math.min(...cells.map((cell) => cell.x));
    const maxX = Math.max(...cells.map((cell) => cell.x));
    const minY = Math.min(...cells.map((cell) => cell.y));
    const maxY = Math.max(...cells.map((cell) => cell.y));
    const originX = (120 - (maxX - minX + 1) * size) / 2 - minX * size;
    const originY = centerY - ((maxY - minY + 1) * size) / 2 - minY * size;
    for (const cell of cells) {
      this.drawBlock(context, originX + cell.x * size, originY + cell.y * size, size, COLORS[type]);
    }
  }

  private drawBlock(
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const gap = Math.max(1, size * 0.055);
    context.fillStyle = color;
    context.fillRect(x + gap, y + gap, size - gap * 2, size - gap * 2);
    context.fillStyle = 'rgba(255, 255, 255, 0.22)';
    context.fillRect(x + gap, y + gap, size - gap * 2, Math.max(2, size * 0.1));
    context.fillRect(x + gap, y + gap, Math.max(2, size * 0.1), size - gap * 2);
    context.fillStyle = 'rgba(0, 0, 0, 0.18)';
    context.fillRect(x + gap, y + size - gap - Math.max(2, size * 0.1), size - gap * 2, Math.max(2, size * 0.1));
  }
}
