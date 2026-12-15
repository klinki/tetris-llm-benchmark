import {
  PIECE_TYPES,
  ROTATIONS,
  getKicks,
  matrixSize,
  type PieceType,
  type Rotation,
} from './pieces.js';

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 20;
export const LOCK_DELAY = 500;
export const MAX_LOCK_RESETS = 15;
const SOFT_DROP_FACTOR = 20;
const NEXT_QUEUE_SIZE = 5;

export type Cell = PieceType | null;
export type Board = Cell[][];

export interface Piece {
  type: PieceType;
  rotation: Rotation;
  x: number;
  y: number;
}

export interface GameOptions {
  /** Random source in [0, 1). Injectable for deterministic tests. */
  random?: () => number;
}

type LastAction = 'rotate' | 'move' | 'drop' | null;
type TSpin = 'none' | 'mini' | 'full';

/** Guideline gravity: seconds per row for a given level, converted to ms. */
export function gravityInterval(level: number): number {
  const base = Math.max(0.05, 0.8 - (level - 1) * 0.007);
  return Math.max(1, Math.pow(base, level - 1) * 1000);
}

export class Game {
  readonly width = BOARD_WIDTH;
  readonly height = BOARD_HEIGHT;

  board: Board = [];
  current: Piece | null = null;
  hold: PieceType | null = null;
  canHold = true;

  score = 0;
  lines = 0;
  level = 1;
  gameOver = false;

  combo = -1;
  backToBack = false;

  gravityTimer = 0;
  lockTimer = 0;
  lockResets = 0;

  lastAction: LastAction = null;
  lastKickIndex = -1;

  private readonly random: () => number;
  private queue: PieceType[] = [];
  private bag: PieceType[] = [];

  constructor(options: GameOptions = {}) {
    this.random = options.random ?? Math.random;
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: this.height }, () =>
      Array<Cell>(this.width).fill(null),
    );
    this.current = null;
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.gameOver = false;
    this.combo = -1;
    this.backToBack = false;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = null;
    this.lastKickIndex = -1;
    this.queue = [];
    this.bag = [];
    this.fillQueue();
    this.spawnNext();
  }

  /** The next pieces that will enter the board. */
  get nextQueue(): readonly PieceType[] {
    return this.queue.slice(0, NEXT_QUEUE_SIZE);
  }

  /** Row where the current piece would land if hard dropped. */
  get ghostY(): number | null {
    const piece = this.current;
    if (!piece) return null;
    let y = piece.y;
    while (!this.collides(piece.type, piece.rotation, piece.x, y + 1)) {
      y++;
    }
    return y;
  }

  collides(type: PieceType, rotation: Rotation, x: number, y: number): boolean {
    for (const [cx, cy] of ROTATIONS[type][rotation]) {
      const nx = x + cx;
      const ny = y + cy;
      if (nx < 0 || nx >= this.width || ny >= this.height) return true;
      if (ny >= 0 && this.board[ny][nx] !== null) return true;
    }
    return false;
  }

  /** Cells of a piece in board coordinates. */
  pieceCells(piece: Piece): Array<[number, number]> {
    return ROTATIONS[piece.type][piece.rotation].map(([cx, cy]) => [
      piece.x + cx,
      piece.y + cy,
    ]);
  }

  update(dt: number, softDrop = false): void {
    if (this.gameOver || !this.current || dt <= 0) return;

    let remaining = dt;
    let guard = 0;

    while (remaining > 1e-9 && this.current && !this.gameOver && guard++ < 10000) {
      const piece = this.current;

      if (!this.collides(piece.type, piece.rotation, piece.x, piece.y + 1)) {
        const normalInterval = gravityInterval(this.level);
        const interval = softDrop
          ? Math.max(1, normalInterval / SOFT_DROP_FACTOR)
          : normalInterval;
        const step = Math.min(remaining, Math.max(0, interval - this.gravityTimer));
        this.gravityTimer += step;
        remaining -= step;

        if (this.gravityTimer >= interval - 1e-9) {
          this.gravityTimer = 0;
          this.dropOneRow(softDrop);
        }
      } else {
        this.gravityTimer = 0;
        const needed = LOCK_DELAY - this.lockTimer;
        const step = Math.min(remaining, Math.max(0, needed));
        this.lockTimer += step;
        remaining -= step;

        if (this.lockTimer >= LOCK_DELAY - 1e-9) {
          this.lockPiece();
        } else if (step <= 0) {
          break;
        }
      }
    }
  }

  moveLeft(): boolean {
    return this.moveHorizontal(-1);
  }

  moveRight(): boolean {
    return this.moveHorizontal(1);
  }

  rotateClockwise(): boolean {
    return this.rotate(1);
  }

  rotateCounterClockwise(): boolean {
    return this.rotate(-1);
  }

  /** Discrete soft-drop step, for example from a key event. */
  softDropStep(): boolean {
    if (this.gameOver || !this.current) return false;
    const moved = this.dropOneRow(true);
    if (moved) this.lastAction = 'drop';
    return moved;
  }

  hardDrop(): number {
    const piece = this.current;
    if (this.gameOver || !piece) return 0;

    let distance = 0;
    while (!this.collides(piece.type, piece.rotation, piece.x, piece.y + 1)) {
      piece.y++;
      distance++;
    }
    this.score += distance * 2;
    this.lockPiece();
    return distance;
  }

  holdPiece(): boolean {
    if (this.gameOver || !this.current || !this.canHold) return false;

    const previousType = this.current.type;
    if (this.hold === null) {
      this.hold = previousType;
      this.spawnNext();
    } else {
      const swapped = this.hold;
      this.hold = previousType;
      this.spawnPiece(swapped);
    }
    this.canHold = false;
    return true;
  }

  private moveHorizontal(dx: number): boolean {
    const piece = this.current;
    if (this.gameOver || !piece) return false;
    if (this.collides(piece.type, piece.rotation, piece.x + dx, piece.y)) {
      return false;
    }
    piece.x += dx;
    this.lastAction = 'move';
    this.resetLockDelayIfGrounded();
    return true;
  }

  private rotate(direction: 1 | -1): boolean {
    const piece = this.current;
    if (this.gameOver || !piece) return false;

    const from = piece.rotation;
    const to = ((from + direction + 4) % 4) as Rotation;
    const kicks = getKicks(piece.type, from, to);

    for (let i = 0; i < kicks.length; i++) {
      const [kickX, kickYUp] = kicks[i];
      const x = piece.x + kickX;
      const y = piece.y - kickYUp;
      if (!this.collides(piece.type, to, x, y)) {
        piece.rotation = to;
        piece.x = x;
        piece.y = y;
        this.lastAction = 'rotate';
        this.lastKickIndex = i;
        this.resetLockDelayIfGrounded();
        return true;
      }
    }
    return false;
  }

  private dropOneRow(soft: boolean): boolean {
    const piece = this.current;
    if (!piece) return false;
    if (this.collides(piece.type, piece.rotation, piece.x, piece.y + 1)) {
      return false;
    }
    piece.y++;
    if (soft) this.score++;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = 'drop';
    return true;
  }

  private resetLockDelayIfGrounded(): void {
    const piece = this.current;
    if (!piece) return;
    if (this.collides(piece.type, piece.rotation, piece.x, piece.y + 1)) {
      if (this.lockResets < MAX_LOCK_RESETS) {
        this.lockTimer = 0;
        this.lockResets++;
      }
    }
  }

  private lockPiece(): void {
    const piece = this.current;
    if (!piece) return;

    for (const [x, y] of this.pieceCells(piece)) {
      if (y >= 0 && y < this.height && x >= 0 && x < this.width) {
        this.board[y][x] = piece.type;
      }
    }

    const tSpin = this.detectTSpin(piece);
    const fullRows: number[] = [];
    for (let y = 0; y < this.height; y++) {
      if (this.board[y].every((cell) => cell !== null)) fullRows.push(y);
    }
    const cleared = fullRows.length;

    this.applyScore(tSpin, cleared);

    // Remove full rows from the bottom up, shifting rows above down.
    for (let i = fullRows.length - 1; i >= 0; i--) {
      this.board.splice(fullRows[i], 1);
    }
    for (let i = 0; i < cleared; i++) {
      this.board.unshift(Array<Cell>(this.width).fill(null));
    }

    this.current = null;
    this.spawnNext();
  }

  private applyScore(tSpin: TSpin, cleared: number): void {
    const level = this.level;
    let points = 0;
    let difficult = false;

    if (tSpin === 'mini') {
      points = [100, 200, 400, 0, 0][cleared];
      difficult = cleared > 0;
    } else if (tSpin === 'full') {
      points = [400, 800, 1200, 1600, 0][cleared];
      difficult = cleared > 0;
    } else {
      points = [0, 100, 300, 500, 800][cleared];
      difficult = cleared === 4;
    }

    if (cleared > 0) {
      if (difficult && this.backToBack) {
        points = Math.floor(points * 1.5);
      }
      this.backToBack = difficult;
      this.combo++;
      if (this.combo > 0) points += 50 * this.combo;
    } else {
      this.combo = -1;
    }

    this.score += points * level;

    if (cleared > 0) {
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
    }
  }

  private isFilled(x: number, y: number): boolean {
    if (x < 0 || x >= this.width || y >= this.height) return true;
    if (y < 0) return false;
    return this.board[y][x] !== null;
  }

  /** Three-corner rule, using the board after the T piece was merged. */
  private detectTSpin(piece: Piece): TSpin {
    if (piece.type !== 'T' || this.lastAction !== 'rotate') return 'none';

    const cx = piece.x + 1;
    const cy = piece.y + 1;
    const topLeft = this.isFilled(cx - 1, cy - 1);
    const topRight = this.isFilled(cx + 1, cy - 1);
    const bottomLeft = this.isFilled(cx - 1, cy + 1);
    const bottomRight = this.isFilled(cx + 1, cy + 1);
    const corners = [topLeft, topRight, bottomLeft, bottomRight];
    const filled = corners.filter(Boolean).length;
    if (filled < 3) return 'none';

    let frontFilled: boolean;
    switch (piece.rotation) {
      case 0:
        frontFilled = topLeft && topRight;
        break;
      case 1:
        frontFilled = topRight && bottomRight;
        break;
      case 2:
        frontFilled = bottomLeft && bottomRight;
        break;
      case 3:
        frontFilled = topLeft && bottomLeft;
        break;
    }

    // The fifth kick is the special T-spin double case and counts as a full spin.
    if (frontFilled || this.lastKickIndex === 4) return 'full';
    return 'mini';
  }

  private refillBag(): void {
    const bag = [...PIECE_TYPES];
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    this.bag = bag;
  }

  private fillQueue(): void {
    while (this.queue.length < 7) {
      if (this.bag.length === 0) this.refillBag();
      this.queue.push(this.bag.pop()!);
    }
  }

  private spawnNext(): void {
    this.fillQueue();
    const type = this.queue.shift()!;
    this.fillQueue();
    this.spawnPiece(type);
    this.canHold = true;
  }

  private spawnPiece(type: PieceType): boolean {
    const size = matrixSize(type);
    const piece: Piece = {
      type,
      rotation: 0,
      x: Math.floor((this.width - size) / 2),
      y: 0,
    };

    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.lastAction = null;
    this.lastKickIndex = -1;

    if (this.collides(type, piece.rotation, piece.x, piece.y)) {
      this.current = null;
      this.gameOver = true;
      return false;
    }

    this.current = piece;
    return true;
  }
}
