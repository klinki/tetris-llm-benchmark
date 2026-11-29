import { Game, HIDDEN_ROWS, VISIBLE_ROWS, WIDTH } from "./game.js";
import { cellsOf, COLORS, SHAPES, type PieceType } from "./pieces.js";

const CELL = 32;

function context(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const bounds = canvas.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const pixelsWide = Math.max(1, Math.round(bounds.width * ratio));
  const pixelsHigh = Math.max(1, Math.round(bounds.height * ratio));
  if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }
  const ctx = canvas.getContext("2d")!;
  ctx.setTransform(pixelsWide / width, 0, 0, pixelsHigh / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return ctx;
}

function block(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, type: PieceType, ghost = false): void {
  const gap = size > 18 ? 1.5 : 1;
  const side = size - 2 * gap;
  ctx.save();
  ctx.translate(x + gap, y + gap);
  ctx.beginPath();
  ctx.roundRect(0, 0, side, side, Math.min(2.5, size / 8));
  ctx.fillStyle = COLORS[type];
  if (ghost) {
    ctx.globalAlpha *= 0.09;
    ctx.fill();
    ctx.globalAlpha /= 0.09;
    ctx.globalAlpha *= 0.48;
    ctx.strokeStyle = COLORS[type];
    ctx.lineWidth = 1;
    ctx.stroke();
  } else {
    ctx.fill();
    ctx.strokeStyle = "#ffffff45";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = "#ffffff20";
    ctx.fillRect(2, 2, side - 4, Math.max(1, size * 0.07));
    ctx.fillStyle = "#00000018";
    ctx.fillRect(1, side - 4, side - 2, 3);
  }
  ctx.restore();
}

function preview(ctx: CanvasRenderingContext2D, type: PieceType, centerX: number, centerY: number, size: number): void {
  const cells = SHAPES[type][0];
  const minX = Math.min(...cells.map(([x]) => x));
  const minY = Math.min(...cells.map(([, y]) => y));
  const width = Math.max(...cells.map(([x]) => x)) - minX + 1;
  const height = Math.max(...cells.map(([, y]) => y)) - minY + 1;
  for (const [x, y] of cells) {
    block(ctx, centerX + (x - minX - width / 2) * size, centerY + (y - minY - height / 2) * size, size, type);
  }
}

export class Renderer {
  private revision = -1;
  private flashRows: number[] = [];
  private flashUntil = 0;
  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  constructor(
    private readonly board: HTMLCanvasElement,
    private readonly hold: HTMLCanvasElement,
    private readonly next: HTMLCanvasElement,
  ) {
    const resize = new ResizeObserver(() => { this.revision = -1; });
    for (const canvas of [board, hold, next]) resize.observe(canvas);
    window.addEventListener("resize", () => { this.revision = -1; });
  }

  flash(rows: number[], now: number): void {
    this.flashRows = rows;
    this.flashUntil = this.reducedMotion.matches ? 0 : now + 180;
  }

  render(game: Game, now: number): void {
    const flashing = this.flashUntil > 0;
    if (this.revision === game.revision && !game.grounded && !flashing) return;
    this.revision = game.revision;
    this.drawBoard(game, now);
    this.drawHold(game);
    this.drawNext(game);
    if (now >= this.flashUntil) this.flashUntil = 0;
  }

  private drawBoard(game: Game, now: number): void {
    const ctx = context(this.board, WIDTH * CELL, VISIBLE_ROWS * CELL);
    ctx.fillStyle = "#14161e";
    ctx.fillRect(0, 0, WIDTH * CELL, VISIBLE_ROWS * CELL);
    ctx.strokeStyle = "#222530";
    ctx.lineWidth = 0.6;
    ctx.beginPath();
    for (let x = 0; x <= WIDTH; x++) {
      ctx.moveTo(x * CELL, 0);
      ctx.lineTo(x * CELL, VISIBLE_ROWS * CELL);
    }
    for (let y = 0; y <= VISIBLE_ROWS; y++) {
      ctx.moveTo(0, y * CELL);
      ctx.lineTo(WIDTH * CELL, y * CELL);
    }
    ctx.stroke();

    if (game.status === "ready") {
      // A quiet illustration on the title screen; never part of the game board.
      const rows = ["..........", "J.........", "JJJ....L..", "SS....LLL.", ".SSZZ.OO..", "IIII.ZOO.T"];
      ctx.globalAlpha = 0.18;
      rows.forEach((row, y) => [...row].slice(0, WIDTH).forEach((type, x) => {
        if (type in COLORS) block(ctx, x * CELL, (14 + y) * CELL, CELL, type as PieceType);
      }));
      ctx.globalAlpha = 1;
      return;
    }

    ctx.globalAlpha = game.status === "paused" ? 0.3 : 0.92;
    for (let y = 0; y < VISIBLE_ROWS; y++) {
      for (let x = 0; x < WIDTH; x++) {
        const type = game.board[y + HIDDEN_ROWS]![x];
        if (type) block(ctx, x * CELL, y * CELL, CELL, type);
      }
    }
    ctx.globalAlpha = 1;

    if (game.active && game.status === "playing") {
      const ghostY = game.ghostY();
      if (ghostY !== game.active.y) {
        for (const [x, y] of cellsOf({ ...game.active, y: ghostY })) {
          if (y >= HIDDEN_ROWS) block(ctx, x * CELL, (y - HIDDEN_ROWS) * CELL, CELL, game.active.type, true);
        }
      }
      for (const [x, y] of cellsOf(game.active)) {
        if (y < HIDDEN_ROWS) continue;
        block(ctx, x * CELL, (y - HIDDEN_ROWS) * CELL, CELL, game.active.type);
        if (game.lockProgress > 0) {
          ctx.fillStyle = `rgba(255,255,255,${game.lockProgress * 0.35})`;
          ctx.fillRect(x * CELL + 2, (y - HIDDEN_ROWS) * CELL + 2, CELL - 4, CELL - 4);
        }
      }
    }

    const flash = Math.max(0, (this.flashUntil - now) / 180);
    if (flash > 0 && game.status === "playing") {
      ctx.fillStyle = `rgba(190,255,228,${flash * 0.45})`;
      for (const y of this.flashRows) ctx.fillRect(0, (y - HIDDEN_ROWS) * CELL, WIDTH * CELL, CELL);
    }
  }

  private drawHold(game: Game): void {
    const { width, height } = this.hold.getBoundingClientRect();
    const ctx = context(this.hold, width, height);
    if (game.held) {
      preview(ctx, game.held, width / 2, height / 2, Math.min(24, width / 6));
    } else {
      ctx.strokeStyle = "#424653";
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      const size = Math.min(30, width / 3);
      ctx.strokeRect((width - size) / 2, (height - size) / 2, size, size);
    }
  }

  private drawNext(game: Game): void {
    const { width, height } = this.next.getBoundingClientRect();
    const ctx = context(this.next, width, height);
    const row = height / 5;
    const size = Math.min(23, width / 6, row / 3);
    game.next.forEach((type, index) => {
      if (index === 0) {
        ctx.fillStyle = "#222631";
        ctx.beginPath();
        ctx.roundRect(6, 6, width - 12, row - 10, 5);
        ctx.fill();
      }
      ctx.globalAlpha = index === 0 ? 1 : 0.72;
      preview(ctx, type, width / 2, row * (index + 0.5), size);
    });
    ctx.globalAlpha = 1;
  }
}
