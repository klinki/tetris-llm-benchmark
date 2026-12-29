import { COLS, ROWS, SHAPES_ROTATIONS, type PieceKind, type TetrisGame } from './engine.js';

export const COLORS: Record<PieceKind, string> = {
  I: '#43d9e8',
  J: '#4e7cfa',
  L: '#ff9f43',
  O: '#f7d154',
  S: '#55d97b',
  T: '#b77bf5',
  Z: '#f45e72',
};

const GRID = '#111b2b';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private holdCtx: CanvasRenderingContext2D;
  private nextCtx: CanvasRenderingContext2D;
  private clearFlash = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    hold: HTMLCanvasElement,
    next: HTMLCanvasElement,
  ) {
    this.ctx = canvas.getContext('2d')!;
    this.holdCtx = hold.getContext('2d')!;
    this.nextCtx = next.getContext('2d')!;
  }

  resize(): void {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = this.canvas.clientWidth;
    if (width > 0 && this.canvas.width !== Math.round(width * ratio)) {
      this.canvas.width = Math.round(width * ratio);
      this.canvas.height = Math.round(width * 2 * ratio);
    }
  }

  flash(): void {
    this.clearFlash = 180;
  }

  draw(game: TetrisGame): void {
    this.resize();
    const w = this.canvas.width;
    const h = this.canvas.height;
    const size = w / COLS;
    this.ctx.fillStyle = '#080d18';
    this.ctx.fillRect(0, 0, w, h);

    this.ctx.strokeStyle = GRID;
    this.ctx.lineWidth = Math.max(1, w / 600);
    this.ctx.beginPath();
    for (let x = 1; x < COLS; x++) {
      this.ctx.moveTo(x * size, 0);
      this.ctx.lineTo(x * size, h);
    }
    for (let y = 1; y < ROWS; y++) {
      this.ctx.moveTo(0, y * size);
      this.ctx.lineTo(w, y * size);
    }
    this.ctx.stroke();

    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const cell = game.board[y]?.[x];
        if (cell) this.block(this.ctx, x * size, y * size, size, COLORS[cell]);
      }
    }

    if (game.active && !game.gameOver) {
      const ghostY = game.ghostY();
      if (ghostY >= 0) this.piece(this.ctx, { ...game.active, y: ghostY }, size, true);
      this.piece(this.ctx, game.active, size, false);
    }

    if (this.clearFlash > 0) {
      this.ctx.fillStyle = `rgba(210, 255, 245, ${this.clearFlash / 550})`;
      this.ctx.fillRect(0, 0, w, h);
      this.clearFlash = Math.max(0, this.clearFlash - 12);
    }
    this.drawHold(game);
    this.drawNext(game);
  }

  private piece(ctx: CanvasRenderingContext2D, piece: { kind: PieceKind; rotation: number; x: number; y: number }, size: number, ghost: boolean): void {
    const shape = SHAPES_ROTATIONS[piece.kind][piece.rotation]!;
    for (let y = 0; y < shape.length; y++) {
      for (let x = 0; x < shape[y]!.length; x++) {
        if (!shape[y]![x]) continue;
        this.block(ctx, (piece.x + x) * size, (piece.y + y) * size, size, COLORS[piece.kind], ghost);
      }
    }
  }

  private block(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string, ghost = false): void {
    if (y + size <= 0) return;
    const pad = Math.max(1, size * 0.045);
    ctx.save();
    if (ghost) {
      ctx.strokeStyle = color + '88';
      ctx.lineWidth = Math.max(1, size * 0.07);
      ctx.strokeRect(x + pad * 2, y + pad * 2, size - pad * 4, size - pad * 4);
    } else {
      ctx.fillStyle = color;
      ctx.fillRect(x + pad, y + pad, size - pad * 2, size - pad * 2);
      ctx.fillStyle = '#ffffff38';
      ctx.fillRect(x + pad, y + pad, size - pad * 2, Math.max(1, size * 0.1));
      ctx.fillStyle = '#00000025';
      ctx.fillRect(x + pad, y + size - pad - Math.max(1, size * 0.12), size - pad * 2, Math.max(1, size * 0.12));
    }
    ctx.restore();
  }

  private previewPiece(ctx: CanvasRenderingContext2D, kind: PieceKind | undefined, centerX: number, centerY: number, size: number): void {
    if (!kind) return;
    const shape = SHAPES_ROTATIONS[kind][0]!;
    const cells: [number, number][] = [];
    shape.forEach((row, y) => row.forEach((filled, x) => { if (filled) cells.push([x, y]); }));
    const minX = Math.min(...cells.map(([x]) => x));
    const maxX = Math.max(...cells.map(([x]) => x));
    const minY = Math.min(...cells.map(([, y]) => y));
    const maxY = Math.max(...cells.map(([, y]) => y));
    for (const [x, y] of cells) {
      this.block(ctx, centerX + (x - (minX + maxX) / 2 - 0.5) * size, centerY + (y - (minY + maxY) / 2 - 0.5) * size, size, COLORS[kind]);
    }
  }

  private drawHold(game: TetrisGame): void {
    const ctx = this.holdCtx;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    this.previewPiece(ctx, game.held ?? undefined, ctx.canvas.width / 2, ctx.canvas.height / 2, Math.min(28, ctx.canvas.width / 5));
  }

  private drawNext(game: TetrisGame): void {
    const ctx = this.nextCtx;
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    game.queue.slice(0, 5).forEach((kind, i) => {
      const size = Math.min(28, ctx.canvas.width / 5);
      this.previewPiece(ctx, kind, ctx.canvas.width / 2, 38 + i * (ctx.canvas.height / 5), size);
    });
  }
}
