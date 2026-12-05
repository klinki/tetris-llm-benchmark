import { COLS, NEXT_PREVIEW, ROWS, VISIBLE_ROWS } from './constants.js';
import type { Game, LockEvent } from './game.js';
import { COLORS, cellsFor, type PieceType } from './pieces.js';

const CELL = 32;
const PANEL_WIDTH = 128;
const GAP = 24;
const MARGIN = 16;

const BOARD_X = MARGIN + PANEL_WIDTH + GAP;
const BOARD_Y = MARGIN;
const WIDTH = BOARD_X + COLS * CELL + GAP + PANEL_WIDTH + MARGIN;
const HEIGHT = BOARD_Y + VISIBLE_ROWS * CELL + MARGIN;

const PREVIEW_CELL = 20;
const MESSAGE_MS = 1200;

/** Draws the whole game: playfield, hold piece, next queue and stats. */
export class Renderer {
  private readonly context: CanvasRenderingContext2D;
  private message = '';
  private messageUntil = 0;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly game: Game,
  ) {
    const context = canvas.getContext('2d');
    if (!context) throw new Error('2D canvas is not supported in this browser');
    this.context = context;
    this.resize();
  }

  /** Matches the canvas backing store to the device pixel ratio for crisp blocks. */
  resize(): void {
    const ratio = window.devicePixelRatio || 1;
    this.canvas.width = WIDTH * ratio;
    this.canvas.height = HEIGHT * ratio;
    this.canvas.style.width = `${WIDTH}px`;
    this.canvas.style.height = `${HEIGHT}px`;
    this.context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  /** Turns a lock event into a short on-screen callout. */
  notify(event: LockEvent): void {
    const parts: string[] = [];
    if (event.tSpin === 'full') parts.push('T-SPIN');
    else if (event.tSpin === 'mini') parts.push('T-SPIN MINI');
    if (event.lines === 4) parts.push('TETRIS');
    else if (event.lines > 0) parts.push(['', 'SINGLE', 'DOUBLE', 'TRIPLE'][event.lines]);
    if (event.allClear) parts.push('ALL CLEAR');
    if (event.backToBack && event.lines > 0) parts.push('BACK-TO-BACK');
    if (event.combo > 0) parts.push(`${event.combo} COMBO`);
    this.message = parts.join('  ');
    this.messageUntil = performance.now() + MESSAGE_MS;
  }

  render(now: number): void {
    const ctx = this.context;
    ctx.fillStyle = '#0d0f17';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    this.drawBoard();
    this.drawGhost();
    this.drawActive();
    this.drawPanel(MARGIN, BOARD_Y, PANEL_WIDTH, 'HOLD', this.game.hold ? [this.game.hold] : []);
    this.drawPanel(
      BOARD_X + COLS * CELL + GAP,
      BOARD_Y,
      PANEL_WIDTH,
      'NEXT',
      this.game.queue.slice(0, NEXT_PREVIEW),
    );
    this.drawStats();
    this.drawMessage(now);
    if (this.game.over) this.drawGameOver();
  }

  private drawBoard(): void {
    const ctx = this.context;
    const width = COLS * CELL;
    const height = VISIBLE_ROWS * CELL;
    ctx.fillStyle = '#171a26';
    ctx.fillRect(BOARD_X, BOARD_Y, width, height);

    ctx.strokeStyle = '#222637';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      ctx.moveTo(BOARD_X + x * CELL + 0.5, BOARD_Y);
      ctx.lineTo(BOARD_X + x * CELL + 0.5, BOARD_Y + height);
    }
    for (let y = 1; y < VISIBLE_ROWS; y++) {
      ctx.moveTo(BOARD_X, BOARD_Y + y * CELL + 0.5);
      ctx.lineTo(BOARD_X + width, BOARD_Y + y * CELL + 0.5);
    }
    ctx.stroke();

    for (let y = 0; y < ROWS; y++) {
      const row = y - (ROWS - VISIBLE_ROWS);
      if (row < 0) continue;
      for (let x = 0; x < COLS; x++) {
        const piece = this.game.board.pieceAt(x, y);
        if (piece) this.drawCell(BOARD_X + x * CELL, BOARD_Y + row * CELL, CELL, COLORS[piece]);
      }
    }
  }

  private drawActive(): void {
    for (const [x, y] of this.game.activeCells()) {
      const row = y - (ROWS - VISIBLE_ROWS);
      if (row < 0) continue;
      const type = this.game.active?.type;
      if (type) this.drawCell(BOARD_X + x * CELL, BOARD_Y + row * CELL, CELL, COLORS[type]);
    }
  }

  private drawGhost(): void {
    const active = this.game.active;
    if (!active) return;
    const ctx = this.context;
    const ghostY = this.game.ghostY();
    if (ghostY === active.y) return;

    ctx.strokeStyle = COLORS[active.type];
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 2;
    for (const [cx, cy] of cellsFor(active.type, active.rotation)) {
      const row = ghostY + cy - (ROWS - VISIBLE_ROWS);
      if (row < 0) continue;
      ctx.strokeRect(
        BOARD_X + (active.x + cx) * CELL + 2,
        BOARD_Y + row * CELL + 2,
        CELL - 4,
        CELL - 4,
      );
    }
    ctx.globalAlpha = 1;
  }

  private drawCell(x: number, y: number, size: number, color: string): void {
    const ctx = this.context;
    const bevel = Math.max(2, Math.round(size / 10));
    ctx.fillStyle = color;
    ctx.fillRect(x, y, size, size);
    // Light top/left edges and dark bottom/right edges give a subtle 3D look.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(x, y, size, bevel);
    ctx.fillRect(x, y, bevel, size);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.fillRect(x, y + size - bevel, size, bevel);
    ctx.fillRect(x + size - bevel, y, bevel, size);
  }

  /** Draws a titled box holding up to `pieces`, stacked from the top. */
  private drawPanel(x: number, y: number, width: number, title: string, pieces: PieceType[]): void {
    const ctx = this.context;
    const slotHeight = PREVIEW_CELL * 3 + 8;
    const height = 34 + pieces.length * slotHeight + 6;

    ctx.fillStyle = '#171a26';
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = '#8b93b5';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, x + 10, y + 10);

    pieces.forEach((type, index) => {
      const cells = cellsFor(type, 0);
      const minX = Math.min(...cells.map(([cx]) => cx));
      const maxX = Math.max(...cells.map(([cx]) => cx));
      const minY = Math.min(...cells.map(([, cy]) => cy));
      const maxY = Math.max(...cells.map(([, cy]) => cy));
      const pieceWidth = (maxX - minX + 1) * PREVIEW_CELL;
      const pieceHeight = (maxY - minY + 1) * PREVIEW_CELL;
      const originX = x + (width - pieceWidth) / 2;
      const originY = y + 34 + index * slotHeight + (slotHeight - pieceHeight) / 2 - 4;

      for (const [cx, cy] of cells) {
        this.drawCell(
          originX + (cx - minX) * PREVIEW_CELL,
          originY + (cy - minY) * PREVIEW_CELL,
          PREVIEW_CELL,
          COLORS[type],
        );
      }
    });
  }

  private drawStats(): void {
    const ctx = this.context;
    const x = MARGIN;
    const y = BOARD_Y + 150;
    const rows: Array<[string, string]> = [
      ['SCORE', String(this.game.score)],
      ['LEVEL', String(this.game.level)],
      ['LINES', String(this.game.lines)],
    ];

    rows.forEach(([label, value], index) => {
      const top = y + index * 62;
      ctx.fillStyle = '#171a26';
      ctx.fillRect(x, top, PANEL_WIDTH, 52);
      ctx.fillStyle = '#8b93b5';
      ctx.font = '600 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(label, x + 10, top + 10);
      ctx.fillStyle = '#f2f4ff';
      ctx.font = '700 18px system-ui, sans-serif';
      ctx.fillText(value, x + 10, top + 27);
    });
  }

  private drawMessage(now: number): void {
    if (!this.message || now >= this.messageUntil) return;
    const ctx = this.context;
    ctx.fillStyle = '#ffe066';
    ctx.font = '700 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.message, BOARD_X + (COLS * CELL) / 2, BOARD_Y + 60);
  }

  private drawGameOver(): void {
    const ctx = this.context;
    const width = COLS * CELL;
    const height = VISIBLE_ROWS * CELL;
    ctx.fillStyle = 'rgba(13, 15, 23, 0.8)';
    ctx.fillRect(BOARD_X, BOARD_Y, width, height);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f2f4ff';
    ctx.font = '700 34px system-ui, sans-serif';
    ctx.fillText('GAME OVER', BOARD_X + width / 2, BOARD_Y + height / 2 - 16);
    ctx.fillStyle = '#8b93b5';
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillText('Press R to restart', BOARD_X + width / 2, BOARD_Y + height / 2 + 22);
  }
}
