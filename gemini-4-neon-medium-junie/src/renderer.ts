import {
  BOARD_WIDTH,
  BUFFER_HEIGHT,
  NEXT_QUEUE_SIZE,
  PIECE_COLORS,
  PIECE_SHAPES,
  VISIBLE_HEIGHT,
} from "./constants.js";
import type { GameSnapshot, PieceType } from "./types.js";

const CELL_SIZE = 30;
const PREVIEW_CELL_SIZE = 22;

export class TetrisRenderer {
  private readonly boardCtx: CanvasRenderingContext2D;
  private readonly holdCtx: CanvasRenderingContext2D;
  private readonly nextCtx: CanvasRenderingContext2D;
  private readonly boardCanvas: HTMLCanvasElement;
  private readonly holdCanvas: HTMLCanvasElement;
  private readonly nextCanvas: HTMLCanvasElement;

  constructor(
    boardCanvas: HTMLCanvasElement,
    holdCanvas: HTMLCanvasElement,
    nextCanvas: HTMLCanvasElement,
  ) {
    this.boardCanvas = boardCanvas;
    this.holdCanvas = holdCanvas;
    this.nextCanvas = nextCanvas;

    this.boardCanvas.width = BOARD_WIDTH * CELL_SIZE;
    this.boardCanvas.height = VISIBLE_HEIGHT * CELL_SIZE;

    this.holdCanvas.width = 5 * PREVIEW_CELL_SIZE;
    this.holdCanvas.height = 4 * PREVIEW_CELL_SIZE;

    this.nextCanvas.width = 5 * PREVIEW_CELL_SIZE;
    this.nextCanvas.height = NEXT_QUEUE_SIZE * 3 * PREVIEW_CELL_SIZE + PREVIEW_CELL_SIZE;

    const boardCtx = boardCanvas.getContext("2d");
    const holdCtx = holdCanvas.getContext("2d");
    const nextCtx = nextCanvas.getContext("2d");
    if (!boardCtx || !holdCtx || !nextCtx) {
      throw new Error("Could not initialize 2D canvas contexts");
    }
    this.boardCtx = boardCtx;
    this.holdCtx = holdCtx;
    this.nextCtx = nextCtx;
  }

  public render(snapshot: GameSnapshot): void {
    this.renderBoard(snapshot);
    this.renderHold(snapshot.hold, snapshot.holdLocked);
    this.renderNext(snapshot.next);
  }

  private renderBoard(snapshot: GameSnapshot): void {
    const ctx = this.boardCtx;
    const width = this.boardCanvas.width;
    const height = this.boardCanvas.height;

    ctx.fillStyle = "#0e1118";
    ctx.fillRect(0, 0, width, height);

    // Subtle background grid
    ctx.strokeStyle = "rgba(255, 255, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 1; x < BOARD_WIDTH; x++) {
      const px = x * CELL_SIZE + 0.5;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, height);
      ctx.stroke();
    }
    for (let y = 1; y < VISIBLE_HEIGHT; y++) {
      const py = y * CELL_SIZE + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(width, py);
      ctx.stroke();
    }

    // Locked blocks
    for (let y = BUFFER_HEIGHT; y < BUFFER_HEIGHT + VISIBLE_HEIGHT; y++) {
      const row = snapshot.board[y];
      if (!row) continue;
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const cell = row[x];
        if (cell) {
          this.drawBlock(
            ctx,
            x * CELL_SIZE,
            (y - BUFFER_HEIGHT) * CELL_SIZE,
            CELL_SIZE,
            PIECE_COLORS[cell],
            1,
          );
        }
      }
    }

    // Ghost piece
    if (snapshot.active && snapshot.ghostY !== null) {
      const { type, rotation, x } = snapshot.active;
      const color = PIECE_COLORS[type];
      for (const offset of PIECE_SHAPES[type][rotation]) {
        const gy = snapshot.ghostY + offset.y - BUFFER_HEIGHT;
        const gx = x + offset.x;
        if (gy >= 0 && gy < VISIBLE_HEIGHT) {
          this.drawGhostBlock(ctx, gx * CELL_SIZE, gy * CELL_SIZE, CELL_SIZE, color);
        }
      }
    }

    // Active piece
    if (snapshot.active) {
      const { type, rotation, x, y } = snapshot.active;
      const color = PIECE_COLORS[type];
      for (const offset of PIECE_SHAPES[type][rotation]) {
        const py = y + offset.y - BUFFER_HEIGHT;
        const px = x + offset.x;
        if (py >= 0 && py < VISIBLE_HEIGHT) {
          this.drawBlock(ctx, px * CELL_SIZE, py * CELL_SIZE, CELL_SIZE, color, 1);
        }
      }
    }

    if (snapshot.paused && !snapshot.gameOver) {
      this.drawOverlay(ctx, width, height, "PAUSED", "Press P or Esc to resume");
    } else if (snapshot.gameOver) {
      this.drawOverlay(ctx, width, height, "GAME OVER", "Press R to restart");
    }
  }

  private renderHold(piece: PieceType | null, locked: boolean): void {
    const ctx = this.holdCtx;
    ctx.clearRect(0, 0, this.holdCanvas.width, this.holdCanvas.height);
    if (!piece) {
      return;
    }
    this.drawCenteredPreview(
      ctx,
      piece,
      this.holdCanvas.width / 2,
      this.holdCanvas.height / 2,
      PREVIEW_CELL_SIZE,
      locked ? 0.35 : 1,
    );
  }

  private renderNext(queue: ReadonlyArray<PieceType>): void {
    const ctx = this.nextCtx;
    ctx.clearRect(0, 0, this.nextCanvas.width, this.nextCanvas.height);
    const slotHeight = 3 * PREVIEW_CELL_SIZE;
    for (let i = 0; i < queue.length; i++) {
      const piece = queue[i]!;
      const centerY = PREVIEW_CELL_SIZE * 0.5 + i * slotHeight + slotHeight / 2;
      this.drawCenteredPreview(
        ctx,
        piece,
        this.nextCanvas.width / 2,
        centerY,
        PREVIEW_CELL_SIZE,
        1,
      );
    }
  }

  private drawCenteredPreview(
    ctx: CanvasRenderingContext2D,
    type: PieceType,
    centerX: number,
    centerY: number,
    size: number,
    alpha: number,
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

    const pieceWidth = (maxX - minX + 1) * size;
    const pieceHeight = (maxY - minY + 1) * size;
    const startX = centerX - pieceWidth / 2;
    const startY = centerY - pieceHeight / 2;
    const color = PIECE_COLORS[type];

    for (const c of cells) {
      const px = startX + (c.x - minX) * size;
      const py = startY + (c.y - minY) * size;
      this.drawBlock(ctx, px, py, size, color, alpha);
    }
  }

  private drawBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
    alpha: number,
  ): void {
    ctx.save();
    ctx.globalAlpha = alpha;

    const inset = 1;
    const s = size - inset * 2;
    ctx.fillStyle = color;
    ctx.fillRect(x + inset, y + inset, s, s);

    // Top-left highlight
    ctx.fillStyle = "rgba(255, 255, 255, 0.3)";
    ctx.fillRect(x + inset, y + inset, s, 3);
    ctx.fillRect(x + inset, y + inset, 3, s);

    // Bottom-right shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.fillRect(x + inset, y + inset + s - 3, s, 3);
    ctx.fillRect(x + inset + s - 3, y + inset, 3, s);

    ctx.restore();
  }

  private drawGhostBlock(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    color: string,
  ): void {
    ctx.save();
    const inset = 2;
    const s = size - inset * 2;
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(x + inset, y + inset, s, s);

    ctx.globalAlpha = 0.65;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x + inset + 0.5, y + inset + 0.5, s - 1, s - 1);
    ctx.restore();
  }

  private drawOverlay(
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    title: string,
    subtitle: string,
  ): void {
    ctx.save();
    ctx.fillStyle = "rgba(10, 12, 18, 0.78)";
    ctx.fillRect(0, 0, width, height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f4f7ff";
    ctx.font = "700 28px system-ui, -apple-system, sans-serif";
    ctx.fillText(title, width / 2, height / 2 - 14);

    ctx.fillStyle = "#9aa7c0";
    ctx.font = "500 14px system-ui, -apple-system, sans-serif";
    ctx.fillText(subtitle, width / 2, height / 2 + 18);
    ctx.restore();
  }
}
