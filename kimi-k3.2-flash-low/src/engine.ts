import {
  Board,
  COLS,
  Cell,
  HIDDEN_ROWS,
  LOCK_DELAY_MS,
  MAX_LOCK_RESETS,
  NEXT_COUNT,
  PieceType,
  ROWS,
  gravityForLevel,
} from './constants.js';
import { cellsOf, kicksFor } from './tetromino.js';

export interface ActivePiece {
  type: PieceType;
  rotation: number;
  x: number;
  y: number;
}

export interface EngineOptions {
  random?: () => number;
}

const TYPES: PieceType[] = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];

export class Game {
  board: Board = [];
  active: ActivePiece | null = null;
  queue: PieceType[] = [];
  bag: PieceType[] = [];
  hold: PieceType | null = null;
  canHold = true;

  score = 0;
  lines = 0;
  level = 1;
  combo = -1;
  backToBack = false;
  gameOver = false;

  private random: () => number;
  private gravityTimer = 0;
  private lockTimer = 0;
  private lockResets = 0;
  private grounded = false;
  private lastMoveRotate = false;

  constructor(options: EngineOptions = {}) {
    this.random = options.random ?? Math.random;
    this.reset();
  }

  reset(): void {
    this.board = Array.from({ length: ROWS }, () => Array<Cell>(COLS).fill(null));
    this.queue = [];
    this.bag = [];
    this.hold = null;
    this.canHold = true;
    this.score = 0;
    this.lines = 0;
    this.level = 1;
    this.combo = -1;
    this.backToBack = false;
    this.gameOver = false;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.grounded = false;
    this.refillQueue();
    this.spawnNext();
  }

  private refillQueue(): void {
    while (this.queue.length < NEXT_COUNT + 1) {
      if (this.bag.length === 0) {
        this.bag = [...TYPES];
        for (let i = this.bag.length - 1; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
        }
      }
      this.queue.push(this.bag.pop()!);
    }
  }

  private spawnNext(type?: PieceType): void {
    const pieceType = type ?? this.queue.shift()!;
    this.refillQueue();
    const piece: ActivePiece = { type: pieceType, rotation: 0, x: 3, y: HIDDEN_ROWS - 1 };
    if (!this.fits(piece.type, piece.rotation, piece.x, piece.y)) {
      this.active = piece;
      this.gameOver = true;
      return;
    }
    this.active = piece;
    this.gravityTimer = 0;
    this.lockTimer = 0;
    this.lockResets = 0;
    this.grounded = false;
    this.lastMoveRotate = false;
  }

  fits(type: PieceType, rotation: number, x: number, y: number): boolean {
    for (const [dx, dy] of cellsOf(type, rotation)) {
      const bx = x + dx;
      const by = y + dy;
      if (bx < 0 || bx >= COLS || by >= ROWS) return false;
      if (by >= 0 && this.board[by][bx] !== null) return false;
    }
    return true;
  }

  ghostY(): number {
    if (!this.active) return 0;
    let y = this.active.y;
    while (this.fits(this.active.type, this.active.rotation, this.active.x, y + 1)) y++;
    return y;
  }

  private onSuccessfulShift(): void {
    const nowGrounded = this.active
      ? !this.fits(this.active.type, this.active.rotation, this.active.x, this.active.y + 1)
      : false;
    if (nowGrounded && this.lockResets < MAX_LOCK_RESETS) {
      this.lockTimer = 0;
      this.lockResets++;
    }
    this.grounded = nowGrounded;
    if (!nowGrounded) this.lockTimer = 0;
  }

  move(dx: number): boolean {
    if (this.gameOver || !this.active) return false;
    const p = this.active;
    if (!this.fits(p.type, p.rotation, p.x + dx, p.y)) return false;
    p.x += dx;
    this.lastMoveRotate = false;
    this.onSuccessfulShift();
    return true;
  }

  rotate(dir: 1 | -1): boolean {
    if (this.gameOver || !this.active) return false;
    const p = this.active;
    const from = p.rotation;
    const to = (from + dir + 4) % 4;
    for (const [kx, ky] of kicksFor(p.type, from, to)) {
      if (this.fits(p.type, to, p.x + kx, p.y + ky)) {
        p.rotation = to;
        p.x += kx;
        p.y += ky;
        this.lastMoveRotate = true;
        this.onSuccessfulShift();
        return true;
      }
    }
    return false;
  }

  softDrop(): boolean {
    if (this.gameOver || !this.active) return false;
    const p = this.active;
    if (!this.fits(p.type, p.rotation, p.x, p.y + 1)) return false;
    p.y++;
    this.score += 1;
    this.gravityTimer = 0;
    this.lastMoveRotate = false;
    this.onSuccessfulShift();
    return true;
  }

  hardDrop(): number {
    if (this.gameOver || !this.active) return 0;
    const target = this.ghostY();
    const dropped = target - this.active.y;
    this.active.y = target;
    this.score += dropped * 2;
    this.lockPiece();
    return dropped;
  }

  holdPiece(): boolean {
    if (this.gameOver || !this.active || !this.canHold) return false;
    const current = this.active.type;
    const previous = this.hold;
    this.hold = current;
    this.canHold = false;
    this.spawnNext(previous ?? undefined);
    return true;
  }

  update(dtMs: number, softDropping = false): void {
    if (this.gameOver || !this.active) return;
    const interval = softDropping ? Math.min(50, gravityForLevel(this.level)) : gravityForLevel(this.level);
    this.gravityTimer += dtMs;
    while (this.gravityTimer >= interval) {
      this.gravityTimer -= interval;
      const p = this.active;
      if (this.fits(p.type, p.rotation, p.x, p.y + 1)) {
        p.y++;
        if (softDropping) this.score += 1;
        this.grounded = false;
        this.lockTimer = 0;
      } else {
        break;
      }
    }

    const groundedNow = !this.fits(this.active.type, this.active.rotation, this.active.x, this.active.y + 1);
    if (groundedNow) {
      this.grounded = true;
      this.lockTimer += dtMs;
      if (this.lockTimer >= LOCK_DELAY_MS) this.lockPiece();
    } else {
      this.grounded = false;
      this.lockTimer = 0;
    }
  }

  private isTSpin(): boolean {
    if (!this.active || this.active.type !== 'T' || !this.lastMoveRotate) return false;
    const p = this.active;
    // 3x3 T grid center is at offset (1, 1).
    const cx = p.x + 1;
    const cy = p.y + 1;
    let occupied = 0;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = cx + dx;
      const y = cy + dy;
      if (x < 0 || x >= COLS || y >= ROWS || (y >= 0 && this.board[y][x] !== null)) occupied++;
    }
    return occupied >= 3;
  }

  private lockPiece(): void {
    const p = this.active!;
    const tSpin = this.isTSpin();
    for (const [dx, dy] of cellsOf(p.type, p.rotation)) {
      const by = p.y + dy;
      if (by >= 0 && by < ROWS) this.board[by][p.x + dx] = p.type;
    }

    let cleared = 0;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (this.board[y].every((c) => c !== null)) {
        this.board.splice(y, 1);
        this.board.unshift(Array<Cell>(COLS).fill(null));
        cleared++;
        y++;
      }
    }

    if (cleared > 0) {
      this.combo++;
      const base = tSpin
        ? [0, 800, 1200, 1600][cleared]
        : [0, 100, 300, 500, 800][cleared];
      const difficult = tSpin || cleared === 4;
      let points = base * this.level;
      if (difficult && this.backToBack) points = Math.floor(points * 1.5);
      if (this.combo > 0) points += 50 * this.combo * this.level;
      this.score += points;
      this.backToBack = difficult;
      this.lines += cleared;
      this.level = Math.floor(this.lines / 10) + 1;
    } else {
      this.combo = -1;
      if (tSpin) this.score += 400 * this.level;
    }

    this.canHold = true;
    this.spawnNext();
  }
}
