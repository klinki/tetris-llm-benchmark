import { BOARD_WIDTH, BUFFER_HEIGHT, VISIBLE_HEIGHT } from './game.js';
import { PIECE_COLORS, PIECE_SHAPES } from './pieces.js';
import type { GameSnapshot, PieceType } from './types.js';

const CELL_SIZE = 30;
const PREVIEW_CELL = 22;

export interface RendererElements {
  boardCanvas: HTMLCanvasElement;
  holdCanvas: HTMLCanvasElement;
  nextCanvas: HTMLCanvasElement;
  scoreEl: HTMLElement;
  levelEl: HTMLElement;
  linesEl: HTMLElement;
  actionEl: HTMLElement;
  overlayEl: HTMLElement;
  overlayTitleEl: HTMLElement;
  overlaySubEl: HTMLElement;
}

export class TetrisRenderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;
  private readonly els: RendererElements;

  constructor(els: RendererElements) {
    this.els = els;
    this.boardCtx = this.getContext(els.boardCanvas);
    this.holdCtx = this.getContext(els.holdCanvas);
    this.nextCtx = this.getContext(els.nextCanvas);

    els.boardCanvas.width = BOARD_WIDTH * CELL_SIZE;
    els.boardCanvas.height = VISIBLE_HEIGHT * CELL_SIZE;
    els.holdCanvas.width = 4 * PREVIEW_CELL + 16;
    els.holdCanvas.height = 4 * PREVIEW_CELL + 16;
    els.nextCanvas.width = 4 * PREVIEW_CELL + 16;
    els.nextCanvas.height = 5 * (3 * PREVIEW_CELL + 12) + 8;
  }

  render(snapshot: GameSnapshot): void {
    this.renderBoard(snapshot);
    this.renderHold(snapshot.hold, snapshot.canHold);
    this.renderNext(snapshot.next);

    this.els.scoreEl.textContent = snapshot.score.toLocaleString();
    this.els.levelEl.textContent = String(snapshot.level);
    this.els.linesEl.textContent = String(snapshot.lines);
    this.els.actionEl.textContent = snapshot.lastAction;

    if (snapshot.gameOver) {
      this.els.overlayEl.hidden = false;
      this.els.overlayTitleEl.textContent = 'GAME OVER';
      this.els.overlaySubEl.textContent = 'Press R to restart';
    } else {
      this.els.overlayEl.hidden = true;
    }
  }

  private renderBoard(snapshot: GameSnapshot): void {
    const ctx = this.boardCtx;
    const width = BOARD_WIDTH * CELL_SIZE;
    const height = VISIBLE_HEIGHT * CELL_SIZE;

    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, width, height);

    // Subtle grid lines
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let x = 1; x < BOARD_WIDTH; x++) {
      ctx.beginPath();
      ctx.moveTo(x * CELL_SIZE + 0.5, 0);
      ctx.lineTo(x * CELL_SIZE + 0.5, height);
      ctx.stroke();
    }
    for (let y = 1; y < VISIBLE_HEIGHT; y++) {
      ctx.beginPath();
      ctx.moveTo(0, y * CELL_SIZE + 0.5);
      ctx.lineTo(width, y * CELL_SIZE + 0.5);
      ctx.stroke();
    }

    // Locked cells
    for (let y = BUFFER_HEIGHT; y < BUFFER_HEIGHT + VISIBLE_HEIGHT; y++) {
      const row = snapshot.board[y];
      const vy = y - BUFFER_HEIGHT;
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const cell = row[x];
        if (cell) {
          this.drawCell(ctx, x * CELL_SIZE, vy * CELL_SIZE, CELL_SIZE, PIECE_COLORS[cell], 1);
        }
      }
    }

    // Ghost piece
    if (snapshot.active && snapshot.ghostY !== null && !snapshot.gameOver) {
      const cells = PIECE_SHAPES[snapshot.active.type][snapshot.active.rotation];
      const color = PIECE_COLORS[snapshot.active.type];
      for (const c of cells) {
        const gx = snapshot.active.x + c.x;
        const gy = snapshot.ghostY + c.y - BUFFER_HEIGHT;
        if (gy >= 0 && gy < VISIBLE_HEIGHT) {
          this.drawGhostCell(ctx, gx * CELL_SIZE, gy * CELL_SIZE, CELL_SIZE, color);
        }
      }
    }

    // Active piece
    if (snapshot.active) {
      const cells = PIECE_SHAPES[snapshot.active.type][snapshot.active.rotation];
      const color = PIECE_COLORS[snapshot.active.type];
      for (const c of cells) {
        const ax = snapshot.active.x + c.x;
        const ay = snapshot.active.y + c.y - BUFFER_HEIGHT;
        if (ay >= 0 && ay < VISIBLE_HEIGHT) {
          this.drawCell(ctx, ax * CELL_SIZE, ay * CELL_SIZE, CELL_SIZE, color, 1);
        }
      }
    }
  }

  private renderHold(hold: PieceType | null, canHold: boolean): void {
    const ctx = this.holdCtx;
    ctx.clearRect(0, 0, this.els.holdCanvas.width, this.els.holdCanvas.height);
    if (!hold) {
      return;
    }
    this.drawMiniPiece(
      ctx,
      hold,
      this.els.holdCanvas.width / 2,
      this.els.holdCanvas.height / 2,
      canHold ? 1 : 0.35
    );
  }

  private renderNext(next: readonly PieceType[]): void {
    const ctx = this.nextCtx;
    ctx.clearRect(0, 0, this.els.nextCanvas.width, this.els.nextCanvas.height);
    const slotHeight = 3 * PREVIEW_CELL + 12;
    next.forEach((type, index) => {
      const centerY = index * slotHeight + slotHeight / 2 + 4;
      this.drawMiniPiece(ctx, type, this.els.nextCanvas.width / 2, centerY, 1);
    });
  }

  private drawMiniPiece(
    ctx: CanvasRenderingContext2D,
    type: PieceType,
    centerX: number,
    centerY: number,
    alpha: number
  ): void {
    const cells = PIECE_SHAPES[type][0];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of cells) {
      if (c.x < minX) minX = c.x;
      if (c.x > maxX) maxX = c.x;
      if (c.y < minY) minY = c.y;
      if (c.y > maxY) maxY = c.y;
    }
    const pieceW = (maxX - minX + 1) * PREVIEW_CELL;
    const pieceH = (maxY - minY + 1) * PREVIEW_CELL;
    const offsetX = centerX - pieceW / 2 - minX * PREVIEW_CELL;
    const offsetY = centerY - pieceH / 2 - minY * PREVIEW_CELL;

    for (const c of cells) {
      this.drawCell(
        ctx,
        offsetX + c.x * PREVIEW_CELL,
        offsetY + c.y * PREVIEW_CELL,
        PREVIEW_CELL,
        PIECE_COLORS[type],
        alpha
      );
    }
  }

  private drawCell(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);

    // Top/left highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(x + 1, y + 1, size - 2, 3);
    ctx.fillRect(x + 1, y + 1, 3, size - 2);

    // Bottom/right shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
    ctx.fillRect(x + 1, y + size - 4, size - 2, 3);
    ctx.fillRect(x + size - 4, y + 1, 3, size - 2);
    ctx.restore();
  }

  private drawGhostCell(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string
  ): void {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 2, y + 2, size - 4, size - 4);
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.14;
    ctx.fillRect(x + 2, y + 2, size - 4, size - 4);
    ctx.restore();
  }

  private getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize 2D canvas context');
    }
    return ctx;
  }
}
