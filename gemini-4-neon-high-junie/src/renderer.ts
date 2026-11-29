import type { TetrisGame } from './game.js';
import { getShapeCells, PIECE_COLORS } from './tetrominoes.js';
import {
  BUFFER_ROWS,
  COLS,
  NEXT_QUEUE_SIZE,
  SKYLINE_PEEK_ROWS,
  VISIBLE_ROWS,
  type ClearEvent,
  type PieceType,
} from './types.js';

const CELL_SIZE = 30;
const PREVIEW_CELL_SIZE = 20;
const PREVIEW_BOX_WIDTH = 112;
const HOLD_BOX_HEIGHT = 76;
const NEXT_SLOT_HEIGHT = 66;
const CALLOUT_DURATION_MS = 1600;

export interface RendererElements {
  boardCanvas: HTMLCanvasElement;
  holdCanvas: HTMLCanvasElement;
  nextCanvas: HTMLCanvasElement;
  scoreEl: HTMLElement;
  levelEl: HTMLElement;
  linesEl: HTMLElement;
  calloutEl: HTMLElement;
  overlayEl: HTMLElement;
  overlayTitleEl: HTMLElement;
  overlaySubtitleEl: HTMLElement;
  overlayButtonEl: HTMLButtonElement;
}

export class GameRenderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;
  private readonly elements: RendererElements;

  private lastClearRef: ClearEvent | null = null;
  private calloutTimerMs = 0;

  constructor(elements: RendererElements) {
    this.elements = elements;

    const boardWidth = COLS * CELL_SIZE;
    const boardHeight = (VISIBLE_ROWS + SKYLINE_PEEK_ROWS) * CELL_SIZE;
    this.boardCtx = this.setupHiDpiCanvas(elements.boardCanvas, boardWidth, boardHeight);

    this.holdCtx = this.setupHiDpiCanvas(
      elements.holdCanvas,
      PREVIEW_BOX_WIDTH,
      HOLD_BOX_HEIGHT,
    );

    this.nextCtx = this.setupHiDpiCanvas(
      elements.nextCanvas,
      PREVIEW_BOX_WIDTH,
      NEXT_QUEUE_SIZE * NEXT_SLOT_HEIGHT,
    );
  }

  render(game: TetrisGame, deltaMs: number): void {
    this.drawBoard(game);
    this.drawHold(game.holdPiece, game.holdUsed);
    this.drawNext(game.getNextQueue(NEXT_QUEUE_SIZE));
    this.updateHud(game, deltaMs);
  }

  private setupHiDpiCanvas(
    canvas: HTMLCanvasElement,
    logicalWidth: number,
    logicalHeight: number,
  ): CanvasRenderingContext2D {
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(logicalWidth * dpr);
    canvas.height = Math.round(logicalHeight * dpr);
    canvas.style.width = `${logicalWidth}px`;
    canvas.style.height = `${logicalHeight}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not acquire 2D canvas context');
    }
    ctx.scale(dpr, dpr);
    return ctx;
  }

  private drawBoard(game: TetrisGame): void {
    const ctx = this.boardCtx;
    const width = COLS * CELL_SIZE;
    const skylineY = SKYLINE_PEEK_ROWS * CELL_SIZE;
    const totalHeight = (VISIBLE_ROWS + SKYLINE_PEEK_ROWS) * CELL_SIZE;

    ctx.clearRect(0, 0, width, totalHeight);

    // Subtle background for the 20-row visible playfield.
    ctx.fillStyle = '#0c101b';
    ctx.fillRect(0, skylineY, width, VISIBLE_ROWS * CELL_SIZE);

    // Subtle grid lines inside the 10x20 matrix.
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let c = 1; c < COLS; c++) {
      const x = c * CELL_SIZE + 0.5;
      ctx.moveTo(x, skylineY);
      ctx.lineTo(x, totalHeight);
    }
    for (let r = 1; r < VISIBLE_ROWS; r++) {
      const y = skylineY + r * CELL_SIZE + 0.5;
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
    }
    ctx.stroke();

    // Skyline border at top of visible playfield.
    ctx.strokeStyle = 'rgba(130, 160, 220, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, skylineY + 0.5);
    ctx.lineTo(width, skylineY + 0.5);
    ctx.stroke();

    const startRow = BUFFER_ROWS - SKYLINE_PEEK_ROWS;
    const endRow = BUFFER_ROWS + VISIBLE_ROWS;

    // Locked blocks on the board.
    for (let row = startRow; row < endRow; row++) {
      const line = game.board[row];
      if (!line) continue;
      for (let col = 0; col < COLS; col++) {
        const cell = line[col];
        if (!cell) continue;
        const drawX = col * CELL_SIZE;
        const drawY = (row - startRow) * CELL_SIZE;
        this.drawMino(ctx, drawX, drawY, CELL_SIZE, PIECE_COLORS[cell], 1);
      }
    }

    // Ghost piece & active piece.
    if (game.activePiece) {
      const color = PIECE_COLORS[game.activePiece.type];

      for (const [gx, gy] of game.getGhostCells()) {
        if (gy < startRow || gy >= endRow) continue;
        this.drawGhostMino(
          ctx,
          gx * CELL_SIZE,
          (gy - startRow) * CELL_SIZE,
          CELL_SIZE,
          color,
        );
      }

      const lockProgress = game.getLockProgress();
      const highlightAlpha = lockProgress > 0 ? lockProgress * 0.25 : 0;

      for (const [ax, ay] of game.getActiveCells()) {
        if (ay < startRow || ay >= endRow) continue;
        const drawX = ax * CELL_SIZE;
        const drawY = (ay - startRow) * CELL_SIZE;
        this.drawMino(ctx, drawX, drawY, CELL_SIZE, color, 1);

        if (highlightAlpha > 0) {
          ctx.fillStyle = `rgba(255, 255, 255, ${highlightAlpha.toFixed(3)})`;
          ctx.fillRect(drawX + 1, drawY + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        }
      }
    }
  }

  private drawHold(piece: PieceType | null, holdUsed: boolean): void {
    const ctx = this.holdCtx;
    ctx.clearRect(0, 0, PREVIEW_BOX_WIDTH, HOLD_BOX_HEIGHT);
    if (!piece) return;

    this.drawCenteredPiece(
      ctx,
      piece,
      PREVIEW_BOX_WIDTH / 2,
      HOLD_BOX_HEIGHT / 2,
      PREVIEW_CELL_SIZE,
      holdUsed ? 0.35 : 1,
    );
  }

  private drawNext(queue: PieceType[]): void {
    const ctx = this.nextCtx;
    const totalHeight = NEXT_QUEUE_SIZE * NEXT_SLOT_HEIGHT;
    ctx.clearRect(0, 0, PREVIEW_BOX_WIDTH, totalHeight);

    queue.forEach((piece, index) => {
      const centerY = index * NEXT_SLOT_HEIGHT + NEXT_SLOT_HEIGHT / 2;
      this.drawCenteredPiece(
        ctx,
        piece,
        PREVIEW_BOX_WIDTH / 2,
        centerY,
        PREVIEW_CELL_SIZE,
        1,
      );
    });
  }

  private drawCenteredPiece(
    ctx: CanvasRenderingContext2D,
    piece: PieceType,
    centerX: number,
    centerY: number,
    cellSize: number,
    alpha: number,
  ): void {
    const cells = getShapeCells(piece, 0);
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const [x, y] of cells) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }

    const pieceW = (maxX - minX + 1) * cellSize;
    const pieceH = (maxY - minY + 1) * cellSize;
    const originX = Math.round(centerX - pieceW / 2);
    const originY = Math.round(centerY - pieceH / 2);
    const color = PIECE_COLORS[piece];

    for (const [x, y] of cells) {
      this.drawMino(
        ctx,
        originX + (x - minX) * cellSize,
        originY + (y - minY) * cellSize,
        cellSize,
        color,
        alpha,
      );
    }
  }

  private drawMino(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
  ): void {
    const pad = 1;
    const inner = size - pad * 2;
    const bevel = Math.max(2, Math.floor(size * 0.14));

    ctx.save();
    ctx.globalAlpha = alpha;

    // Base fill.
    ctx.fillStyle = color;
    ctx.fillRect(x + pad, y + pad, inner, inner);

    // Top & left highlight bevel.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
    ctx.fillRect(x + pad, y + pad, inner, bevel);
    ctx.fillRect(x + pad, y + pad, bevel, inner);

    // Bottom & right shadow bevel.
    ctx.fillStyle = 'rgba(0, 0, 0, 0.30)';
    ctx.fillRect(x + pad, y + pad + inner - bevel, inner, bevel);
    ctx.fillRect(x + pad + inner - bevel, y + pad, bevel, inner);

    // Subtle inner sheen.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.fillRect(
      x + pad + bevel,
      y + pad + bevel,
      inner - bevel * 2,
      inner - bevel * 2,
    );

    ctx.restore();
  }

  private drawGhostMino(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    const pad = 2;
    const inner = size - pad * 2;

    ctx.save();
    ctx.globalAlpha = 0.16;
    ctx.fillStyle = color;
    ctx.fillRect(x + pad, y + pad, inner, inner);

    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + pad + 0.5, y + pad + 0.5, inner - 1, inner - 1);
    ctx.restore();
  }

  private updateHud(game: TetrisGame, deltaMs: number): void {
    const {
      scoreEl,
      levelEl,
      linesEl,
      calloutEl,
      overlayEl,
      overlayTitleEl,
      overlaySubtitleEl,
      overlayButtonEl,
    } = this.elements;

    scoreEl.textContent = game.score.toLocaleString();
    levelEl.textContent = String(game.level);
    linesEl.textContent = String(game.lines);

    if (game.lastClear !== this.lastClearRef) {
      this.lastClearRef = game.lastClear;
      if (game.lastClear) {
        this.calloutTimerMs = CALLOUT_DURATION_MS;
        const comboSuffix =
          game.lastClear.combo > 0 ? ` · COMBO x${game.lastClear.combo}` : '';
        calloutEl.textContent = `${game.lastClear.label}${comboSuffix} +${game.lastClear.points}`;
        calloutEl.classList.add('visible');
      } else {
        this.calloutTimerMs = 0;
        calloutEl.textContent = '';
        calloutEl.classList.remove('visible');
      }
    } else if (this.calloutTimerMs > 0) {
      this.calloutTimerMs = Math.max(0, this.calloutTimerMs - deltaMs);
      if (this.calloutTimerMs === 0) {
        calloutEl.classList.remove('visible');
      }
    }

    if (game.gameOver) {
      overlayEl.hidden = false;
      overlayTitleEl.textContent = 'GAME OVER';
      overlaySubtitleEl.textContent = `Final Score: ${game.score.toLocaleString()} · Press R to Restart`;
      overlayButtonEl.textContent = 'Restart (R)';
    } else if (game.paused) {
      overlayEl.hidden = false;
      overlayTitleEl.textContent = 'PAUSED';
      overlaySubtitleEl.textContent = 'Press P or Esc to Resume';
      overlayButtonEl.textContent = 'Resume (P)';
    } else {
      overlayEl.hidden = true;
    }
  }
}
